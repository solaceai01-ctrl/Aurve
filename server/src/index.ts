import 'dotenv/config';
import cors from 'cors';
import type { CorsOptions } from 'cors';
import express from 'express';
import { initDb } from './db.js';
import { geminiGenerateContent, getGeminiModelSummary } from './gemini.js';
import { transcribeAudioPrimary } from './transcribe.js';
import { verifyGoogleIdToken } from './googleVerify.js';
import { workspaceSummary } from './googleWorkspace.js';
import { createAuthRouter } from './authRoutes.js';
import { createGoogleWriteRouter } from './googleWriteRoutes.js';
import { isSpeechToTextLikelyConfigured } from './sttGoogleSpeech.js';

const PORT = Number(process.env.PORT) || 8787;

function parseOriginsList(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

function isLocalhostStyleOrigin(origin: string): boolean {
  try {
    const { hostname } = new URL(origin);
    return hostname === 'localhost' || hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

/**
 * CORS: prefer `ALLOWED_ORIGINS` (comma-separated). Falls back to `CORS_ORIGINS` for older env files.
 * - Explicit list: only those origins (requests with no `Origin`, e.g. native/curl, are allowed).
 * - `*` in list: non-production allows all; production allows localhost only and logs a TODO.
 * - Unset / empty: non-production allows localhost/127.0.0.1 only; production denies browser origins until configured.
 */
function corsOptions(): CorsOptions {
  const raw = process.env.ALLOWED_ORIGINS?.trim() || process.env.CORS_ORIGINS?.trim();
  const allowed = parseOriginsList(raw);
  const isProd = process.env.NODE_ENV === 'production';

  if (allowed.length === 0) {
    if (isProd) {
      console.warn(
        '[cors] TODO: set ALLOWED_ORIGINS in production to your deployed Aurva web origin(s). Denying cross-origin browser requests until then.',
      );
    }
    return {
      origin(origin, cb) {
        if (!origin) {
          cb(null, true);
          return;
        }
        if (!isProd && isLocalhostStyleOrigin(origin)) {
          cb(null, true);
          return;
        }
        cb(null, false);
      },
    };
  }

  if (allowed.length === 1 && allowed[0] === '*') {
    if (isProd) {
      console.warn(
        '[cors] TODO: replace ALLOWED_ORIGINS=* with your real deployed Aurva domain(s). Localhost-only fallback is enforced for browser origins.',
      );
    }
    return {
      origin(origin, cb) {
        if (!origin) {
          cb(null, true);
          return;
        }
        if (isProd) {
          cb(null, isLocalhostStyleOrigin(origin));
          return;
        }
        cb(null, true);
      },
    };
  }

  return {
    origin(origin, cb) {
      if (!origin) {
        cb(null, true);
        return;
      }
      if (allowed.includes(origin)) {
        cb(null, true);
        return;
      }
      cb(null, false);
    },
  };
}

const app = express();
app.use(cors(corsOptions()));
app.use(express.json({ limit: '35mb' }));

app.get('/health', (_req, res) => {
  const gemini = getGeminiModelSummary();
  res.json({
    ok: true,
    service: 'aurva-api',
    geminiConfigured: gemini.configured,
    geminiModelMode: gemini.mode,
    geminiModel: gemini.model ?? null,
    googleWebClientConfigured: Boolean(process.env.GOOGLE_WEB_CLIENT_ID?.trim()),
    databaseConfigured: Boolean(process.env.DATABASE_URL?.trim()),
    jwtConfigured: Boolean(process.env.JWT_SECRET?.trim()),
    sttProvider: process.env.STT_PROVIDER?.trim() || 'auto',
    speechClientLikelyConfigured: isSpeechToTextLikelyConfigured(),
    time: new Date().toISOString(),
  });
});

/** Home assistant — plain text reply (Gemini on server only). */
app.post('/api/v1/chat', async (req, res) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    if (!text.trim()) {
      res.status(400).json({ error: 'Missing body.text' });
      return;
    }
    if (text.length > 32000) {
      res.status(400).json({ error: 'body.text exceeds maximum length (32000 characters)' });
      return;
    }
    const prompt = `You are Aurva, a concise productivity and meeting assistant. Reply in plain language, at most 6 short paragraphs or bullet lines. Be helpful and specific. User message:\n${text}`;
    const reply = await geminiGenerateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.5, maxOutputTokens: 1024 },
    });
    res.json({ reply: reply.trim() || 'Empty model response.' });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    console.error('[chat]', msg);
    res.status(502).json({ error: msg });
  }
});

