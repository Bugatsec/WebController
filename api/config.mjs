import { COOKIE_NAME, readCookie, verifyToken } from '../lib/auth.mjs';

function normalizeWebhookUrl(value) {
  let url = String(value || '').trim();
  url = url.replace(/^['"]+|['"]+$/g, '').trim();
  url = url.replace(/[?&]+$/, '').replace(/\/+$/, '');

  if (!url) {
    return '';
  }

  if (!/^https?:\/\//i.test(url)) {
    if (/^[^\/\s]+\.[^\/\s]+/.test(url)) {
      url = 'https://' + url;
    } else {
      url = 'https://trigger.macrodroid.com/' + url.replace(/^\/+/, '');
    }
  }

  return url;
}

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const token = readCookie(req, COOKIE_NAME);
  if (!verifyToken(token)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const webhookUrl = normalizeWebhookUrl(process.env.key);
  if (!webhookUrl) {
    res.status(500).json({ error: 'Webhook URL is not configured' });
    return;
  }

  res.status(200).json({ webhookUrl });
}
