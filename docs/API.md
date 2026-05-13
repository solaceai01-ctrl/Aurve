# Aurva HTTP API (Render backend)

Base URL (production example): `https://aurva-api.onrender.com`  
All JSON bodies use `Content-Type: application/json`. **Gemini** and **Speech-to-Text** credentials live on the server only; the browser sends only `EXPO_PUBLIC_API_BASE_URL`–scoped traffic.

## `GET /health`

**200** — Liveness and safe configuration flags (exact fields evolve with the server).

Typical fields include: `geminiConfigured`, `databaseConfigured`, `jwtConfigured`, `speechToTextLikelyConfigured`, `googleWebClientConfigured`, `time`, etc.

```bash
curl -sS "https://aurva-api.onrender.com/health"
```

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

**Body:** `{ "segments": Array<TranscriptSegment-like>, "recordingId"?: string, "meetingAnchorIso"?: string }`  
Each segment must have string `id`, string `text` (other fields optional). Non-empty array; max 400 segments. Optional **`meetingAnchorIso`** is an RFC3339 instant used in the model prompt so `calendarEvents` can include **`startDateTime` / `endDateTime`** (RFC3339) for Google Calendar flows.

**200:** `{ "text": string }` — raw JSON string from the model (client parses to `LlmStructuredSynthesis`).

**400 / 502:** as above.

## `POST /api/v1/transcribe`

**Body:** `{ "audioBase64": string, "mimeType"?: string, "languageCode"?: string }`  
Large payloads supported (server JSON limit ~35 MB).

**STT:** Controlled by `STT_PROVIDER` (`auto` | `speech` | `gemini`). Default **`auto`** uses **Google Cloud Speech-to-Text** when the service account (or configured path) looks present; otherwise **Gemini multimodal** if `GEMINI_API_KEY` is set.

**200:** `{ "segments": TranscriptSegment[] }`.

## `GET /api/v1/transcribe/:jobId`

**200:** Stub — prefer synchronous `POST /api/v1/transcribe` until a job queue is implemented.

## Auth (Postgres + JWT)

Requires `DATABASE_URL`, `JWT_SECRET`, and `GOOGLE_WEB_CLIENT_ID` (for Google login) as documented in `server/.env.example`.

| Method | Path | Purpose |
|--------|------|---------|
| `POST` | `/api/v1/auth/email/register` | `{ email, password }` → `{ token, user }` |
| `POST` | `/api/v1/auth/email/login` | `{ email, password }` → `{ token, user }` |
| `POST` | `/api/v1/auth/google/login` | `{ idToken }` (Google ID token) → `{ token, user }` |
| `GET` | `/api/v1/auth/me` | `Authorization: Bearer <aurva_jwt>` |
| `POST` | `/api/v1/auth/sync/push` | `Authorization: Bearer <aurva_jwt>`, body `{ scopes: Record<string, { updatedAt: string, data: unknown }> }` — client stores one JSONB row per scope (`recordings`, `people`, `app`, `localActions`, …). |
| `GET` | `/api/v1/auth/sync/pull` | `Authorization: Bearer <aurva_jwt>` |

The mobile app sets **`EXPO_PUBLIC_REMOTE_AUTH=true`** and uses the same API base URL to register/login and to exchange a Google **ID token** after OAuth.

## Google writes (proxy)

Mounted at **`/api/v1/google/writes`**. Each route expects **`Authorization: Bearer <google_oauth_access_token>`** (the user’s Google access token from the client OAuth flow — not the Aurva JWT). The server forwards to Google APIs; it does not store these tokens in these routes.

| Method | Path | Body (JSON) |
|--------|------|-------------|
| `POST` | `/calendar/events` | `summary`, `startDateTime`, `endDateTime` (RFC3339) |
| `POST` | `/tasks` | `title`, optional `taskListId` |
| `POST` | `/docs` | optional `name` — creates empty Google Doc |
| `POST` | `/drive/files/text` | `name`, `text` — plain text file |

The **Expo client** creates **Google Tasks** and **Google Calendar** events (when synthesis includes RFC3339 `startDateTime` / `endDateTime`) on meeting confirmation when Google is connected and `EXPO_PUBLIC_API_BASE_URL` is set. Docs/Drive text uploads are available via these endpoints for follow-up wiring.

## CORS

Browser calls require `Origin` to match `ALLOWED_ORIGINS` (comma-separated) in production. Native apps and `curl` typically send no `Origin` and are allowed per server logic.

Do not commit `.env`, API keys, or service account JSON. Rotate keys if they ever appear in client bundles or public repos.
