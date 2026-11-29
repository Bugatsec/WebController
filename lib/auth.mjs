import { createHmac, timingSafeEqual } from 'node:crypto';

export const COOKIE_NAME = 'wc_session';
export const SESSION_MS = 12 * 60 * 60 * 1000;

function getSecret() {
  return String(process.env.key || '').trim();
}

function hmac(secret, data) {
  return createHmac('sha256', secret).update(data).digest('hex');
}

export function createToken() {
  const exp = Date.now() + SESSION_MS;
  const signature = hmac(getSecret(), `wc:${exp}`);
  return `${exp}.${signature}`;
}

export function verifyToken(token) {
  const secret = getSecret();
  if (!secret || typeof token !== 'string') {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }

  const exp = Number(parts[0]);
  if (!Number.isFinite(exp) || exp < Date.now()) {
    return false;
  }

  const expected = hmac(secret, `wc:${exp}`);
  return safeEqual(expected, parts[1]);
}

export function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}

export function readCookie(request, name) {
  const headers = (request && request.headers) || {};
  let header = '';
  if (typeof headers.get === 'function') {
    header = headers.get('cookie') || '';
  } else {
    header = headers.cookie || headers.Cookie || '';
  }

  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) {
      continue;
    }
    if (part.slice(0, index).trim() === name) {
      const value = part.slice(index + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return null;
}
