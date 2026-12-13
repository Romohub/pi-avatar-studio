# Pi Avatar Studio

A single-page Pi Network app: pick a style, shuffle a seed, download a unique
1024×1024 avatar PNG. Generation is **100% client-side procedural canvas art** —
no paid AI API, no uploads, works offline. Three styles are free forever;
three premium styles are cosmetic unlocks paid in Pi.

- **Styles (free):** Origami Crane 🕊️ · Pixel Hero 👾 · Paper Fox 🦊
- **Styles (premium, cosmetic):** Ink Samurai ⚔️ · Cosmic Cat 🐱 · Neon Robot 🤖
  — 0.5 Pi each or 1 Pi unlock-all (configurable in `pi-config.js`)
- Seed + style + palette deterministically reproduce the same avatar
- 6 colour palettes, optional name/initials, PNG download, Web Share / clipboard
- On-device gallery (localStorage thumbnails, max 12) and unlock records
- Guest mode outside Pi Browser: free styles fully work; premium shows
  “Open in Pi Browser”

Context: Pi Next Hackathon, Production (Mainnet), deadline
**6 Jan 2027 07:59 UTC**. Developer: Romo7.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole app UI + canvas generation (inline CSS/JS) |
| `pi-config.js` | SDK version, `sandbox` flag, backend URL, prices — edit before deploy |
| `pi.js` | Pi SDK wrapper: init, authenticate, createPayment + server callbacks |
| `privacy.html` | Privacy policy (English) — link it in the Pi listing |
| `README.md` | This file |

No build step, no dependencies. Any static HTTPS host works for the frontend.

## Run locally

```bash
cd pi-avatar-studio
python3 -m http.server 8000
# open http://localhost:8000 — guest mode; free styles work
```

Pi sign-in/payments only work inside **Pi Browser** (or Pi Sandbox) with the
app registered in the Pi Developer Portal.

## Deployment checklist (Pi Mainnet)

1. **Deploy the frontend to a public HTTPS URL** (e.g. GitHub Pages, Netlify,
   Vercel, Cloudflare Pages). Pi requires HTTPS; the URL must be publicly
   reachable.
2. **Register the app** in Pi Browser → Develop (Pi Developer Portal):
   create the app, choose **Production (Mainnet)** for the hackathon entry.
3. **Set the frontend URL** in the Developer Portal to your deployed HTTPS URL
   (the page that loads `index.html`).
4. **Verify domain ownership:** the portal gives you a validation key. Put it
   in a file named **`validation-key.txt`** at the root of your deployed site
   (so `https://your-domain/validation-key.txt` returns exactly the key),
   then click verify in the portal.
   > Do not commit a real validation key you don't intend to publish — it is
   > meant to be publicly readable at that URL, that's how verification works.
5. **Check `pi-config.js`:** `sandbox: false` for Mainnet (`true` only while
   testing in Pi Sandbox), prices as intended, `backendBaseUrl` pointing at
   your backend (or `""` if same-origin).
6. **Deploy the backend** (below) and confirm both payment endpoints respond.
7. **Test in Pi Browser:** open your app URL inside Pi Browser → sign in →
   generate/download a free avatar → buy a premium style with a small real
   payment → confirm the style unlocks and survives a reload. Also test a
   cancelled payment and reopening the app (incomplete-payment handling).
8. **Complete the listing** (draft below), add logo/preview assets, privacy
   policy URL (`https://your-domain/privacy.html`), then submit.

## Backend (required for real payments — honest note)

The frontend alone **cannot** complete a Pi payment. Pi's flow requires a
server holding your app's **Server API Key** (from the Developer Portal) to
approve and complete each payment, and Pi payments settle to your **app
wallet**. `pi.js` already calls these endpoints; they are TODO placeholders
until you deploy a backend:

- `POST /api/payments/approve` — body `{ paymentId }`
- `POST /api/payments/complete` — body `{ paymentId, txid }`

Rules: the Server API Key lives **only** on the server (environment variable),
never in frontend code or git. Verify the payment amount/metadata server-side
before completing, and record entitlements against the Pi user ID if you want
unlocks to survive device changes (this starter stores unlocks in
localStorage only — fine for a hackathon demo, not a billing system).

### Minimal server example (Express, Node 18+)

```js
// server.js — deploy separately; set PI_SERVER_API_KEY in the environment.
import express from "express";

const app = express();
app.use(express.json());
app.use(express.static(".")); // optional: serve the frontend same-origin

const PI_API = "https://api.minepi.com/v2";
const headers = {
  Authorization: `Key ${process.env.PI_SERVER_API_KEY}`,
  "Content-Type": "application/json",
};

async function piPost(path, body) {
  const res = await fetch(`${PI_API}${path}`, {
    method: "POST",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Pi API ${path} -> ${res.status}: ${await res.text()}`);
  return res.json();
}

