// PulseARR: sealing Stripe keys and tokens before they reach the database (AES-256-GCM). Format: v1:<iv>:<tag>:<data>,
// each part base64. The key is PULSE_SECRETS_KEY (32 random bytes as base64 or hex, or any string of 32+ characters,
// hashed). When it isn't set, a key derived from APP_JWT_SECRET is used, so a server needs no extra setting; then
// changing APP_JWT_SECRET makes the saved Stripe connections unreadable, and each company connects Stripe again.
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';

export const SEAL_PREFIX = 'v1:';

export function parseKey(secret: string | undefined): Buffer {
  const s = (secret ?? '').replace(/\s+/g, '');
  if (/^[0-9a-f]{64}$/i.test(s)) return Buffer.from(s, 'hex');
  if (/^[A-Za-z0-9+/_-]{42,44}={0,2}$/.test(s)) {
    const bytes = Buffer.from(
      s.replace(/-/g, '+').replace(/_/g, '/'),
      'base64',
    );
    if (bytes.length === 32) return bytes;
  }
  if (s.length >= 32) return createHash('sha256').update(s).digest();
  throw new Error(
    'Set PULSE_SECRETS_KEY (openssl rand -base64 32) or APP_JWT_SECRET.',
  );
}

/** The secret in use: PULSE_SECRETS_KEY, or one derived from APP_JWT_SECRET. */
export function defaultSecret(): string {
  const own = process.env.PULSE_SECRETS_KEY?.trim();
  if (own) return own;
  const jwt = process.env.APP_JWT_SECRET?.trim();
  if (!jwt) return '';
  return createHash('sha256').update(`pulsearr-stripe:${jwt}`).digest('hex');
}

export function seal(value: string, secret = defaultSecret()): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', parseKey(secret), iv);
  const body = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return (
    SEAL_PREFIX +
    [
      iv.toString('base64'),
      cipher.getAuthTag().toString('base64'),
      body.toString('base64'),
    ].join(':')
  );
}

export function unseal(sealed: string, secret = defaultSecret()): string {
  const [version, iv, tag, body] = sealed.split(':');
  if (version !== 'v1' || !iv || !tag || body === undefined)
    throw new Error('This secret is not in a format PulseARR can read.');
  const decipher = createDecipheriv(
    'aes-256-gcm',
    parseKey(secret),
    Buffer.from(iv, 'base64'),
    { authTagLength: 16 },
  );
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(body, 'base64')),
    decipher.final(),
  ]).toString('utf8');
}
