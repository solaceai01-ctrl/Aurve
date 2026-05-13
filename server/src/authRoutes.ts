import type { Request, Response, NextFunction } from 'express';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from './db.js';
import { verifyGoogleIdToken } from './googleVerify.js';

export type AuthedRequest = Request & { aurvaUser?: { id: string; email: string } };

function jwtSecret(): string {
  const s = process.env.JWT_SECRET?.trim();
  if (!s) throw new Error('JWT_SECRET is not set');
  return s;
}

function assertJwtConfigured(res: Response): boolean {
  if (!process.env.JWT_SECRET?.trim()) {
    res.status(503).json({ error: 'JWT_SECRET not configured on server' });
    return false;
  }
  return true;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!assertJwtConfigured(res)) {
    return;
  }
  const h = req.headers.authorization ?? '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  if (!m?.[1]) {
    res.status(401).json({ error: 'Missing Authorization: Bearer <token>' });
    return;
  }
  try {
    const payload = jwt.verify(m[1], jwtSecret()) as { sub: string; email: string };
    req.aurvaUser = { id: payload.sub, email: payload.email };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function issueToken(userId: string, email: string): string {
  return jwt.sign({ sub: userId, email }, jwtSecret(), { expiresIn: '30d' });
}

export function createAuthRouter(): Router {
  const r = Router();

  r.post('/email/register', async (req, res) => {
    try {
      if (!assertJwtConfigured(res)) {
        return;
      }
      if (!pool) {
        res.status(503).json({ error: 'Database not configured (set DATABASE_URL)' });
        return;
      }
      const email = String(req.body?.email ?? '')
        .trim()
        .toLowerCase();
      const password = String(req.body?.password ?? '');
      if (!email.includes('@')) {
        res.status(400).json({ error: 'Invalid email' });
        return;
      }
      if (password.length < 8) {
        res.status(400).json({ error: 'Password must be at least 8 characters' });
        return;
      }
      const password_hash = await bcrypt.hash(password, 10);
      const ins = await pool.query(
        `INSERT INTO app_users (email, password_hash) VALUES ($1, $2) RETURNING id, email`,
        [email, password_hash],
      );
      const row = ins.rows[0] as { id: string; email: string };
      const token = issueToken(row.id, row.email);
      res.status(201).json({ token, user: { id: row.id, email: row.email } });
    } catch (e: unknown) {
      const msg = e && typeof e === 'object' && 'code' in e && (e as { code?: string }).code === '23505';
      if (msg) {
        res.status(409).json({ error: 'Email already registered' });
        return;
      }
      console.error('[auth/register]', e);
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  r.post('/email/login', async (req, res) => {
    try {
      if (!assertJwtConfigured(res)) {
        return;
      }
      if (!pool) {
        res.status(503).json({ error: 'Database not configured' });
        return;
      }
      const email = String(req.body?.email ?? '')
        .trim()
        .toLowerCase();
      const password = String(req.body?.password ?? '');
      const q = await pool.query(`SELECT id, email, password_hash FROM app_users WHERE email = $1`, [email]);
      const row = q.rows[0] as { id: string; email: string; password_hash: string | null } | undefined;
      if (!row?.password_hash) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }
      const ok = await bcrypt.compare(password, row.password_hash);
      if (!ok) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }
      const token = issueToken(row.id, row.email);
      res.json({ token, user: { id: row.id, email: row.email } });
    } catch (e) {
      console.error('[auth/login]', e);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  /** Google ID token → Aurva JWT + upsert user by `google_sub` / email. */
  r.post('/google/login', async (req, res) => {
    try {
      if (!assertJwtConfigured(res)) {
        return;
      }
      if (!pool) {
        res.status(503).json({ error: 'Database not configured' });
        return;
      }
      const idToken = String(req.body?.idToken ?? '').trim();
      if (!idToken) {
        res.status(400).json({ error: 'Missing body.idToken' });
        return;
      }
      const g = await verifyGoogleIdToken(idToken);
      const email = g.email.toLowerCase();
      let userId: string;

      const bySub = await pool.query<{ id: string }>(`SELECT id FROM app_users WHERE google_sub = $1`, [g.sub]);
      if (bySub.rows[0]) {
        userId = bySub.rows[0].id;
        await pool.query(`UPDATE app_users SET email = $1 WHERE id = $2`, [email, userId]);
      } else {
        const byEmail = await pool.query<{ id: string }>(`SELECT id FROM app_users WHERE email = $1`, [email]);
        if (byEmail.rows[0]) {
          userId = byEmail.rows[0].id;
          await pool.query(`UPDATE app_users SET google_sub = $1 WHERE id = $2`, [g.sub, userId]);
        } else {
          const ins = await pool.query<{ id: string }>(
            `INSERT INTO app_users (email, google_sub, password_hash) VALUES ($1, $2, NULL) RETURNING id`,
            [email, g.sub],
          );
          userId = ins.rows[0]!.id;
        }
      }

      const token = issueToken(userId, email);
      res.json({ token, user: { id: userId, email } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Google login failed';
      console.error('[auth/google/login]', msg);
      res.status(401).json({ error: msg });
    }
  });

  r.get('/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.aurvaUser });
  });

  r.post('/sync/push', requireAuth, async (req: AuthedRequest, res) => {
    try {
      if (!pool || !req.aurvaUser) {
        res.status(503).json({ error: 'Database not configured' });
        return;
      }
      const scopes = req.body?.scopes;
      if (!scopes || typeof scopes !== 'object' || Array.isArray(scopes)) {
        res.status(400).json({ error: 'Missing body.scopes object' });
        return;
      }
      for (const [scope, payload] of Object.entries(scopes as Record<string, unknown>)) {
        if (!scope.trim()) continue;
        await pool.query(
          `INSERT INTO user_sync_scopes (user_id, scope, payload, updated_at)
           VALUES ($1, $2, $3::jsonb, NOW())
           ON CONFLICT (user_id, scope) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
          [req.aurvaUser.id, scope.slice(0, 128), JSON.stringify(payload)],
        );
      }
      res.json({ ok: true });
    } catch (e) {
      console.error('[sync/push]', e);
      res.status(500).json({ error: 'Sync push failed' });
    }
  });

  r.get('/sync/pull', requireAuth, async (req: AuthedRequest, res) => {
    try {
      if (!pool || !req.aurvaUser) {
        res.status(503).json({ error: 'Database not configured' });
        return;
      }
      const q = await pool.query(`SELECT scope, payload, updated_at FROM user_sync_scopes WHERE user_id = $1`, [
        req.aurvaUser.id,
      ]);
      const scopes: Record<string, unknown> = {};
      for (const row of q.rows as Array<{ scope: string; payload: unknown }>) {
        scopes[row.scope] = row.payload;
      }
      res.json({ scopes });
    } catch (e) {
      console.error('[sync/pull]', e);
      res.status(500).json({ error: 'Sync pull failed' });
    }
  });

  return r;
}
