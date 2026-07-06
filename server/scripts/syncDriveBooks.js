// server/scripts/syncDriveBooks.js
//
// THE SCRIPT TO USE GOING FORWARD.
// Run this any time new books are added to the Drive folder — it will
// only add NEW files and update existing ones; it never creates
// duplicates, no matter how many times you run it.
//
// What it does:
//   1. Scans every subject folder (Anatomy, Pharma, Medicine, etc.)
//      and saves books into the `Note` table under the correct
//      MBBS year, based on the official PMDC syllabus structure.
//   2. Scans the "Miscellaneous" folder separately, filing each book
//      by filename into its real subject (or "General" if it's a
//      broad resource like First Aid USMLE).
//   3. Duplicates Pathology & Microbiology / Pharmacology / Forensic
//      Medicine into BOTH Year 2 and Year 3, since PMDC teaches these
//      in Year 2 but examines them at the end of Year 3.
//   4. Skips "Peads" and folders with no recognized subject.
//
// Usage:
//   cd server/scripts
//   node syncDriveBooks.js

require('dotenv').config({ path: '../.env' });
const { google } = require('googleapis');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// ── Auth ──
const auth = new google.auth.OAuth2(
  process.env.MBBS_GOOGLE_CLIENT_ID,
  process.env.MBBS_GOOGLE_CLIENT_SECRET
);
auth.setCredentials({ refresh_token: process.env.MBBS_GOOGLE_REFRESH_TOKEN });

const drive = google.drive({ version: 'v3', auth });
const ROOT_FOLDER_ID = process.env.MBBS_GOOGLE_DRIVE_FOLDER_ID;
const CATEGORY = 'mbbs';

const ALLOWED_MIME = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

// ── Folder-name -> subject/year mapping (per PMDC syllabus) ──
// Edit here if your college's year breakdown differs.
const FOLDER_MAP = [
  { match: 'anatomy',      year: 1, subject: 'Anatomy' },
  { match: 'biochem',      year: 1, subject: 'Biochemistry' },
  { match: 'physio',       year: 1, subject: 'Physiology' },
  { match: 'behavioural',  year: 1, subject: 'Behavioural Sciences' },
  { match: 'behavioral',   year: 1, subject: 'Behavioural Sciences' },

  { match: 'patho',        year: 2, subject: 'Pathology & Microbiology' },
  { match: 'pharma',       year: 2, subject: 'Pharmacology' },
  { match: 'forensic',     year: 2, subject: 'Forensic Medicine' },

  { match: 'community',    year: 3, subject: 'Community Medicine' },
  { match: 'ent',          year: 3, subject: 'ENT' },
  { match: 'eye',          year: 3, subject: 'Ophthalmology' },

  { match: 'medicine',     year: 4, subject: 'Medicine' },
  { match: 'surgery',      year: 4, subject: 'Surgery' },
  { match: 'obs',          year: 4, subject: 'Obstetrics & Gynaecology' },
  { match: 'gynae',        year: 4, subject: 'Obstetrics & Gynaecology' },
];

// Subjects that PMDC teaches in Year 2 but examines at end of Year 3 —
// so books get saved into BOTH years.
const DUAL_YEAR_SUBJECTS = [
  { subject: 'Pathology & Microbiology', primaryYear: 2, alsoYear: 3 },
  { subject: 'Pharmacology',             primaryYear: 2, alsoYear: 3 },
  { subject: 'Forensic Medicine',        primaryYear: 2, alsoYear: 3 },
];

// Individual files inside "Miscellaneous" mapped by filename keyword.
// First match wins. Anything unmatched -> General (no year).
const MISC_FILE_MAP = [
  { match: 'sketchy micro',        year: 2, subject: 'Pathology & Microbiology' },
  { match: 'all microbiology',     year: 2, subject: 'Pathology & Microbiology' },
  { match: 'sketchy patho',        year: 2, subject: 'Pathology & Microbiology' },
  { match: 'sketchy-pharm-micro',  year: 2, subject: 'Pharmacology' },
  { match: 'sketchy pharm',        year: 2, subject: 'Pharmacology' },
  { match: 'all drugs sketchy',    year: 2, subject: 'Pharmacology' },
  { match: 'first aid',            year: null, subject: 'General' },
];

