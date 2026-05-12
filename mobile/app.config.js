const fs = require('fs');
const path = require('path');

/**
 * Merge `app.json` for Expo. Do not inject API keys or `GEMINI_API_KEY` into `extra` — the client must not bundle secrets.
 */
module.exports = () => {
  const appJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'app.json'), 'utf8'));
  const expo = appJson.expo ?? {};
  return {
    ...expo,
    extra: {
      ...(expo.extra ?? {}),
    },
  };
};
