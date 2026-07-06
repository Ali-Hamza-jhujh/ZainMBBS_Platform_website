const { google } = require('googleapis');

const VALID_CATEGORIES = ['mbbs', 'mdcat'];

const clients = {};

const buildClient = (category) => {
  const prefix = category.toUpperCase();
  const clientId = process.env[`${prefix}_GOOGLE_CLIENT_ID`];
  const clientSecret = process.env[`${prefix}_GOOGLE_CLIENT_SECRET`];
  const refreshToken = process.env[`${prefix}_GOOGLE_REFRESH_TOKEN`];
  const folderId = process.env[`${prefix}_GOOGLE_DRIVE_FOLDER_ID`];

  if (!clientId || !clientSecret || !refreshToken || !folderId) {
    throw new Error(
      `Missing Google Drive configuration for "${category}". Set ${prefix}_GOOGLE_CLIENT_ID, ${prefix}_GOOGLE_CLIENT_SECRET, ${prefix}_GOOGLE_REFRESH_TOKEN, and ${prefix}_GOOGLE_DRIVE_FOLDER_ID.`
    );
  }

  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({ refresh_token: refreshToken });

  const drive = google.drive({ version: 'v3', auth });

  return { drive, folderId, auth };
};

const getDriveClient = (category) => {
  const normalized = String(category || '').toLowerCase();

  if (!VALID_CATEGORIES.includes(normalized)) {
    throw new Error(`Unknown storage category "${category}". Expected "mbbs" or "mdcat".`);
  }

  if (!clients[normalized]) {
    clients[normalized] = buildClient(normalized);
  }

  return clients[normalized];
};

module.exports = {
  getDriveClient,
  VALID_CATEGORIES
};