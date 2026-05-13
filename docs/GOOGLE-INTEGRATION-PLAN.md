# Google integration plan — Aurva

**Status (2026):** When `EXPO_PUBLIC_GOOGLE_*_CLIENT_ID` values are set for the current platform, **Continue with Google** uses **real OAuth** (`expo-auth-session` + scopes for Calendar events, Tasks, Drive file, Docs). The **Google access token** stays in memory on the client (`useAppStore.googleAccessToken`). If `EXPO_PUBLIC_REMOTE_AUTH=true` and the API URL is set, the app exchanges the Google **ID token** for an **Aurva JWT** (`POST /api/v1/auth/google/login`) for shared account / sync scaffolding.

Server routes under **`/api/v1/google/writes`** proxy **Calendar / Tasks / Docs / Drive** writes using `Authorization: Bearer <google_access_token>`. The Expo app currently calls the **Tasks** proxy when you confirm a task from the meeting queue and Google is connected; Calendar still saves **locally** until RFC3339 times are wired (see `confirmationSyncFootnote`).

Without client IDs, the button falls back to **mock Google** for local prototyping.

## Principles

- **Minimal scopes** — request only what each feature needs; prefer read-only until write flows are designed.
- **Server-mediated writes** — no Google client secrets in the mobile or web bundle; tokens exchanged or verified on the backend where possible.
- **User confirmation** — calendar events, tasks, Drive writes, and wiki exports go through the existing **confirmation queue** pattern (no silent writes).
- **Per-service connect** — allow users to connect Calendar without Drive, etc., when the product supports it.

## OAuth flows

### Web (Expo web / static export)

- Use Google’s **OAuth 2.0 for Web** with redirect URIs registered for the Vercel deployment URL (and localhost for dev).
- After consent, exchange code on the **server** (future endpoint) and issue an **Aurva session** (cookie or JWT) — avoid long-lived Google refresh tokens in browser storage unless necessary and justified.

### Mobile (iOS / Android)

- Use platform-recommended Google Sign-In flows; obtain **id token** and/or **authorization code** for server exchange.
- Store **Aurva account session** in secure storage; keep Google refresh tokens on server only when implementing full sync.

## Suggested scope sets (draft)

| Feature | OAuth scope (illustrative) |
|---------|---------------------------|
| Profile | `openid email profile` |
| Calendar read | `.../auth/calendar.readonly` |
| Calendar write (later) | `.../auth/calendar.events` (confirm before create) |
| Drive read / export | `.../auth/drive.readonly` or narrow file scope |
| Drive write (later) | `.../auth/drive.file` for app-created files only |
| Docs | `.../auth/documents.readonly` / `documents` for export path |
| Tasks | `.../auth/tasks.readonly` / `tasks` for create after confirm |
| Gmail | **Deferred** — high sensitivity; separate consent and retention design |

## Product ideas (post-OAuth)

- **Drive + LLM wiki** — optional export of wiki markdown or structured JSON to a user-chosen Drive folder after confirmation.
- **Docs** — “Meeting notes” export as a new Google Doc from synthesis JSON.
- **Calendar** — create events only from **confirmed** suggestions; show preview and timezone.
- **Tasks** — create tasks in a chosen task list after confirm.

## Token storage (target)

- **Short-lived access** in memory on client for immediate API calls if needed.
- **Refresh tokens** only on server tied to `userId` with encryption at rest.
- **Revocation** — disconnect clears server-side tokens and client session.

## Privacy & consent

- Clear copy that **transcripts and chat** may be sent to Aurva backend / model providers per existing privacy settings.
- Google data: explain what is read, what is written, and retention; link to privacy policy when it exists.

## Current codebase notes

- **OAuth:** `mobile/src/components/GoogleAuthEntry.tsx` (real vs mock by platform client ID).
- **Writes:** `server/src/googleWriteRoutes.ts`; client helper `mobile/src/services/googleWritesViaAurva.ts`.
- **Legacy / optional:** `GET /api/v1/workspace/summary` or older auth path names may still exist for experiments — prefer `/api/v1/auth/google/login` for ID token exchange.

When expanding Calendar/Docs/Drive from the confirmation UI, keep the **confirmation queue** pattern and extend payloads (e.g. RFC3339 for calendar) rather than auto-writing on synthesis.
