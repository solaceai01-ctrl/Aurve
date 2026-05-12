# Aurva — live URLs and how to test

## Production-style endpoints (current)

| Role | URL |
|------|-----|
| **Frontend (Vercel)** | https://dist-web-azure.vercel.app |
| **Backend (Render)** | https://aurva-api.onrender.com |

Do **not** share internal env values, API keys, or service account JSON publicly.

## Quick tests (no secrets)

1. **Backend health** — browser or curl: `https://aurva-api.onrender.com/health` → `ok: true`, `geminiConfigured` should be `true` in production when the key is set on Render.
2. **Frontend** — open the Vercel URL; clear site data for a **fresh** landing experience.
3. **Sign up** (mock) — create a user; confirm you reach the app / onboarding.
4. **Home chat** — with `EXPO_PUBLIC_API_BASE_URL` set at **build** time for that deploy, messages should hit `/api/v1/chat`. Without it, the client uses mock replies (still valid UX for UI-only demos).
5. **Meeting** — use web demo transcript → **Synthesize** → expect network call to `/api/v1/synthesize` when API base is configured.

## Build-time frontend config

Only **public** vars are embedded in the static bundle, e.g.:

- `EXPO_PUBLIC_API_BASE_URL` — Render API origin (no trailing slash required).

Never set `GEMINI_API_KEY` or Google service credentials in Vercel for the Expo web app.

## Limitations (this release)

- Mock authentication; no shared cloud account yet.
- Web: no microphone recording path.
- Google Calendar/Drive/Tasks/Docs: **not** wired in the default UX — see `docs/GOOGLE-INTEGRATION-PLAN.md`.
- Android store release and custom domain: **out of scope** for this track.

## QA checklist

See `docs/LIVE-WEB-QA.md`.
