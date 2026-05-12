import 'dotenv/config';

const GEMINI_MODEL_CANDIDATES = ['gemini-2.0-flash', 'gemini-1.5-flash-latest', 'gemini-1.5-flash'];

export function getGeminiKey(): string {
  return (process.env.GEMINI_API_KEY ?? '').trim();
}

export async function geminiGenerateContent(body: Record<string, unknown>): Promise<string> {
  const key = getGeminiKey();
  if (!key) throw new Error('GEMINI_API_KEY is not set on the server');
  let lastMessage = 'Gemini request failed';
  for (const model of GEMINI_MODEL_CANDIDATES) {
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
