const fs = require('fs');
const { Readable } = require('stream');
const { getDriveClient } = require('./driveClient');

const streamToBuffer = async (stream) => {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
};

const getPublicFileUrl = (fileId) => `https://drive.google.com/file/d/${fileId}/view`;

const uploadFile = async ({ category, filePath, mimeType, originalName }) => {
  const { drive, folderId } = getDriveClient(category);
  const body = fs.readFileSync(filePath);

  const created = await drive.files.create({
    requestBody: {
      name: originalName || 'upload',
      parents: [folderId]
    },
    media: {
      mimeType: mimeType || 'application/octet-stream',
      body: Readable.from(body)
    },
    fields: 'id, name, size, mimeType, webViewLink, webContentLink',
    supportsAllDrives: true
  });

  const fileId = created.data.id;

  await drive.permissions.create({
    fileId,
    requestBody: {
      role: 'reader',
      type: 'anyone'
    },
    supportsAllDrives: true
  });

  return {
    key: fileId,
    size: Number(created.data.size) || body.length,
    url: created.data.webViewLink || getPublicFileUrl(fileId)
  };
};

const listFiles = async ({ category, pageSize = 100, pageToken }) => {
  const { drive, folderId } = getDriveClient(category);

  const response = await drive.files.list({
    q: `'${folderId}' in parents and trashed = false`,
    fields: 'nextPageToken, files(id, name, mimeType, size, createdTime, webViewLink)',
    pageSize,
    pageToken,
    orderBy: 'createdTime desc',
    supportsAllDrives: true,
    includeItemsFromAllDrives: true
  });

  return {
    files: response.data.files || [],
    nextPageToken: response.data.nextPageToken || null
  };
};

const getFileStream = async ({ category, key }) => {
  const { drive } = getDriveClient(category);

  const response = await drive.files.get(
    { fileId: key, alt: 'media', supportsAllDrives: true },
    { responseType: 'stream' }
  );

  if (!response.data) {
    throw new Error('File not found in storage');
  }

  return response.data;
};

const getObjectBuffer = async ({ category, key }) => {
  const stream = await getFileStream({ category, key });
  return streamToBuffer(stream);
};

const deleteObject = async ({ category, key }) => {
  if (!key) {
    return;
  }

  const { drive } = getDriveClient(category);
  await drive.files.delete({ fileId: key, supportsAllDrives: true });
};

module.exports = {
  uploadFile,
  listFiles,
  getFileStream,
  getObjectBuffer,
  deleteObject,
  getPublicFileUrl
};