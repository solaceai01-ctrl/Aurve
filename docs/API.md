# Aurva HTTP API (Render backend)

Base URL (production example): `https://aurva-api.onrender.com`  
All JSON bodies use `Content-Type: application/json`. No API key in the browser — only the server holds `GEMINI_API_KEY`.

## `GET /health`

**200** — Liveness and safe configuration flags.

```bash
curl -sS "https://aurva-api.onrender.com/health"
```

Example shape:

```json
{
  "ok": true,
  "service": "aurva-api",
  "geminiConfigured": true,
  "geminiModelMode": "auto",
  "geminiModel": null,
  "googleWebClientConfigured": false,
  "time": "2026-05-12T12:00:00.000Z"
}
```

- `geminiModelMode`: `"pinned"` if `GEMINI_MODEL` is set, else `"auto"` (internal fallback list).
- `geminiModel`: non-null when pinned — safe to expose (not a secret).

## `POST /api/v1/chat`

**Body:** `{ "text": string }` — required, non-empty; max 32 000 characters.

**200:** `{ "reply": string }`  
**400:** validation error  
**502:** upstream / model error (message is sanitized; never includes API keys)

```bash
curl -sS -X POST "https://aurva-api.onrender.com/api/v1/chat" \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"Say hello in one sentence.\"}"
```

## `POST /api/v1/synthesize`

**Body:** `{ "segments": Array<TranscriptSegment-like> }`  
Each segment must have string `id`, string `text` (other fields optional). Non-empty array; max 400 segments.

**200:** `{ "text": string }` — raw JSON string from the model (client parses to `LlmStructuredSynthesis`).

**400 / 502:** as above.

## `POST /api/v1/transcribe`

**Body:** `{ "audioBase64": string, "mimeType"?: string, "languageCode"?: string }`  
Large payloads supported (server JSON limit ~35 MB). Requires `GEMINI_API_KEY`.

**200:** `{ "segments": TranscriptSegment[] }` (shape depends on server implementation).

## `GET /api/v1/transcribe/:jobId`

**200:** Stub response — async job polling is not used in the current client; prefer `POST /api/v1/transcribe`.

## CORS

Browser calls require `Origin` to match `ALLOWED_ORIGINS` (comma-separated) in production. Native apps and `curl` typically send no `Origin` and are allowed per server logic.

## Optional (advanced / future)

- `POST /api/v1/auth/google` — ID token verification when `GOOGLE_WEB_CLIENT_ID` is set.
- `GET /api/v1/workspace/summary` — requires `Authorization: Bearer <google_access_token>` (not used in the current public web prototype).

Do not commit `.env`, API keys, or service account JSON. Rotate keys if they ever appear in client bundles or public repos.
