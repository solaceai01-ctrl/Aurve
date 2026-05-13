# Aurva — product status and next steps

Living document for the **web-first SaaS-style** direction while keeping the **Expo (iOS/Android/Web)** codebase shared. Updated as part of branch `aurva-web-product-next`.

## Excluded (by product decision)

- **Custom domain** — not purchasing or wiring DNS yet; use Vercel default + Render default URLs.
- **Google Play / Android store release** — no store listing, signing, or submission work in this track.
- **Browser `MediaRecorder` recording** — not implemented until explicitly requested.

## What is done

| Area | Status |
|------|--------|
| **Monorepo** | `mobile/` (Expo RN + TS), `server/` (Express + Gemini proxy), `docs/` |
| **Static web export** | `npm run export:web` → `dist-web/` + `scripts/fix-web-import-meta.cjs` (avoids `import.meta` parse errors in classic scripts) |
| **Live URLs** | Frontend: `https://dist-web-azure.vercel.app` — Backend: `https://aurva-api.onrender.com` (see `docs/LIVE-URLS.md` when present) |
| **Public landing** | `LandingScreen` before auth; CTAs → Sign up / Log in / mock Google |
| **Auth (prototype)** | Mock email/password (`authService` in-memory registry); mock Google; persisted `AuthUser` / session flags via Zustand + AsyncStorage (no password persistence) |
| **Post-auth app** | Drawer: Home, Meeting, Search, History, People, Tasks, Reminders, Dashboard, Projects, Settings; stack flows for detail/profile/merge/privacy |
| **Home chat → backend** | `llmService` uses `EXPO_PUBLIC_API_BASE_URL` → `POST /api/v1/chat` when set; mock fallback offline |
| **Meeting synthesis → backend** | `POST /api/v1/synthesize` with transcript JSON; web demo transcript path without device recording |
| **Web recording UX** | Clear copy: recording in mobile app; browser later (`HomeScreen.web`, meeting web) |
| **Clear local data** | `clearAllLocalAppState` resets persisted slices + in-memory stores |
| **Backend health** | `GET /health` — `geminiConfigured`, service id, time |
| **Backend CORS** | `ALLOWED_ORIGINS` / `CORS_ORIGINS` allowlist logic in `server/src/index.ts` |
| **Security hygiene** | `GEMINI_API_KEY` and service accounts only on server/Render; mobile uses public API base only (`docs/SECURITY-NOTES.md`) |

## What is partial

| Area | Notes |
|------|--------|
| **Google OAuth / Workspace** | Server routes may exist for future token verification and read-only workspace preview; **product default is mock Google on client** until consent + secrets workflow is approved (`docs/GOOGLE-INTEGRATION-PLAN.md`). |
| **STT / transcription** | Client mock pipeline + optional server `POST /api/v1/transcribe` (Gemini multimodal when key present); not Google Cloud Speech-to-Text v1; see `docs/STT-PLAN.md`. |
| **Confirmation queue** | Meeting synthesis enqueues items in `useConfirmationQueueStore`; Home merges queue with seed confirmations; local apply for task/calendar without Google (see implementation). |
| **Shared account / DB** | Local-only data model; optional `ownerUserId` placeholders for future sync (`docs/DATA-SYNC-PLAN.md`). |

## What is not started

- **Real hosted auth** (Supabase / Auth0 / custom JWT + user table).
- **Postgres / cloud DB** and multi-device sync.
- **Real Google write** (Calendar create, Tasks create, Drive export) — plan only; confirmations stay local or wiki until connected.
- **Gmail** integration (explicitly deferred).

## Scripts and typecheck

| Package | Scripts |
|---------|---------|
| `mobile/` | `npm run typecheck`, `npm run export:web`, `npm start`, `expo start --web` |
| `server/` | `npm run typecheck`, `npm run dev`, `npm start` |

## Docs index

| Doc | Purpose |
|-----|---------|
| `docs/WEB-DEPLOYMENT.md` | Static export + hosting notes |
| `docs/VERCEL-DEPLOYMENT.md` | Vercel project / deploy |
| `docs/BACKEND-DEPLOYMENT.md` | Render / env |
| `docs/SECURITY-NOTES.md` | Secret handling |
| `docs/LIVE-WEB-QA.md` | Web QA checklist |
| `docs/LIVE-URLS.md` | Canonical URLs + how to test |
| `docs/API.md` | HTTP API examples |
| `docs/STT-PLAN.md` | Transcription architecture |
| `docs/GOOGLE-INTEGRATION-PLAN.md` | OAuth + Workspace roadmap |
| `docs/DATA-SYNC-PLAN.md` | Future sync model |
| `docs/GOOGLE-CLOUD-SETUP.md` | GCP console hints (no secrets) |

## Recommended order of work next

1. **Hosted auth + user id** — single account for web and mobile; migrate persistence keys per user.
2. **Database** — recordings, people, confirmations server-side with export/delete APIs.
3. **Google OAuth (consent reviewed)** — minimal scopes; server-side token exchange; per-service connect.
4. **STT provider choice** — Google Speech vs Whisper API; keep keys server-only.
5. **Wiki / memory sync** — optional Drive file backend.

This file is the single “executive summary” for engineers; feature specs remain in code comments and the docs above.