// Folders to skip entirely (not year-specific, or intentionally excluded)
const SKIP_FOLDERS = ['peads', 'paediatric', 'pediatric'];
// "Miscellaneous" is handled separately below, not skipped outright.

// ── Helpers ──
const detectFolderMapping = (folderName) => {
  const lower = folderName.toLowerCase();
  return FOLDER_MAP.find(m => lower.includes(m.match)) || null;
};

const detectMiscFileMapping = (fileName) => {
  const lower = fileName.toLowerCase();
  return MISC_FILE_MAP.find(m => lower.includes(m.match)) || { year: null, subject: 'General' };
};

const shouldSkip = (folderName) => {
  const lower = folderName.toLowerCase();
  return SKIP_FOLDERS.some(s => lower.includes(s));
};

const isMiscFolder = (folderName) => folderName.toLowerCase().includes('miscellaneous');

const getFolderContents = async (folderId) => {
  const res = await drive.files.list({
    q: `'${folderId}' in parents and trashed=false`,
    fields: 'files(id,name,mimeType,size,modifiedTime)',
    pageSize: 1000
  });
  return res.data.files || [];
};

const ensureSubject = async (name, mbbsYear, createdById) => {
  let subj = await prisma.subject.findFirst({
    where: { name, category: CATEGORY, mbbsYear }
  });
  if (!subj) {
    subj = await prisma.subject.create({
      data: { name, category: CATEGORY, mbbsYear, createdBy: createdById }
    });
    console.log(`   📂 Created subject: ${name} (Year ${mbbsYear ?? 'N/A'})`);
  }
  return subj;
};

