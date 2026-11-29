import { COOKIE_NAME, SESSION_MS, createToken, safeEqual } from '../lib/auth.mjs';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const username = body && body.username ? String(body.username) : '';
  const password = body && body.password ? String(body.password) : '';

  const expectedUser = process.env.username || '';
  const expectedPass = process.env.password || '';

  if (!expectedUser || !expectedPass || !process.env.key) {
    res.status(500).json({ error: 'Server is not configured correctly' });
    return;
  }

  const usernameMatches = safeEqual(username, expectedUser);
  const passwordMatches = safeEqual(password, expectedPass);

  if (usernameMatches && passwordMatches) {
    const token = createToken();
    const host = req.headers.host || '';
    const secure = !host.startsWith('localhost') && !host.startsWith('127.0.0.1');
    const cookie = [
      `${COOKIE_NAME}=${encodeURIComponent(token)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Strict',
      `Max-Age=${Math.floor(SESSION_MS / 1000)}`,
    ];
    if (secure) {
      cookie.push('Secure');
    }
    res.setHeader('Set-Cookie', cookie.join('; '));
    res.status(200).json({ ok: true });
    return;
  }

  res.status(401).json({ error: 'Invalid username or password' });
}
