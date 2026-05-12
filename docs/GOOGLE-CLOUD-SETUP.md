# Google Cloud setup (manual) — for later phases

This guide is for when you implement **real Google integrations** (OAuth, Drive, Docs, Calendar, Tasks, STT). It is **not** required for the current mock UI or the **shared LLM server** alone (that server only needs **`GEMINI_API_KEY`** today).

## 1. Project

1. In [Google Cloud Console](https://console.cloud.google.com/), create or select a project (e.g. Aurva).
2. Note **Project ID** — use it as `GOOGLE_CLOUD_PROJECT_ID` on the **server** (see `server/.env.example`).

## 2. Enable APIs (as needed)

Enable only what you will use:

| API | Typical use |
|-----|----------------|
| **Gemini API** (Generative Language) | LLM chat + synthesis on **backend** |
| **Cloud Speech-to-Text** | Transcription on **backend** (recommended; avoid shipping STT keys in the app) |
| **Google Drive API** | Wiki / file sync |
| **Google Docs API** | Meeting notes export |
| **Google Calendar API** | Events |
| **Google Tasks API** | Task lists |
| **People / Gmail** | Optional, later |

Billing must be enabled where required by Google.

## 3. Gemini API key (backend)

1. APIs & Services → **Credentials** → **Create credentials** → **API key**.
2. Restrict the key (HTTP referrers / IP / API restrictions) per Google’s recommendations.
3. Set **`GEMINI_API_KEY`** in **`server/.env`** only — **not** in the Expo app.

## 4. OAuth consent screen

1. APIs & Services → **OAuth consent screen**.
2. Choose User type (External for public testers; Internal for Workspace-only).
3. Add scopes you will request (Drive file, Calendar, Tasks, etc.) **when** you implement those features.
4. Add **test users** while in testing mode.

## 5. OAuth client IDs (mobile + web)

Create separate OAuth clients as appropriate:

- **Web client** — for Expo web / SPA; origin and redirect URIs must match your deployed URLs.
- **iOS** — bundle ID from your Expo / Xcode config.
- **Android** — package name + SHA-1 signing certificate for debug and release builds.

Put **only the client IDs** (not secrets) into mobile public env when you wire auth, e.g.:

- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
- `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID`
- `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`

Store **client secrets** (if any) on the **server** only, never in the client.

## 6. Service account (optional, server-side)

For server-to-server APIs (e.g. STT with a service account, or admin-style Drive access):

1. IAM & Admin → **Service accounts** → create key (JSON).
2. Keep the JSON **only on the server** or in a secret manager; reference path in **`GOOGLE_APPLICATION_CREDENTIALS`** on the server. In this repo layout, use **`server/secrets/`** (never **`mobile/`** or the Expo app tree); see `server/secrets/README.md`.
3. **Do not** ship this JSON inside the mobile app.

## 7. Speech-to-Text

Prefer **backend** transcription: upload or stream audio to your API, call STT with **server** credentials or a **restricted** API key, return transcript text to the app.

## 8. Checklist before shipping

- [ ] No Gemini or Google **secrets** in Expo `extra` or client code.
- [ ] `ALLOWED_ORIGINS` set for production API.
- [ ] OAuth redirect URIs match production domains.
- [ ] Keys restricted and rotated after any leak.

For current architecture notes, see `docs/PHASE-STATUS.md` and `docs/SECURITY-NOTES.md`.
