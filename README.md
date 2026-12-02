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
- **Authenticate User**: enter a title and description, the phone shows a fingerprint/PIN prompt with them and blocks all touches until the person authenticates
- **URL Opener**: enter any link (for example YouTube) and the phone opens it in Chrome and starts playing
- **Soundboard** (`/soundboard.html`): a grid of sounds from the `sounds/` folder. Each tile can be played on the phone or previewed in the browser
- **Find My Phone**: a Ring Phone button, plus Get Location / Get Selfie buttons that email the result to an address you type in. The phone's existing "text it to ring/locate/photograph it" tricks still work too — see [Find My Phone](#find-my-phone) below
- **Multiple devices**: add `key2`, `key3`, … environment variables and a device switcher appears above the dashboard so you can control more than one phone from one deployment — see [Multiple devices](#multiple-devices) below
- **`/t/`**: a second, static, no-login, no-server version for a quick one-off — see [/t/ - static, no-login version](#t---static-no-login-version) below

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
| `JS/picker.js` | The "Pick on screen" touch popup (injects its own styles, shows an error message if it cannot open) |
| `JS/soundboard.js` | Soundboard logic (preview in browser, play on phone) |
| `sounds/` | The audio files, plus `sounds.json` (the list shown on the soundboard) |
| `scripts/gen-sounds.mjs` | Rebuilds `sounds/sounds.json` from the files in `sounds/` |
| `macro/` | The MacroDroid macro with the audio commands included |
| `t/` | Standalone static controller (no login, no server) — deployed separately to GitHub Pages, see [/t/](#t---static-no-login-version) |
| `.github/workflows/pages-t.yml` | GitHub Actions workflow that deploys only `t/` to GitHub Pages |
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

Controlling more than one phone from this one deployment? Add `key2`, `key3`, etc. the same way — see [Multiple devices](#multiple-devices).

3. Deploy the project.
4. Open the deployment URL and log in with the `username` and `password` you configured.
5. Install the required MacroDroid macro from this repo: [**Download the macro**](https://github.com/Bugatsec/WebController/raw/main/macro/Control_Device_Remotely_From_Website_16_Plus_Features_Upgraded_by_Bugatsec.macro) (`macro/Control_Device_Remotely_From_Website_16_Plus_Features_Upgraded_by_Bugatsec.macro`). See [Installing the macro](#installing-the-macro).

> Environment variable changes only take effect after a new deployment.

## Installing the macro

The macro in this repo is the original **"Control Device Remotely (From Website) 15+ Features"** macro, **upgraded by Bugatsec**. It replaces the old store version and adds audio, the soundboard, the URL Opener, Authenticate User and more, so use this one, not the one from the MacroDroid store.

The file contains **no webhook URL and no device information**. MacroDroid builds your webhook URL from your own device ID, which only you have. Never publish that URL (see Security notes).

**[Download the macro](https://github.com/Bugatsec/WebController/raw/main/macro/Control_Device_Remotely_From_Website_16_Plus_Features_Upgraded_by_Bugatsec.macro)** (also at [`macro/Control_Device_Remotely_From_Website_16_Plus_Features_Upgraded_by_Bugatsec.macro`](https://github.com/Bugatsec/WebController/blob/main/macro/Control_Device_Remotely_From_Website_16_Plus_Features_Upgraded_by_Bugatsec.macro) in this repo, and on your deployed site under `/macro/`).

1. Download the `.macro` file to your phone.
2. In MacroDroid open the **Macros** tab, tap the menu (top right) and choose **Import**, then pick the file. Opening the file with MacroDroid also works.
3. Delete any older copy of this macro first so two copies do not answer the same webhook.
4. Open the macro, tap its **Webhook** trigger, and note the device ID. The URL you put in the `key` environment variable on Vercel must use that device ID.
5. Grant the permissions MacroDroid asks for (All Files Access for audio downloads, draw over other apps for blocking touches, accessibility for touch actions).

## Audio and Soundboard

These features need the macro installed (see above) and MacroDroid's **All Files Access** permission granted.

- **Play Audio From URL** — paste a link, the phone downloads it and plays it.
- **Soundboard** (`/soundboard.html`) — tap a sound, the phone downloads it once and plays it (cached for next time, so a repeat play is instant).
- **Stop** — stops whatever's currently playing.
- **Authenticate User** — shows a fingerprint/PIN prompt on the phone with a title and message you choose, and blocks all touches until it's passed. **Unblock Touches** is the manual override if you ever need to clear it yourself.
- **URL Opener** — opens any link (for example a YouTube video) in Chrome and starts it playing.

The soundboard's "Preview" button only plays in your browser — nothing is sent to the phone. A sound is only ever cached on the phone after it downloads successfully, so a failed download never gets stuck half-played.

## Find My Phone

Merged in from a separate "Find phone by location/sound" macro, so it now lives in this same file alongside everything else.

- **Ring Phone** — rings, vibrates, and flashes the torch at full volume for about a minute, or until you unlock the phone, whichever comes first.
- **Get Location** — type an email address into the controller and press this; the phone looks up its current location and emails it to that address.
- **Get Selfie** — same idea, but takes a front-camera photo and emails that instead.

Those three website buttons sit alongside the macro's own long-standing behavior, which still works exactly as before and needs no website at all:

- Texting the phone **"Where is my phone?"** rings it, the same as the Ring Phone button.
- Texting **"Location?"** gets a location back by text message, to whoever sent it.
- Texting **"Selfie"** gets a selfie emailed automatically.
- Unlocking the phone always stops the ringing, however it was started.

> **Before relying on the SMS/notification Selfie or Location features:** this macro used to have one specific email address hard-coded into a few of those actions. That's been cleared out of this repo's copy — each affected action is now blank and clearly marked inside MacroDroid to configure your own address first. This doesn't affect the website's Get Location/Get Selfie buttons — those always use whatever address you type into the controller at the time, never a stored one.

### Controller layout

The controller page is a grid of cards (about 5 per row on a computer, 2 per row on a phone). Quick Actions are compact buttons at the top. To add a card, copy one `<div class="card">` block in `app.html`.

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

## Multiple devices

One deployment can control more than one phone. Each device needs the macro installed and its own webhook environment variable:

| Name | Value |
| --- | --- |
| `key` | Device 1's webhook URL (always required — also the session secret, see Security notes) |
| `key2` | Device 2's webhook URL |
| `key3` | Device 3's webhook URL |

Keep numbering with no gaps — the app reads `key`, then `key2`, then `key3`, and stops at the first one that's missing, so `key` + `key3` with no `key2` only gives you one device. Redeploy after adding a variable (env var changes only take effect on a new deployment, same as `key`).

With two or more configured, a row of device buttons appears above the dashboard. Tap a name to switch which phone your buttons control; tap the ✎ next to a name to rename it (for example "My Phone" / "Work Phone"). Names are saved in that browser only (localStorage), so you can call them something different on your phone vs. your laptop if you want — the webhook URLs themselves are never stored in the browser, only fetched fresh from the server each time you load the page. With only `key` set, the switcher stays hidden and everything behaves exactly as before.

The soundboard page follows whichever device is currently selected on the main controller page; it doesn't have its own switcher.

## /t/ - static, no-login version

`t/` is a second, completely separate controller for people who don't want to set up Vercel, environment variables, or a login at all. It has:

- No login page, no server, no API routes, no environment variables.
- A webhook URL entered through a browser pop-up instead of a `key` env var (the same way the original pre-fork project worked).
- Its own multi-device support: add as many devices as you want, each with its own webhook URL and name, all through pop-ups.

Everything it stores — webhook URLs and device names — lives only in `localStorage` in whichever browser you used to add it. Nothing is sent to or kept on any server; there's no server at all. It has the same dashboard of controls as the main controller, including its own copy of the Soundboard (with its own copy of the sound files, so it stays fully self-contained), minus Logout (there's nothing to log out of).

**Deploy `/t/` on its own, on a different host than your main deployment.** The included `.github/workflows/pages-t.yml` publishes *only* the `t/` folder to GitHub Pages — nothing else in this repo (not `app.html`, not `api/`, not this README) is ever part of that deployment. To turn it on: **Settings → Pages → Source → GitHub Actions** in your fork, then push to `main`. That gives you a `github.io` link that is intentionally on a different domain than wherever you deploy the main app (Vercel, a custom domain, etc.) — so someone who stumbles onto the public `/t/` link, which needs no login and anyone can open, has no way to find or reach your private deployment from it.

`/t/` doesn't replace the main controller — it has no auth of its own, so anyone with the link can open it; the webhook URL itself is still the only thing actually protecting your phone (see Security notes below). Use it for a quick one-off, or for a device you don't mind sharing more casually; use the main login-protected deployment for anything you want kept private.

## Security notes

- Your MacroDroid webhook URL (`https://trigger.macrodroid.com/<device-id>/enablewebhook`) is effectively the key to your phone: anyone who has it can run every command in the macro. Keep it only in the Vercel environment variable `key`. Never put it in the code, README, screenshots or issues.
- Optional: in the macro's Webhook trigger you can add an IP whitelist, so only your Vercel deployment or your own network can call it.
- The `.vercel/` folder and any `.env` files are local only and must never be committed or shared. The `.gitignore` already excludes them.
- The webhook URL is never shipped in static JavaScript. It is returned by `/api/config` only after a valid login.
- Sessions are HMAC-signed, `HttpOnly`, `Secure`, `SameSite=Strict` cookies valid for 12 hours.
- The `key` value is also used as the HMAC secret. Changing `key` invalidates all existing sessions.
- Use a long, random password. Anyone with the username and password can control the device.

## What's not included (yet)

- No confirmation that a command actually reached or ran on the phone — the website just sends it and shows "Sent ✓". If the phone is off, offline, or doesn't have the macro installed, nothing comes back to tell you that.
- No history or log of past commands.
- No remote lock or wipe.
- No access to call logs, text messages, contacts, or other app data.
- Location and selfies are one-shot, on demand only — there's no continuous or background tracking.
- Login is a single shared username/password; there's no two-factor option and no per-user accounts.

## Local development

```bash
npx vercel dev
```

Set `username`, `password`, and `key` in your local environment (for example with `vercel env pull .env.local` after linking the project). Do not commit real secrets.

## Credits

- Original project: [DhruvChauhan1306/WebController](https://github.com/DhruvChauhan1306/WebController)
- Original author: Dhruv Chauhan
- Upgraded & maintained by Ranveer Kohli ([Bugatsec](https://github.com/Bugatsec))
