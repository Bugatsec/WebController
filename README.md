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
- **Play Audio From URL**: paste a link, the phone downloads it and plays it
- **Pick on screen**: a phone-shaped popup for the touch actions. Tap on it to fill X/Y, drag to fill a swipe (SX/SY/EX/EY), and optionally send it straight away. You can load a screenshot of your phone as the background
- **URL Opener**: enter any link (for example YouTube) and the phone opens it in Chrome and starts playing
- **Soundboard** (`/soundboard.html`): a grid of sounds from the `sounds/` folder. Each tile can be played on the phone or previewed in the browser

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
| `soundboard.html` | Soundboard page (protected by middleware) |
| `JS/picker.js` | The "Pick on screen" touch popup |
| `JS/soundboard.js` | Soundboard logic (preview in browser, play on phone) |
| `sounds/` | The audio files, plus `sounds.json` (the list shown on the soundboard) |
| `scripts/gen-sounds.mjs` | Rebuilds `sounds/sounds.json` from the files in `sounds/` |
| `macro/` | The MacroDroid macro with the audio commands included |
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

## Audio and Soundboard

These need the macro in `macro/Control_Device_Remotely_with_PlayURL.macro` (import it in MacroDroid and delete any older copy first). Grant MacroDroid **All Files Access** when asked.

| Command | Sent as | What the phone does |
| --- | --- | --- |
| Play Audio From URL | `Tempvar=playurl&audiourl=<url>` | Downloads the link and plays it (file is replaced each time) |
| Soundboard "Phone" button | `Tempvar=playsound&audiourl=<url>&audioname=<file>` | Checks `Download/WebControllerSounds`. If the file is there it plays it, otherwise it downloads it first, then plays it |
| Stop | `Tempvar=stopaudio` | Stops the audio |
| URL Opener | `Tempvar=openurl&linkurl=<url>` | Opens the link in Chrome, waits 6 seconds, then presses media Play |

- The soundboard "Preview" button plays the sound in the browser only, nothing is sent to the phone.
- A sound is only saved after a successful download (HTTP 200), so a failed download is never played or cached.
- The phone downloads sounds from this site, so the site must be reachable without login for files under `/sounds/`.

### Pick on screen

Open it from **Pick on screen** in the X,Y or Gesture section. Set your phone's screen size once (for example 1080 × 2400, shown in your phone's display settings). It is remembered in this browser. Loading a screenshot from the phone sets the size automatically and shows the real screen behind the pad.

- Tap fills X and Y, drag fills SX, SY, EX and EY.
- "Send instantly" sends the action as soon as you let go. Turn it off to only fill the values and press Test yourself.
- The macro's 2-second limit applies, so taps less than 2 seconds apart can be ignored.

### Renaming the URL Opener

The box title is the `URL Opener` text in `app.html` (the `openerTitle` element). Change it to anything you like.

### Adding a sound

1. Put the audio file in `sounds/`.
2. Run `npm run sounds` (adds it to `sounds/sounds.json`). Edit the `name` there if you want a nicer label.
3. Commit and push, Vercel redeploys.

To re-download a sound on the phone (for example after replacing the file), delete it from `Download/WebControllerSounds` or use a new filename.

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
