# TradeHorizon — Paper Trading Simulator

A full-stack demo trading platform: **real, live market prices** (via Finnhub) with **100% simulated money**.
No real trades, no real broker connection, no real funds at risk.

```
tradehorizon/
├── server.js         Express API + WebSocket relay + SQLite database
├── routes/, middleware/, db.js, marketSocket.js
├── package.json      Root scripts: build (builds the frontend) / start (runs the server)
├── .env.example       ← the ONLY env file you need
└── frontend/          React (Vite) app — gets built into frontend/dist
```

This used to be two separate deployable pieces (backend API + frontend static site).
It's now **one service**: the Express server runs the API *and* serves the built React app,
so there's only one thing to deploy, one URL, and one set of environment variables.

---

## 1. Get a free market data API key

This project uses **Finnhub** (free tier, no credit card required):

1. Go to https://finnhub.io/register and create a free account
2. Copy your API key from the dashboard
3. Free tier limits: ~60 API calls/minute, real-time WebSocket trades included. Historical
   intraday candles for US stocks are restricted on the free tier — see "Swapping data
   providers" below if you need free historical candles too.

---

## 2. Run it locally

```bash
npm install
cp .env.example .env
```

Open `.env` and fill in:
- `FINNHUB_API_KEY` — the key from step 1
- `JWT_SECRET` — any long random string (e.g. run `openssl rand -hex 32`)

Build the frontend once, then start the single server:

```bash
npm run build
npm start
```

Open `http://localhost:4000` — that's it, one URL for everything. It creates a local
`tradehorizon.db` SQLite file automatically — no separate database server needed.

Health check: `http://localhost:4000/api/health` should return `{"ok":true,...}`.

*(If you're actively editing the frontend and want hot-reload, you can still run
`npm run dev` inside `/frontend` on port 5173 alongside `npm run dev` at the root on port
4000 — that's optional and only for local development convenience.)*

---

## 3. Deploying — one repo, one platform (Render)

### Step 1 — Put the folder on GitHub (no coding required)
1. Go to https://github.com and log in (create a free account if you don't have one)
2. Click the **+** in the top right → **New repository**
3. Name it (e.g. `tradehorizon`), leave it Public or Private, click **Create repository**
4. On the new repo's page, click **uploading an existing file** (or drag-and-drop link)
5. Drag the entire `tradehorizon` project folder — the one containing `server.js`,
   `package.json`, and `frontend/` — into the upload box
6. Scroll down, click **Commit changes**

Don't upload your `.env` file or `node_modules` folder — the `.gitignore` already
in this project keeps those out if you use GitHub Desktop or `git push`; if you're using the
drag-and-drop web uploader, just don't drag those two in.

### Step 2 — Connect the repo to Render.com
1. Go to https://render.com and sign up / log in (you can sign in with your GitHub account)
2. Click **New +** → **Web Service**
3. Click **Connect account** to link GitHub if you haven't already, then pick your
   `tradehorizon` repo
4. Fill in the settings:
   - **Name**: anything, e.g. `tradehorizon`
   - **Root Directory**: leave blank (this is the key part of the merge — there's only one
     app now, at the repo root)
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
5. Under **Environment Variables**, add each line from your `.env.example` with your real
   values:
   - `FINNHUB_API_KEY`
   - `JWT_SECRET`
   - `STARTING_BALANCE`
   - `WATCHLIST`
   - (you can skip `PORT` and `FRONTEND_URL` — Render sets the port itself, and since
     frontend + backend are now the same service, CORS/`FRONTEND_URL` isn't really needed
     anymore)
6. Click **Create Web Service**

Render will install dependencies, build the React app, and start the server. After a few
minutes you'll get one URL, e.g. `https://tradehorizon.onrender.com` — open it and the whole
app (login, charts, trading) works from that single address.

*Note: Render's free tier spins down when idle and takes ~30s to wake up on the next
request — fine for a demo/project, worth mentioning if you show it live to someone.*

That's the whole deployment: one repo, one Render service, no terminal commands required.

---

## 4. Swapping data providers

If you outgrow Finnhub's free tier or want free historical candle data, the same pattern works
with **Twelve Data** (https://twelvedata.com) — generous free tier for time-series/candle data:

- Replace the `fetch` calls in `routes/market.js` and `routes/trade.js` with Twelve Data's
  REST endpoints (`/quote`, `/time_series`)
- Twelve Data doesn't offer a free WebSocket tier, so for live ticks on a fully free stack
  you'd poll `/quote` every few seconds instead of using `marketSocket.js`'s WebSocket relay —
  the REST plumbing in `market.js` already gives you that fallback path

---

## 5. Important legal/compliance notes (read before showing this to anyone)

- This app **must** stay clearly labeled as a simulator — the UI already includes a
  "SIMULATED TRADING — NOT REAL MONEY" badge and footer disclaimer. Don't remove these.
- It is not a registered broker-dealer, doesn't route real orders, and doesn't hold real funds.
- Finnhub's free tier terms restrict redistribution/resale of raw data — using it to display
  prices in your own simulator for personal/educational/portfolio purposes is the intended use
  case, but don't repackage the raw feed as a paid data product without checking their terms.

---

## What's simulated vs. real

| Piece | Real or simulated |
|---|---|
| Stock prices | **Real** — live from Finnhub |
| Account balances | Simulated (starts at $10,000, configurable) |
| Buy/sell fills | Simulated — fills instantly at the real live price, no real order routing |
| Login/accounts | Real signup/login, real password hashing, stored in your own database |
| Money | 100% simulated — nothing real ever moves |
