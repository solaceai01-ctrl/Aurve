import pg from 'pg';

const { Pool } = pg;

/** When unset, email/password auth and `/sync` are unavailable (503). */
export const pool: pg.Pool | null =
  typeof process.env.DATABASE_URL === 'string' && process.env.DATABASE_URL.trim()
    ? new Pool({
        connectionString: process.env.DATABASE_URL.trim(),
        ssl: process.env.DATABASE_SSL === 'false' ? undefined : { rejectUnauthorized: false },
      })
    : null;

export async function initDb(): Promise<void> {
  if (!pool) {
    console.warn('[db] DATABASE_URL not set — shared auth and sync routes disabled');
    return;
  }
  try {
    await pool.query('CREATE EXTENSION IF NOT EXISTS pgcrypto');
  } catch {
    // Some hosts disallow extension create — gen_random_uuid may still exist on newer PG
  }
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      google_sub TEXT UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_sync_scopes (
      user_id UUID NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
      scope TEXT NOT NULL,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, scope)
    );
  `);
  console.log('[db] Schema ready');
}
