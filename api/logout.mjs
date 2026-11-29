import { COOKIE_NAME } from '../lib/auth.mjs';

export default function handler(req, res) {
  const host = req.headers.host || '';
  const secure = !host.startsWith('localhost') && !host.startsWith('127.0.0.1');
  const cookie = [
    `${COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];
  if (secure) {
    cookie.push('Secure');
  }

  res.setHeader('Set-Cookie', cookie.join('; '));
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ ok: true });
}
