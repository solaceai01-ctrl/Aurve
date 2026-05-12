# Aurva — phase status

This document aligns **repo reality** with the phase prompts in `AURVA_CURSOR_PHASE_PROMPTS.md` and the starter `MVP-PHASES.md`. Names can differ between docs; what matters is **what is implemented in this repository**.

## Phase 1 — App shell & mock flows

**Status: completed (baseline).**

- Expo + React Native + TypeScript app with drawer navigation, Home chat UI, Meeting mode flow (no live transcript by default), History, People, Tasks, Settings, mock data and placeholder services.

## Auth entry (mock / local only)

**Status: implemented for UX; not production auth.**

- First launch: **Welcome** → **Sign up** or **Log in** or **Continue with Google** (all mock; see `mobile/src/services/authService.ts`).
- After sign-in, existing **onboarding** then the main drawer app. **Log out** in Settings returns to Welcome.
- **Session display state** (signed-in user, onboarding flag, profile, settings, people, recordings metadata) is persisted with **AsyncStorage** + Zustand `persist` — **not** passwords or API keys.
- **TODO:** real backend, SecureStore/MMKV for tokens when real auth ships, and Google OAuth (Phase 6).

## Phase 2 — Local audio

**Status: in progress / partial (see code).**

- Meeting and Home voice flows use `expo-audio` where supported; cloud transcription remains mock unless a backend is wired (`EXPO_PUBLIC_*` transcription URL is still a placeholder in code comments).

## “Phase 6” naming correction — shared backend LLM + web export

**What was built here (not Google Phase 6):**

- **`server/`** — small Node API: `GET /health`, `POST /api/v1/chat`, `POST /api/v1/synthesize`, using **`GEMINI_API_KEY` on the server only**.
- **Mobile / web client** — calls the API when **`EXPO_PUBLIC_API_BASE_URL`** is set; **no Gemini API key in the client bundle** (see `docs/SECURITY-NOTES.md`).
- **Static web export** — `npm run export:web` in `mobile/` for hosting the web build.

This is **shared backend LLM + web export preparation**, not Google productivity integrations.

See **`docs/WEB-DEPLOYMENT.md`**, **`docs/VERCEL-DEPLOYMENT.md`**, and **`docs/DEPLOYMENT-CHECKLIST.md`** for browser export and hosting checklists.

## Real Phase 6 — Google integrations

**Status: not implemented.**

The following are **future work** (no production wiring in this repo yet):

- Google OAuth (sign-in / token handling)
- Google Drive (wiki / file sync)
- Google Docs, Calendar, Tasks (create/read with user consent)
- Gmail (optional, later)

Settings and services still contain **mock / TODO** entries for those areas until a dedicated integration phase is implemented.

## Later phases (privacy, polish, voice agent, etc.)

Tracked in `AURVA_CURSOR_PHASE_PROMPTS.md`; implement only when you explicitly start that phase.

---

**Summary:** Phases 1–2 represent UI + local capture. The current backend is **LLM API + export path**. **Real Phase 6 Google work is still outstanding.**
