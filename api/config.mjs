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

// Reads key, key2, key3, ... from the environment, stopping at the first
// one that is missing or blank (so key, key2, key4 only yields 2 devices,
// not 3 - keep them numbered with no gaps). `key` (device 1) always stays
// the HMAC secret for sessions (see lib/auth.mjs); key2+ are additional
// webhook URLs only, nothing else depends on them.
function readWebhookUrls() {
  const urls = [normalizeWebhookUrl(process.env.key)];
  let i = 2;
  while (true) {
    const raw = process.env['key' + i];
    const url = normalizeWebhookUrl(raw);
    if (!url) {
      break;
    }
    urls.push(url);
    i++;
  }
  return urls;
}

export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  const token = readCookie(req, COOKIE_NAME);
  if (!verifyToken(token)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const webhookUrls = readWebhookUrls();
  if (!webhookUrls[0]) {
    res.status(500).json({ error: 'Webhook URL is not configured' });
    return;
  }

  // webhookUrl (singular) is kept for older cached JS / pages that only
  // ever knew about one device - it's always device 1.
  res.status(200).json({ webhookUrl: webhookUrls[0], webhookUrls });
}
