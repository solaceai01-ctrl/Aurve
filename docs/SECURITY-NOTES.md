# Aurva — security notes

Short rules for anyone working on this repo or deploying it.

## API keys and secrets

- **Never** put **`GEMINI_API_KEY`** (or any LLM provider secret) into Expo **`extra`**, `app.config.js`, or client source. The **mobile and web bundles must not embed** Gemini keys.
- **Never** commit **`.env.local`**, **`.env`**, or **service account JSON** (e.g. `*service-account*.json`). Use `.env.example` files as templates only.
- If a key was ever pasted into chat, logged, or committed, **rotate it** in Google Cloud and update server-side env only.

## Where secrets live

- **`server/.env`** (or your host’s secret manager): **`GEMINI_API_KEY`**, optional **`GOOGLE_APPLICATION_CREDENTIALS`**, **`GOOGLE_CLOUD_STT_API_KEY`**, etc. Only processes that run on the **backend** should read these.
- **Backend service account JSON** (and any similar Google credential files) must live only under **`server/secrets/`**, never under **`mobile/secrets/`** or anywhere in the Expo app tree. The mobile/web bundle must not include those files.
- **`mobile/.env.local`**: **public** `EXPO_PUBLIC_*` values only (API **base URL**, OAuth **client IDs** when you add OAuth). Do not use this file for Gemini keys, STT keys, service account paths, or `GOOGLE_CLOUD_PROJECT_ID`. If those were ever present here, remove them and **rotate** any exposed cloud keys.

## Client vs backend responsibilities

- **Expo (mobile + web)** must never bundle **Gemini**, **STT**, or **service account** secrets. The app should call your **backend** using **`EXPO_PUBLIC_API_BASE_URL`** (and other `EXPO_PUBLIC_*` public values only).
- The **backend** should call **Gemini**, **STT**, and other Google APIs using server-side env and credential files (for example `GOOGLE_APPLICATION_CREDENTIALS` pointing at a path under `server/secrets/` — see `server/.env.example` for a generic placeholder).
- If a credential file was ever **committed**, **bundled**, or **shared**, **rotate** it in Google Cloud and replace server-side secrets only.
- The **app** (iOS, Android, web) should call **`EXPO_PUBLIC_API_BASE_URL`** for LLM chat and synthesis; the **server** calls Gemini (and later Google APIs) using server-side credentials.

## Mock app sign-in (current)

- Email/password and “Google” flows use **in-memory mock auth** only. Passwords are **not** written to disk; they exist only in RAM until the app process ends. **Do not** treat this as secure authentication.
- The app may persist **non-secret** session fields (e.g. `AuthUser` display info, onboarding flag, settings, people, recording metadata) via **AsyncStorage** through Zustand `persist`. Never store API keys, Gemini keys, service account JSON, or raw passwords there.

## CORS

- Configure **`ALLOWED_ORIGINS`** on the server (see `server/.env.example`). In production, list **only** your deployed web origin(s); do not rely on wide-open CORS.

## Builds and artifacts

- Do not commit **`dist/`**, **`dist-web/`**, or **`web-build/`** — they can embed `EXPO_PUBLIC_*` values from the machine that built them.

## Incident checklist

1. Revoke or rotate exposed keys in the cloud console.
2. Remove secrets from git history if they were committed (use your org’s secret-scanning / BFG process).
3. Re-deploy server with new env; rebuild mobile/web without any secret in client config.
