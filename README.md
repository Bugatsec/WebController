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
- **Find My Phone**: merged in from the separate "Find phone by location/sound V2" macro. A **Ring Phone** button, plus **Get Location** / **Get Selfie** buttons that email the result to an address you type into the controller. The original SMS/notification triggers ("Where is my phone?", "Location?", "Selfie", etc.) and the device-unlock cancel are untouched and still work side by side with the web buttons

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

These need the macro in `macro/Control_Device_Remotely_From_Website_16_Plus_Features_Upgraded_by_Bugatsec.macro` (import it in MacroDroid and delete any older copy first). Grant MacroDroid **All Files Access** when asked.

| Command | Sent as | What the phone does |
| --- | --- | --- |
| Play Audio From URL | `Tempvar=playurl&audiourl=<url>` | Downloads the link and plays it (file is replaced each time) |
| Soundboard "Phone" button | `Tempvar=playsound&audiourl=<url>&audioname=<file>` | Checks `Download/WebControllerSounds`. If the file is there it plays it, otherwise it downloads it first, then plays it |
| Stop | `Tempvar=stopaudio` | Stops the audio |
| Authenticate User | `Tempvar=authuser&authtitle=<title>&authdesc=<text>` | Wakes the screen, blocks touches, and repeats the fingerprint/PIN prompt until it succeeds, then unblocks |
| Unblock Touches | `Tempvar=authcancel` | Emergency exit: stops the prompt loop and gives touches back |
| URL Opener | `Tempvar=openurl&linkurl=<url>` | Opens the link in Chrome, waits 6 seconds, then presses media Play |

- The soundboard "Preview" button plays the sound in the browser only, nothing is sent to the phone.
- A sound is only saved after a successful download (HTTP 200), so a failed download is never played or cached.
- The phone downloads sounds from this site, so the site must be reachable without login for files under `/sounds/`.

## Find My Phone

Merged in from the separate "Find phone by location/sound V2" macro, so it now ships in the same file and the same webhook.

| Command | Sent as | What the phone does |
| --- | --- | --- |
| Ring Phone | `Tempvar=ringphone` | Max volume, vibrates, speaks "Over here!" and flashes the torch for about a minute, or until the phone is unlocked |
| Get Location | `Tempvar=getlocation&destemail=<email>` | Forces a location update and emails it to `<email>` |
| Get Selfie | `Tempvar=getselfie&destemail=<email>` | Takes a front-camera photo and emails it to `<email>` |

The original macro's own triggers still work exactly as before, independent of the website:

- Texting the phone **"Where is my phone?"** (or its notification equivalent) rings it the same way Ring Phone does.
- Texting **"Location?"** replies with the location by SMS, to the sender.
- Texting **"Selfie"** takes a photo and emails it.
- Unlocking the phone always cancels the ringing/vibrating, whichever way it was started.

In this repo's macro file, those three SMS/notification phrases are the plain, human-readable text above (`"Where is my phone?"`, `"Location?"`, `"Selfie"`) — the original template used code-like strings instead (`PhoneRing@7834`, `PhoneLocation@7834`, `PhoneSelfie@7834`); those have been replaced so nothing cryptic ships in the public macro.

> **Set your own email before using the Selfie/Location SMS or notification triggers.** The upstream "Find phone by location/sound V2" macro had its email-sending actions pointed at one specific address, baked in. In this repo's macro that address has been **cleared to blank** (not just hidden) on the 3 actions that used to hard-code it, and each is marked with a MacroDroid comment reading `CONFIGURE: set your own email address here before using this action`. Open the macro in MacroDroid, find those 3 actions (Location "All applications", Selfie "All applications", and Selfie by SMS), and fill in your own address before relying on them — otherwise they'll simply fail to send. This doesn't affect the two new web-controller commands (`getlocation`/`getselfie`): those always send to whatever `destemail` you type into the controller, never a stored address.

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

## Security notes

- Your MacroDroid webhook URL (`https://trigger.macrodroid.com/<device-id>/enablewebhook`) is effectively the key to your phone: anyone who has it can run every command in the macro. Keep it only in the Vercel environment variable `key`. Never put it in the code, README, screenshots or issues.
- Optional: in the macro's Webhook trigger you can add an IP whitelist, so only your Vercel deployment or your own network can call it.
- The `.vercel/` folder and any `.env` files are local only and must never be committed or shared. The `.gitignore` already excludes them.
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
