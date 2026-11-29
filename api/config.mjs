import { COOKIE_NAME, readCookie, verifyToken } from '../lib/auth.mjs';

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const token = readCookie(req, COOKIE_NAME);
  if (!verifyToken(token)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const webhookUrl = process.env.key || '';
  if (!webhookUrl) {
    res.status(500).json({ error: 'Webhook URL is not configured' });
    return;
  }

  res.status(200).json({ webhookUrl });
}
