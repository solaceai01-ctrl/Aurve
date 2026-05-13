# Speech-to-text (STT) plan — Aurva

## Current behavior (prototype)

- **Mobile (native):** `transcriptionService` can call `POST /api/v1/transcribe` with base64 audio when `EXPO_PUBLIC_API_BASE_URL` is set; otherwise mock pipeline.
- **Web:** No `MediaRecorder` in product scope yet — meeting flow uses **sample / uploaded transcript JSON** plus `POST /api/v1/synthesize`. Voice on Home shows an explicit message that recording is mobile-first.
- **Server:** `POST /api/v1/transcribe` uses **Gemini multimodal** with the same `GEMINI_API_KEY` as chat/synthesize (not Google Cloud Speech-to-Text v1). `GET /api/v1/transcribe/:jobId` returns a **stub** (no async job queue yet).

## Goals

1. **Server-only secrets** — no STT provider keys in Expo env beyond public API base URL.
2. **Consistent segment shape** — align with `TranscriptSegment` in `mobile/src/types`.
3. **Optional async jobs** — if uploads become large or latency high, introduce a real job id + polling or webhooks (TBD).

## Provider options

| Option | Pros | Cons |
|--------|------|------|
| **Google Cloud Speech-to-Text** | Strong accuracy, streaming APIs, compliance story | Billing, service account or API key management on server |
| **Gemini multimodal (current)** | Already integrated; one key | Model/policy changes; cost/latency for long audio |
| **Whisper / faster-whisper (self-host or API)** | Open weights; predictable cost when self-hosted | Ops burden or third-party API trust |

**Recommendation:** Keep **Gemini multimodal** for the prototype. When production SLAs matter, evaluate **Google Speech-to-Text** for long meetings and **Whisper** for a portable fallback — decision gated on budget and compliance.

## Next implementation steps (when approved)

1. Add explicit **max audio duration** and **size checks** on `POST /api/v1/transcribe`.
2. Add structured **error codes** (400 vs 413 vs 502) without leaking raw provider errors.
3. Optional: **async** `POST` returning `jobId` + worker + `GET` job status (replace stub).
4. Wire **native** recording to upload chunks or full file with retry.

## Out of scope (unless requested)

- Browser `MediaRecorder` capture.
- Storing raw audio server-side without user consent and retention policy.
