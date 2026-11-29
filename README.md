# WebController (Vercel Fork)

A fork of [DhruvChauhan1306/WebController](https://github.com/DhruvChauhan1306/WebController) adapted for deployment on [Vercel](https://vercel.com).

The original project is a web controller for MacroDroid on Android/iOS. It triggers MacroDroid webhooks to perform device actions from a browser.

This fork adds:

- A login page with a username and password
- Server-side session authentication using a signed HttpOnly cookie
- The MacroDroid webhook URL is read from a Vercel environment variable instead of being entered in a popup
- The controller page is protected by Vercel Routing Middleware
- Logout support
- Webhook URL normalization (trims whitespace/quotes, handles trailing `/` or `?`, and adds `https://` if missing)

## Features

- Touch actions by X/Y coordinates, text, view ID, or gesture
- Display dialogs and toast popups
- Show notifications
- Text-to-speech
- Floating text
- Paste text / clear input field
- DIM screen and brightness control
- Variable control (simple and advanced multi-variable mode)
- Quick actions such as Recent, Home, Back, DND, lock screen, Wi-Fi, Bluetooth, torch, hotspot, volume, alarm, and more

## How it works

| Path | Purpose |
| --- | --- |
| `index.html` | Login page |
| `app.html` | Controller UI (protected by middleware) |
| `proxy.js` | Vercel Routing Middleware; redirects unauthenticated users |
| `api/login.mjs` | Validates credentials and sets the session cookie |
| `api/logout.mjs` | Clears the session cookie |
| `api/config.mjs` | Returns the webhook URL to authenticated users |
| `lib/auth.mjs` | HMAC token creation/verification and cookie helpers |
| `vercel.json` | Configures the Routing Middleware entrypoint |
| `package.json` | Enables ES modules (`"type": "module"`) |

## Deploy on Vercel

1. Fork or import this repository into Vercel.
2. In the Vercel project, open **Settings → Environment Variables** and add:

| Name | Value | Environment |
| --- | --- | --- |
| `username` | The username you want to log in with | Production (and Preview if needed) |
| `password` | A strong password | Production (and Preview if needed) |
| `key` | Full MacroDroid webhook URL | Production (and Preview if needed) |

`key` example:

```text
https://trigger.macrodroid.com/<device-id>/<macro-name>
```

3. Deploy the project.
4. Open the deployment URL and log in with the `username` and `password` you configured.
5. Install the required MacroDroid macro: ["Control Device Remotely (From Website) 15+ Features"](https://macrodroidlink.com/macrostore?id=12667).

> Environment variable changes only take effect after a new deployment.

## Security notes

- The webhook URL is never shipped in static JavaScript. It is returned by `/api/config` only after a valid login.
- Sessions are HMAC-signed, `HttpOnly`, `Secure`, `SameSite=Strict` cookies valid for 12 hours.
- The `key` value is also used as the HMAC secret. Changing `key` invalidates all existing sessions.
- Use a long, random password. Anyone with the username and password can control the device.

## Local development

```bash
npx vercel dev
```

Set `username`, `password`, and `key` in your local environment (for example with `vercel env pull .env.local` after linking the project). Do not commit real secrets.

## Credits

- Original project: [DhruvChauhan1306/WebController](https://github.com/DhruvChauhan1306/WebController)
- Original author: Dhruv Chauhan
