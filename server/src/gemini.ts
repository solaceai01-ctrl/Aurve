import 'dotenv/config';

/** Tried in order until one succeeds (Google retires names over time). See https://ai.google.dev/gemini-api/docs/models */
const GEMINI_MODEL_CANDIDATES = [
  'gemini-2.5-flash',
  'gemini-3-flash-preview',
  'gemini-3.1-flash-lite',
  'gemini-2.0-flash',
  'gemini-1.5-flash-latest',
];

export function getGeminiKey(): string {
  return (process.env.GEMINI_API_KEY ?? '').trim();
}

/** Safe summary for /health — no API keys. */
export function getGeminiModelSummary(): { configured: boolean; mode: 'pinned' | 'auto'; model?: string } {
  const configured = Boolean(getGeminiKey());
  const override = (process.env.GEMINI_MODEL ?? '').trim();
  if (override) {
    return { configured, mode: 'pinned', model: override };
  }
  return { configured, mode: 'auto' };
}

export async function geminiGenerateContent(body: Record<string, unknown>): Promise<string> {
  const key = getGeminiKey();
  if (!key) throw new Error('GEMINI_API_KEY is not set on the server');
  const override = (process.env.GEMINI_MODEL ?? '').trim();
  const models = override
    ? [override, ...GEMINI_MODEL_CANDIDATES.filter((m) => m !== override)]
    : GEMINI_MODEL_CANDIDATES;
  let lastMessage = 'Gemini request failed';
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as Record<string, unknown>;
    if (!res.ok) {
      lastMessage =
        typeof json?.error === 'object' && json.error && 'message' in (json.error as object)
          ? String((json.error as { message?: string }).message)
          : `HTTP ${res.status}`;
      continue;
    }
    const candidates = json.candidates as Array<{ content?: { parts?: Array<{ text?: string }> } }> | undefined;
    const text =
      candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
    if (text.trim()) return text;
  }
  throw new Error(lastMessage);
}
