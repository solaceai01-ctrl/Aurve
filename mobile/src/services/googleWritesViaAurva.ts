import { getExpoPublicApiBase } from '../config/publicEnv';

/** `POST /api/v1/google/writes/calendar/events` — Bearer is the user’s Google OAuth access token. */
export async function createGoogleCalendarEventViaAurva(
  googleAccessToken: string,
  input: { summary: string; startDateTime: string; endDateTime: string },
): Promise<void> {
  const base = getExpoPublicApiBase();
  if (!base) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');
  const res = await fetch(`${base}/api/v1/google/writes/calendar/events`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${googleAccessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      summary: input.summary,
      startDateTime: input.startDateTime,
      endDateTime: input.endDateTime,
    }),
  });
  if (!res.ok) {
    const j = (await res.json()) as { error?: string };
    throw new Error(j.error ?? `Calendar write failed (${res.status})`);
  }
}

/** `POST /api/v1/google/writes/tasks` — Bearer is the user’s Google OAuth access token. */
export async function createGoogleTaskViaAurva(googleAccessToken: string, title: string): Promise<void> {
  const base = getExpoPublicApiBase();
  if (!base) throw new Error('EXPO_PUBLIC_API_BASE_URL is not set');
  const res = await fetch(`${base}/api/v1/google/writes/tasks`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${googleAccessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title }),
  });
  if (!res.ok) {
    const j = (await res.json()) as { error?: string };
    throw new Error(j.error ?? `Tasks write failed (${res.status})`);
  }
}
