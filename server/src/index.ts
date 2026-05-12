import 'dotenv/config';
import cors from 'cors';
import type { CorsOptions } from 'cors';
import express from 'express';
import { geminiGenerateContent, getGeminiKey } from './gemini.js';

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
app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'aurva-api',
    geminiConfigured: Boolean(getGeminiKey()),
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
  "calendarEvents": [{"id": string, "title": string, "startTimeLabel"?: string, "endTimeLabel"?: string, "notes"?: string, "sourceRefs": [...]}],
  "peopleMentioned": [{"name": string, "roleHint"?: string, "sourceRefs": [...]}],
  "unidentifiedSpeakers": [{"label": string, "reason"?: string, "sourceRefs": [...]}],
  "projectTags": string[],
  "suggestedWikiUpdates": [{"id": string, "title": string, "body": string, "sourceRefs": [...]}]
}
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

app.listen(PORT, () => {
  console.log(`aurva-api listening on http://localhost:${PORT}`);
  console.log(`health: http://localhost:${PORT}/health`);
});