// Saves a single file, updating if it already exists for that exact
// (filePublicId + mbbsYear) combination — never duplicates.
const saveFile = async (file, subjectName, subjectRefId, mbbsYear, uploaderId, stats) => {
  const extMatch = file.name.match(/\.(\w+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'pdf';
  const title = file.name.replace(/\.\w+$/, '').trim();
  const fileUrl = `https://drive.google.com/file/d/${file.id}/preview`;

  try {
    const existing = await prisma.note.findFirst({
      where: { filePublicId: file.id, mbbsYear }
    });

    const data = {
      title,
      subject: subjectName,
      subjectRefId,
      category: CATEGORY,
      mbbsYear,
      fileUrl,
      filePublicId: file.id,
      fileSize: file.size ? parseInt(file.size, 10) : null,
      fileType: ext,
      mimeType: file.mimeType,
      originalFileName: file.name,
      uploadedById: uploaderId,
    };

    if (existing) {
      await prisma.note.update({ where: { id: existing.id }, data });
      stats.updated++;
    } else {
      await prisma.note.create({ data });
      stats.created++;
      console.log(`   ✅ ${file.name} → ${subjectName} (Year ${mbbsYear ?? 'N/A'})`);
    }
  } catch (err) {
    stats.failed++;
    console.error(`   ❌ Failed: ${file.name} →`, err.message);
  }
};

// Recursively walks subfolders (e.g. "Local Books", "MCQs" inside a subject folder)
const walkAndSave = async (files, subjectName, subjectRefId, mbbsYear, uploaderId, stats) => {
  for (const file of files) {
    if (file.mimeType === 'application/vnd.google-apps.folder') {
      const subFiles = await getFolderContents(file.id);
      await walkAndSave(subFiles, subjectName, subjectRefId, mbbsYear, uploaderId, stats);
      continue;
    }
    if (!ALLOWED_MIME.includes(file.mimeType)) continue;
    await saveFile(file, subjectName, subjectRefId, mbbsYear, uploaderId, stats);
  }
};

// If this subject is one that spans two years, also save a copy into
// the second year. Safe to re-run — saveFile() itself checks for
// existing (filePublicId + mbbsYear) before creating.
const handleDualYear = async (subjectName, contents, uploaderId, stats) => {
  const dual = DUAL_YEAR_SUBJECTS.find(d => d.subject === subjectName);
  if (!dual) return;

  const secondSubject = await ensureSubject(subjectName, dual.alsoYear, uploaderId);
  await walkAndSave(contents, subjectName, secondSubject.id, dual.alsoYear, uploaderId, stats);
};

// ── Sync subject folders (everything except Miscellaneous) ──
const syncSubjectFolders = async (rootContents, admin, stats) => {
  for (const folder of rootContents) {
    if (folder.mimeType !== 'application/vnd.google-apps.folder') continue;
    if (isMiscFolder(folder.name)) continue; // handled separately below

    if (shouldSkip(folder.name)) {
      console.log(`⏭️  Skipping (excluded): ${folder.name}`);
      continue;
    }

    const mapping = detectFolderMapping(folder.name);
    if (!mapping) {
      console.log(`⚠️  Skipping (no year/subject match): ${folder.name}`);
      continue;
    }

    console.log(`\n📚 ${folder.name} → Year ${mapping.year} | ${mapping.subject}`);
    const subject = await ensureSubject(mapping.subject, mapping.year, admin.id);
    const contents = await getFolderContents(folder.id);

    await walkAndSave(contents, mapping.subject, subject.id, mapping.year, admin.id, stats);
    await handleDualYear(mapping.subject, contents, admin.id, stats);
  }
};

// ── Sync the Miscellaneous folder (per-file mapping, not per-folder) ──
const syncMiscellaneousFolder = async (rootContents, admin, stats) => {
  const miscFolder = rootContents.find(
    f => f.mimeType === 'application/vnd.google-apps.folder' && isMiscFolder(f.name)
  );
  if (!miscFolder) return;

  console.log(`\n📚 ${miscFolder.name} (per-file mapping)`);
  const files = await getFolderContents(miscFolder.id);
  const subjectCache = {};

  for (const file of files) {
    if (file.mimeType === 'application/vnd.google-apps.folder') {
      console.log(`⏭️  Skipping nested folder in Miscellaneous: ${file.name}`);
      continue;
    }
    if (!ALLOWED_MIME.includes(file.mimeType)) continue;

    const mapping = detectMiscFileMapping(file.name);
    const cacheKey = `${mapping.subject}-${mapping.year}`;

    if (!subjectCache[cacheKey]) {
      subjectCache[cacheKey] = await ensureSubject(mapping.subject, mapping.year, admin.id);
    }

    await saveFile(file, mapping.subject, subjectCache[cacheKey].id, mapping.year, admin.id, stats);
  }
};

// ── Main ──
const run = async () => {
  console.log('🚀 Starting Drive sync...\n');
  const stats = { created: 0, updated: 0, failed: 0 };

  const admin = await prisma.user.findFirst({ where: { role: 'admin' } });
  if (!admin) {
    console.error('❌ No admin user found in DB — create one first.');
    await prisma.$disconnect();
    process.exit(1);
  }

  try {
    const rootContents = await getFolderContents(ROOT_FOLDER_ID);
    console.log(`📁 Found ${rootContents.length} items in root folder`);

    await syncSubjectFolders(rootContents, admin, stats);
    await syncMiscellaneousFolder(rootContents, admin, stats);

    console.log(`\n✅ Sync complete!`);
    console.log(`   New books added: ${stats.created}`);
    console.log(`   Existing books updated: ${stats.updated}`);
    console.log(`   Failed: ${stats.failed}`);
  } catch (err) {
    console.error('💥 Sync failed:', err.response?.data || err);
  } finally {
    await prisma.$disconnect();
  }
};

run();