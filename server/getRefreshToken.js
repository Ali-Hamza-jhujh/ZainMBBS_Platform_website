/**
 * Run this ONCE per Gmail account to get a refresh token.
 *
 * Usage:
 *   node getRefreshToken.js
 *
 * It will print a URL — open it in your browser, log into the Gmail
 * account you want to use (MBBS or MDCAT), approve access, then you'll
 * be redirected to a localhost URL that may show "site can't be reached"
 * — that's fine, just copy the FULL URL from your browser's address bar
 * and paste it back into the terminal when prompted.
 *
 * Run it again (in an incognito window) for the second Gmail account.
 */

const { google } = require('googleapis');
const readline = require('readline');
const http = require('http');
const url = require('url');

// ---- FILL THESE IN ----
const CLIENT_ID = process.env.CLIENT_ID

const CLIENT_SECRET =process.env.CLIENT_SECRET

const REDIRECT_URI = process.env.REDIRECT_URI
// ------------------------

const SCOPES = ['https://www.googleapis.com/auth/drive.readonly'];
// const SCOPES = ['https://www.googleapis.com/auth/drive'];
const oAuth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

const authUrl = oAuth2Client.generateAuthUrl({
  access_type: 'offline',
  prompt: 'consent', // forces a refresh_token to be issued every time
  scope: SCOPES
});

console.log('\n1. Open this URL in your browser:\n');
console.log(authUrl);
console.log('\n2. Log in with the Gmail account you want to use for this category.');
console.log('3. Approve access.');
console.log('4. You will be redirected back automatically — this script will catch it.\n');

const server = http
  .createServer(async (req, res) => {
    try {
      const qs = new url.URL(req.url, REDIRECT_URI).searchParams;
      const code = qs.get('code');

      if (!code) {
        res.end('No code found in URL. Close this tab and check the terminal.');
        return;
      }

      res.end('Success! You can close this tab and return to the terminal.');
      server.close();

      const { tokens } = await oAuth2Client.getToken(code);

      console.log('\n=== SAVE THIS REFRESH TOKEN ===');
      console.log(tokens.refresh_token);
      console.log('================================\n');

      if (!tokens.refresh_token) {
        console.log(
          'WARNING: No refresh token returned. This usually happens if you\'ve already authorized this app before.\n' +
          'Go to https://myaccount.google.com/permissions, remove access for this app, and run this script again.'
        );
      }

      process.exit(0);
    } catch (err) {
      console.error('Error retrieving access token', err);
      process.exit(1);
    }
  })
  .listen(3001, () => {
    console.log('Waiting for you to complete login in the browser...\n');
  });