app.post("/api/payments/approve", async (req, res) => {
  try {
    const payment = await piPost(`/payments/${req.body.paymentId}/approve`);
    res.json({ ok: true, payment });
  } catch (e) {
    console.error(e);
    res.status(502).json({ ok: false, error: "approval failed" });
  }
});

app.post("/api/payments/complete", async (req, res) => {
  try {
    // TODO: fetch the payment, verify amount + metadata.product,
    // and record the entitlement for payment.user_uid before completing.
    const payment = await piPost(`/payments/${req.body.paymentId}/complete`, {
      txid: req.body.txid,
    });
    res.json({ ok: true, payment });
  } catch (e) {
    console.error(e);
    res.status(502).json({ ok: false, error: "completion failed" });
  }
});

app.listen(process.env.PORT || 3000);
```

Also handle incomplete payments: `onIncompletePaymentFound` in `pi.js` already
forwards them to `/api/payments/complete`; the server should complete (or
cancel, per Pi docs) any payment left in that state.

## Pi integration summary

- SDK: `https://sdk.minepi.com/pi-sdk.js`
- `Pi.init({ version: "2.0", sandbox })` — `sandbox` from `pi-config.js`
- `Pi.authenticate(['username', 'payments'], onIncompletePaymentFound)`
- `Pi.createPayment({ amount, memo, metadata }, { onReadyForServerApproval,
  onReadyForServerCompletion, onCancel, onError })`
- Metadata: `{ product: "style:cosmic-cat" }` or `{ product: "unlock-all" }`
- No `window.Pi` (regular browser) → guest mode, nothing breaks.

## Listing draft

- **Name:** Pi Avatar Studio
- **Subtitle:** Create a unique avatar in seconds — free, on your device
- **Category:** Entertainment / Art & Design (pick the closest in the portal)
- **Language:** English
- **Description:**

  > Pi Avatar Studio turns a seed word into a one-of-a-kind 1024×1024 avatar,
  > generated instantly on your device — no uploads, no waiting, works offline.
  >
  > Pick from hand-crafted procedural styles: Origami Crane, Pixel Hero and
  > Paper Fox are free forever. Shuffle the seed until it feels like you,
  > choose a colour palette, add your name or initials, then download a crisp
  > PNG or share it anywhere.
  >
  > Want more? Ink Samurai, Cosmic Cat and Neon Robot are premium cosmetic
  > styles you can unlock with a small Pi payment. Same seed + style + palette
  > always recreates the same avatar, so your identity stays yours.
  >
  > Your images never leave your device unless you share them. Free styles
  > need no sign-in.

- **Privacy policy URL:** `https://<your-domain>/privacy.html`

## Logo / preview assets to produce

- [ ] App logo: 1024×1024 PNG (π mark on violet gradient — matches in-app logo)
- [ ] Preview screenshots (portrait, phone size): home with Origami Crane,
      Pixel Hero shuffle, premium unlock dialog in Pi Browser, gallery view
- [ ] One sample avatar per style (6 × 1024×1024 PNG, export from the app)
- [ ] Optional banner/cover image if the portal asks for one (check size there)
- [ ] Demo video < 3 min (script below)

## Demo video script (< 3 min)

| Time | Shot | Narration / on-screen text |
|---|---|---|
| 0:00–0:15 | Pi Browser opens Pi Avatar Studio | “This is Pi Avatar Studio — a unique avatar in seconds, generated on your device.” |
| 0:15–0:45 | Tap Origami Crane, hit Shuffle a few times, switch palettes | “Three styles are free. Every shuffle is a new seed — same seed, same avatar, every time.” |
| 0:45–1:10 | Type a name, download PNG, show it as a profile picture | “Add your name, download a 1024×1024 PNG, use it anywhere. Nothing is uploaded.” |
| 1:10–1:35 | Save two avatars, open gallery, restore one | “Save favourites to your on-device gallery.” |
| 1:35–2:20 | Tap Cosmic Cat → unlock dialog → pay 0.5 Pi in Pi Browser → style unlocks | “Premium styles are cosmetic and unlock with Pi — here’s a real Mainnet payment.” |
| 2:20–2:45 | Shuffle Cosmic Cat, download, share sheet | “Generate, download, share.” |
| 2:45–3:00 | Logo + app name | “Pi Avatar Studio. Free to create — premium if you want more.” |

## Verification done for this build

- `node --check` on `pi.js` and `pi-config.js`, and on the inline script
  extracted from `index.html`
- Served locally and fetched with `curl` (HTTP 200 for all pages)
- Seed/RNG determinism tested in Node (same seed → same sequence; different
  seeds diverge; all 6 styles + 6 palettes present, 3 free / 3 premium)

Not yet done (needs Romo7): HTTPS deployment, Developer Portal registration,
`validation-key.txt`, backend deployment with Server API Key + app wallet,
real Pi Browser payment test, logo/screenshots, listing submission.
