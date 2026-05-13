import { Router } from 'express';

function parseBearer(req: { headers: { authorization?: string } }): string | null {
  const m = (req.headers.authorization ?? '').match(/^Bearer\s+(.+)$/i);
  return m?.[1]?.trim() || null;
}

async function gapi(
  path: string,
  accessToken: string,
  init?: { method?: string; body?: string },
): Promise<Response> {
  const method = init?.method ?? 'GET';
  const body = init?.body;
  return fetch(`https://www.googleapis.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: method === 'GET' ? undefined : body,
  });
}

async function tasksApi(
  path: string,
  accessToken: string,
  init?: { method?: string; body?: string },
): Promise<Response> {
  const method = init?.method ?? 'GET';
  const body = init?.body;
  return fetch(`https://tasks.googleapis.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: method === 'GET' ? undefined : body,
  });
}

/** Proxies Google writes using the caller's OAuth access token (never stored on this server in these routes). */
export function createGoogleWriteRouter(): Router {
  const r = Router();

  r.post('/calendar/events', async (req, res) => {
    const token = parseBearer(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Authorization: Bearer <google_access_token>' });
      return;
    }
    const summary = typeof req.body?.summary === 'string' ? req.body.summary : '';
    const start = typeof req.body?.startDateTime === 'string' ? req.body.startDateTime : '';
    const end = typeof req.body?.endDateTime === 'string' ? req.body.endDateTime : '';
    if (!summary.trim() || !start.trim() || !end.trim()) {
      res.status(400).json({ error: 'Missing summary, startDateTime, or endDateTime (RFC3339)' });
      return;
    }
    const body = JSON.stringify({
      summary: summary.trim(),
      start: { dateTime: start.trim() },
      end: { dateTime: end.trim() },
    });
    const r0 = await gapi('/calendar/v3/calendars/primary/events', token, { method: 'POST', body });
    const j = (await r0.json()) as Record<string, unknown>;
    if (!r0.ok) {
      res
        .status(r0.status)
        .json({ error: typeof j.error === 'object' && j.error ? JSON.stringify(j.error) : 'Calendar API error' });
      return;
    }
    res.status(201).json(j);
  });

  r.post('/tasks', async (req, res) => {
    const token = parseBearer(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Authorization: Bearer <google_access_token>' });
      return;
    }
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const taskListId = typeof req.body?.taskListId === 'string' ? req.body.taskListId.trim() : '';
    if (!title) {
      res.status(400).json({ error: 'Missing body.title' });
      return;
    }
    const listId = taskListId || '@default';
    const r0 = await tasksApi(`/tasks/v1/lists/${encodeURIComponent(listId)}/tasks`, token, {
      method: 'POST',
      body: JSON.stringify({ title }),
    });
    const j = (await r0.json()) as Record<string, unknown>;
    if (!r0.ok) {
      res
        .status(r0.status)
        .json({ error: typeof j.error === 'object' && j.error ? JSON.stringify(j.error) : 'Tasks API error' });
      return;
    }
    res.status(201).json(j);
  });

  /** Create an empty Google Doc (via Drive) with the given name. */
  r.post('/docs', async (req, res) => {
    const token = parseBearer(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Authorization: Bearer <google_access_token>' });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : 'Aurva notes';
    const r0 = await gapi('/drive/v3/files?fields=id,name,mimeType,webViewLink', token, {
      method: 'POST',
      body: JSON.stringify({
        name,
        mimeType: 'application/vnd.google-apps.document',
      }),
    });
    const j = (await r0.json()) as Record<string, unknown>;
    if (!r0.ok) {
      res.status(r0.status).json({ error: typeof j.error === 'object' && j.error ? JSON.stringify(j.error) : 'Drive API error' });
      return;
    }
    res.status(201).json(j);
  });

  /** Upload plain text as a new Drive file (metadata + media upload). */
  r.post('/drive/files/text', async (req, res) => {
    const token = parseBearer(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Authorization: Bearer <google_access_token>' });
      return;
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : 'aurva-export.txt';
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    const create = await gapi('/drive/v3/files?fields=id,name', token, {
      method: 'POST',
      body: JSON.stringify({ name, mimeType: 'text/plain' }),
    });
    const created = (await create.json()) as { id?: string; error?: unknown };
    if (!create.ok || !created.id) {
      res.status(create.status).json({ error: created.error ? JSON.stringify(created.error) : 'Drive create failed' });
      return;
    }
    const up = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${created.id}?uploadType=media`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'text/plain; charset=UTF-8',
      },
      body: text,
    });
    const uj = (await up.json()) as Record<string, unknown>;
    if (!up.ok) {
      res.status(up.status).json({ error: uj });
      return;
    }
    res.status(201).json(uj);
  });

  return r;
}
