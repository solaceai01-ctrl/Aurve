# Speech-to-text (STT) plan — Aurva

## Current behavior

- **Server `POST /api/v1/transcribe`:** Uses `STT_PROVIDER` (`auto` | `speech` | `gemini`). Default **`auto`**: prefers **Google Cloud Speech-to-Text** when credentials look configured (`GOOGLE_APPLICATION_CREDENTIALS` / project + Speech API enabled), otherwise **Gemini multimodal** when `GEMINI_API_KEY` is set.
- **Mobile (native):** Reads the recorded file as base64 and calls the transcribe endpoint when `EXPO_PUBLIC_API_BASE_URL` is set; otherwise the in-app mock pipeline.
- **Web:** Home and Meeting use **`MediaRecorder`** (WebM/Opus when supported) and **`transcribeWebBase64`** → the same `POST /api/v1/transcribe` endpoint. Meeting still supports sample / uploaded transcript JSON for offline demos.

## Goals (unchanged direction)

1. **Server-only secrets** — no STT provider keys in the Expo bundle beyond the public API base URL.
2. **Consistent segment shape** — `TranscriptSegment` in `mobile/src/types`.
3. **Optional async jobs** — if uploads become large, add job id + polling (TBD).

## Next steps

1. Enforce **max audio duration** and **size** on `POST /api/v1/transcribe`.
2. Structured **error codes** (400 / 413 / 502) without leaking raw provider errors.
3. Optional **async** transcribe + worker + `GET` job status (replace stub `GET /api/v1/transcribe/:jobId` when needed).

## Out of scope unless requested

- Long-term **retention** of raw audio on the server without explicit consent and policy.
