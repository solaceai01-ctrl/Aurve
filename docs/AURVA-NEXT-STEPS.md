# Aurva — next steps (post–secret hygiene)

High-level status after moving backend credentials out of the mobile tree:

| Area | Status |
|------|--------|
| UI / mock app | Strong baseline (drawer, Home, Meeting, History, People, Settings, etc.) |
| Auth | Mock only (Welcome / sign up / log in / mock Google); **session fields** persist via AsyncStorage (passwords stay in-memory only in `authService`) |
| Audio | Partial — real capture on iOS/Android via `expo-audio`; web recording not supported |
| STT | Mock only in the client; no production STT pipeline wired |
| LLM | Partial — server can use Gemini when `GEMINI_API_KEY` is set; client uses `EXPO_PUBLIC_API_BASE_URL` with mock fallback |
| Wiki / memory | Local only (`wikiService` on disk or in-memory on web); no Drive sync |
| Google integrations (OAuth, Calendar, Tasks, Docs, Drive) | Not started |
| Persistence | **Minimal** — `@react-native-async-storage/async-storage` + Zustand `persist` for app/people/recordings slices (not chat messages or transient mic state) |
| Web export / hosting prep | **`docs/WEB-DEPLOYMENT.md`**, **`docs/VERCEL-DEPLOYMENT.md`**, **`docs/DEPLOYMENT-CHECKLIST.md`** — static export to `dist-web/`, Vercel steps, CORS notes |

## Hygiene / risk

- **Credential hygiene:** Backend service account JSON belongs under **`server/secrets/`** only. Do not restore credential files under **`mobile/`**.
- **If secrets were ever exposed:** Rotate affected keys in Google Cloud; audit git history if anything was committed.

## Suggested order of work (no commitment)

1. Confirm no secret-like files remain under `mobile/` (except ignored local `.env.local` on dev machines).
2. Expand persistence if needed (e.g. chat history, confirmation queue) with the same “no secrets in AsyncStorage” rule.
3. Wire STT and Google APIs **only** on the server; keep the Expo client free of provider secrets.
4. Real auth and Google OAuth when you explicitly scope that phase.

This file is planning only; it does not change product behavior.
