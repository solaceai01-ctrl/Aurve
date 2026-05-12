# Server secrets (not committed)

Place **backend-only** credential files here on your machine (for example a Google Cloud service account JSON used by Node on the server).

- Do **not** put these files under `mobile/` or any Expo client tree.
- Set `GOOGLE_APPLICATION_CREDENTIALS` in `server/.env` to a path the server process can read (see `server/.env.example` for a placeholder relative path).
- Never commit real keys. If a key was ever committed or shared, **rotate** it in Google Cloud.
