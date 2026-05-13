# Data sync plan — Aurva (web + mobile, one account)

## Today

- **Persistence:** Zustand + AsyncStorage (`aurva-app-v1`, `aurva-people-v1`, `aurva-recordings-v1`). Passwords are **not** persisted (mock auth uses in-memory registry).
- **Identity:** Mock `AuthUser` only — no server-side user row.
- **Types:** Optional `ownerUserId?: string` on `Recording`, `Person`, and `ExtractedTask` (reserved for future account scoping). Omitted in local-only mode.

## Target architecture

1. **Auth provider** — email magic link, passwordless, or OAuth; issues **Aurva `userId`** and session token.
2. **API + database** — Postgres (or managed equivalent) storing recordings metadata, people, tasks, confirmations state, and encrypted-at-rest fields as needed.
3. **Clients** — web and mobile use the **same** `userId`; sync via REST or GraphQL + optimistic updates.

## Sync rules (draft)

- **Authoritative server** — server wins on conflict for shared fields; client keeps tombstones for deletes.
- **Private mode** — recordings/messages flagged private never leave device until user explicitly exports or disables private mode (policy TBD).
- **Wiki / memory** — today local files; future: optional cloud mirror with explicit opt-in.

## Conflict handling

- Last-write-wins with **version** or `updatedAt` per row; surface merge UI for people and speaker labels when both sides edited.

## Export / delete

- Retain **ZIP export** and **clear local data**; add **server account delete** when backend exists (GDPR-style erasure workflow).

## What not to do before auth exists

- Do not assume `ownerUserId` is set — treat missing as “legacy local user”.
- Do not upload raw audio without consent, size limits, and retention policy.

This file is planning only; implementation is gated on hosted auth and database work.