/** Meeting synthesis — raw JSON text from Gemini (client normalizes). */
app.post('/api/v1/synthesize', async (req, res) => {
  try {
    const segments = req.body?.segments;
    if (!Array.isArray(segments)) {
      res.status(400).json({ error: 'Missing body.segments array' });
      return;
    }
    const MAX_SEGMENTS = 400;
    if (segments.length === 0) {
      res.status(400).json({ error: 'body.segments must be a non-empty array' });
      return;
    }
    if (segments.length > MAX_SEGMENTS) {
      res.status(400).json({ error: `body.segments too large (max ${MAX_SEGMENTS})` });
      return;
    }
    for (let i = 0; i < segments.length; i++) {
      const s = segments[i] as Record<string, unknown>;
      if (!s || typeof s !== 'object') {
        res.status(400).json({ error: `Invalid segment at index ${i}` });
        return;
      }
      if (typeof s.id !== 'string' || !s.id.trim()) {
        res.status(400).json({ error: `Segment ${i}: id must be a non-empty string` });
        return;
      }
      if (typeof s.text !== 'string') {
        res.status(400).json({ error: `Segment ${i}: text must be a string` });
        return;
      }
    }
    const meetingAnchorIso =
      typeof req.body?.meetingAnchorIso === 'string' && req.body.meetingAnchorIso.trim()
        ? req.body.meetingAnchorIso.trim()
        : new Date().toISOString();
    const payload = JSON.stringify(
      segments.map((s: Record<string, unknown>) => ({
        id: s.id,
        startTime: s.startTime,
        endTime: s.endTime,
        speakerLabel: s.speakerLabel,
        text: s.text,
      })),
    );
    const prompt = `You are Aurva, a meeting intelligence assistant. Analyze this transcript JSON and return ONLY valid JSON (no markdown fences) with this shape:
{
  "summary": string,
  "bulletPoints": string[],
  "decisions": string[],
  "actionItems": [{"id": string, "title": string, "dueHint"?: string, "priority": "low"|"medium"|"high", "sourceRefs": [{"segmentId": string, "startTime"?: string, "endTime"?: string, "speakerLabel"?: string}]}],
  "calendarEvents": [{"id": string, "title": string, "startTimeLabel"?: string, "endTimeLabel"?: string, "startDateTime"?: string, "endDateTime"?: string, "notes"?: string, "sourceRefs": [...]}],
  "peopleMentioned": [{"name": string, "roleHint"?: string, "sourceRefs": [...]}],
  "unidentifiedSpeakers": [{"label": string, "reason"?: string, "sourceRefs": [...]}],
  "projectTags": string[],
  "suggestedWikiUpdates": [{"id": string, "title": string, "body": string, "sourceRefs": [...]}]
}
For each calendar event, when you can infer a concrete time window, set "startDateTime" and "endDateTime" as RFC3339 / ISO-8601 instant strings (e.g. 2026-05-14T15:00:00-07:00 or Z). Interpret relative phrases ("tomorrow 3pm", "next Tuesday 10am") using the meeting anchor instant below (wall-clock context). Prefer a 30–60 minute default duration when the end time is unclear. Human-readable "startTimeLabel"/"endTimeLabel" are still welcome for UI.
Meeting anchor (ISO): ${meetingAnchorIso}
Use segment "id" values from the transcript in sourceRefs.segmentId when citing evidence.
Transcript segments:
${payload}`;
    const raw = await geminiGenerateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 8192,
        responseMimeType: 'application/json',
      },
    });
    res.json({ text: raw });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    console.error('[synthesize]', msg);
    res.status(502).json({ error: msg });
  }
});

/**
 * Async job polling stub. The mobile client currently uses inline transcription responses;
 * use POST /api/v1/transcribe with base64 audio instead.
 */
app.get('/api/v1/transcribe/:jobId', (req, res) => {
  const jobId = typeof req.params.jobId === 'string' ? req.params.jobId : '';
  res.status(200).json({
    jobId: jobId || 'unknown',
    status: 'not_used',
    message:
      'This deployment does not queue transcription jobs. Use POST /api/v1/transcribe with audioBase64, or the client mock pipeline.',
  });
});

/** Transcribe meeting audio (Gemini multimodal; same key as /chat). */
app.post('/api/v1/transcribe', async (req, res) => {
  try {
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/mp4';
    const languageCode = typeof req.body?.languageCode === 'string' ? req.body.languageCode : 'en-US';
    if (!audioBase64.trim()) {
      res.status(400).json({ error: 'Missing body.audioBase64' });
      return;
    }
    const segments = await transcribeAudioPrimary(audioBase64, mimeType, languageCode);
    res.json({ segments });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    console.error('[transcribe]', msg);
    res.status(502).json({ error: msg });
  }
});

/** Verify Google ID token (optional path when client uses id-token flow). */
app.post('/api/v1/auth/google', async (req, res) => {
  try {
    const idToken = typeof req.body?.idToken === 'string' ? req.body.idToken : '';
    if (!idToken.trim()) {
      res.status(400).json({ error: 'Missing body.idToken' });
      return;
    }
    const user = await verifyGoogleIdToken(idToken.trim());
    res.json(user);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    console.error('[auth/google]', msg);
    res.status(401).json({ error: msg });
  }
});

/** Aggregate Drive / Calendar / Tasks / Docs preview using caller's Google OAuth access token. */
app.get('/api/v1/workspace/summary', async (req, res) => {
  try {
    const auth = req.headers.authorization ?? '';
    const m = auth.match(/^Bearer\s+(.+)$/i);
    const token = m?.[1]?.trim();
    if (!token) {
      res.status(401).json({ error: 'Missing Authorization: Bearer <google_access_token>' });
      return;
    }
    const summary = await workspaceSummary(token);
    res.json(summary);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Unknown error';
    console.error('[workspace]', msg);
    res.status(502).json({ error: msg });
  }
});

app.use('/api/v1/auth', createAuthRouter());
app.use('/api/v1/google/writes', createGoogleWriteRouter());

async function start() {
  await initDb();
  app.listen(PORT, () => {
    console.log(`aurva-api listening on http://localhost:${PORT}`);
    console.log(`health: http://localhost:${PORT}/health`);
  });
}

void start();
