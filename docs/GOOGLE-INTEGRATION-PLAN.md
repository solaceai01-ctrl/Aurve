# Google integration plan — Aurva

**Status:** Not enabled in the public web prototype. “Continue with Google” uses **mock local sign-in**. This document is the roadmap for real OAuth and Workspace features.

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

- Server may include optional routes (`/api/v1/auth/google`, `/api/v1/workspace/summary`) for future use — they are **not part of the default prototype UX** until OAuth is approved and configured.

When this phase is approved, update `docs/AURVA-NEXT-STEPS.md` and remove “mock Google only” from the product checklist for that release.
