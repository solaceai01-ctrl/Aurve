import { OAuth2Client } from 'google-auth-library';

const audience = (): string | undefined => {
  const a = process.env.GOOGLE_WEB_CLIENT_ID?.trim();
  return a || undefined;
};

export async function verifyGoogleIdToken(idToken: string): Promise<{
  sub: string;
  email: string;
  name: string;
  picture?: string;
}> {
  const aud = audience();
  if (!aud) {
    throw new Error('GOOGLE_WEB_CLIENT_ID is not set on the server (required to verify Google ID tokens)');
  }
  const client = new OAuth2Client(aud);
  const ticket = await client.verifyIdToken({ idToken, audience: aud });
  const p = ticket.getPayload();
  if (!p?.email) {
    throw new Error('Google token has no email claim');
  }
  return {
    sub: p.sub ?? '',
    email: p.email,
    name: (p.name as string) || p.email.split('@')[0] || 'User',
    picture: typeof p.picture === 'string' ? p.picture : undefined,
  };
}
