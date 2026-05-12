/** Proxies read-only Google Workspace calls using the caller's OAuth access token (never stored on server). */

async function tasksFetch(path: string, accessToken: string, init?: RequestInit): Promise<Response> {
  return fetch(`https://tasks.googleapis.com${path}`, {
    ...init,
    headers: {
      ...(init?.headers as Record<string, string> | undefined),
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });
}

async function gfetch(path: string, accessToken: string, init?: RequestInit): Promise<Response> {
  return fetch(`https://www.googleapis.com${path}`, {
    ...init,
    headers: {
      ...(init?.headers as Record<string, string> | undefined),
      Authorization: `Bearer ${accessToken}`,
      Accept: 'application/json',
    },
  });
}

export async function fetchDriveFileSample(accessToken: string): Promise<{ name: string; id: string }[]> {
  const q = encodeURIComponent("trashed = false");
  const r = await gfetch(
    `/drive/v3/files?pageSize=8&fields=files(id,name,mimeType)&orderBy=modifiedTime desc&q=${q}`,
    accessToken,
  );
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`Drive ${r.status}: ${t.slice(0, 200)}`);
  }
  const j = (await r.json()) as { files?: { id: string; name: string }[] };
  return (j.files ?? []).map((f) => ({ id: f.id, name: f.name }));
}

export async function fetchCalendarEventSample(accessToken: string): Promise<{ summary: string; start?: string }[]> {
  const timeMin = encodeURIComponent(new Date().toISOString());
  const r = await gfetch(
    `/calendar/v3/calendars/primary/events?maxResults=8&singleEvents=true&orderBy=startTime&timeMin=${timeMin}`,
    accessToken,
  );
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`Calendar ${r.status}: ${t.slice(0, 200)}`);
  }
  const j = (await r.json()) as { items?: { summary?: string; start?: { dateTime?: string; date?: string } }[] };
  return (j.items ?? []).map((ev) => ({
    summary: ev.summary ?? '(no title)',
    start: ev.start?.dateTime ?? ev.start?.date,
  }));
}

export async function fetchTaskListSample(accessToken: string): Promise<{ title: string; id: string }[]> {
  const r = await tasksFetch(`/tasks/v1/users/@me/lists?maxResults=10`, accessToken);
  if (!r.ok) {
    const t = await r.text();
    throw new Error(`Tasks ${r.status}: ${t.slice(0, 200)}`);
  }
  const j = (await r.json()) as { items?: { id: string; title: string }[] };
  return (j.items ?? []).map((x) => ({ id: x.id, title: x.title }));
}

/** Docs API is document-scoped; return a note plus optional first doc id from Drive with mimeType google doc. */
export async function fetchDocsNote(accessToken: string): Promise<{ note: string; recentDocNames: string[] }> {
  const q = encodeURIComponent("mimeType = 'application/vnd.google-apps.document' and trashed = false");
  const r = await gfetch(`/drive/v3/files?pageSize=5&fields=files(name)&q=${q}`, accessToken);
  if (!r.ok) {
    return {
      note: 'Could not list Google Docs via Drive API.',
      recentDocNames: [],
    };
  }
  const j = (await r.json()) as { files?: { name: string }[] };
  const names = (j.files ?? []).map((f) => f.name);
  return {
    note:
      'Google Docs are opened by file id. Aurva lists recent Docs from Drive; full editor integration is not wired in this build.',
    recentDocNames: names,
  };
}

export async function workspaceSummary(accessToken: string): Promise<{
  drive: { id: string; name: string }[];
  calendar: { summary: string; start?: string }[];
  tasks: { id: string; title: string }[];
  docs: { note: string; recentDocNames: string[] };
}> {
  const [drive, calendar, tasks, docs] = await Promise.all([
    fetchDriveFileSample(accessToken),
    fetchCalendarEventSample(accessToken),
    fetchTaskListSample(accessToken),
    fetchDocsNote(accessToken),
  ]);
  return { drive, calendar, tasks, docs };
}
