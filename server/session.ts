import crypto from 'node:crypto';
import type { Request, Response } from 'express';

export interface BungieSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  membershipId: string;
}

const COOKIE_NAME = 'vvc_bungie_session';
const STATE_COOKIE_NAME = 'vvc_oauth_state';

// Ephemeral fallback key when SESSION_SECRET isn't configured in env
const EPHEMERAL_SECRET = crypto.randomBytes(32);

function getEncryptionKey(): Buffer {
  const raw = process.env.SESSION_SECRET;
  if (raw && raw.trim().length >= 16) {
    return crypto.createHash('sha256').update(raw).digest();
  }
  return EPHEMERAL_SECRET;
}

export function encryptPayload(data: unknown): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const json = JSON.stringify(data);
  const encrypted = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptPayload<T>(token: string): T | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [ivB64, tagB64, dataB64] = parts;
    const iv = Buffer.from(ivB64, 'base64url');
    const tag = Buffer.from(tagB64, 'base64url');
    const encrypted = Buffer.from(dataB64, 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', getEncryptionKey(), iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return JSON.parse(decrypted.toString('utf8')) as T;
  } catch {
    return null;
  }
}

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function buildCookieHeader(name: string, value: string, maxAgeSeconds: number): string {
  const encoded = encodeURIComponent(value);
  return `${name}=${encoded}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=None; Partitioned`;
}

export function setSessionCookie(res: Response, session: BungieSession): void {
  const token = encryptPayload(session);
  const existing = res.getHeader('Set-Cookie');
  const nextCookie = buildCookieHeader(COOKIE_NAME, token, 60 * 60 * 24 * 7);
  if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, nextCookie]);
  } else if (typeof existing === 'string') {
    res.setHeader('Set-Cookie', [existing, nextCookie]);
  } else {
    res.setHeader('Set-Cookie', nextCookie);
  }
}

export function clearSessionCookie(res: Response): void {
  res.setHeader('Set-Cookie', buildCookieHeader(COOKIE_NAME, '', 0));
}

export function getSessionFromRequest(req: Request): BungieSession | null {
  const cookies = parseCookies(req);
  const raw = cookies[COOKIE_NAME];
  if (!raw) return null;
  return decryptPayload<BungieSession>(raw);
}

export function setOAuthStateCookie(res: Response, state: string): void {
  const token = encryptPayload({ state, issuedAt: Date.now() });
  res.setHeader('Set-Cookie', buildCookieHeader(STATE_COOKIE_NAME, token, 60 * 10));
}

export function getAndClearOAuthStateCookie(req: Request, res: Response): { state: string; issuedAt: number } | null {
  const cookies = parseCookies(req);
  const raw = cookies[STATE_COOKIE_NAME];
  res.setHeader('Set-Cookie', buildCookieHeader(STATE_COOKIE_NAME, '', 0));
  if (!raw) return null;
  return decryptPayload<{ state: string; issuedAt: number }>(raw);
}
