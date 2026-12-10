# ABHI CITY — Free Guest Multiplayer Property Trading Game

> **BUILD YOUR EMPIRE. RULE THE CITY.**

ABHI CITY is a real-time multiplayer property-trading board game built with **React + Vite + TypeScript + Tailwind CSS + Framer Motion**, **Node.js + Express + Socket.IO**, and **server-authoritative in-memory state** for instant **Guest-Only** play without MySQL or paid services.

---

## Features

- **Instant Guest Entry (Zero Sign-Up):** Enter with a custom nickname, pick from 12 original cartoon characters (`raw/characters/`), customize hat/hair/accessory/token-ring colors, and receive a server-validated guest session token stored in the browser for seamless refresh reconnection.
- **4 Playable Global Maps:**
  - **Mr. Worldwide** (44 tiles across 9 countries)
  - **Death Valley** (40 tiles across Canada, USA, UK, and Germany)
  - **Neon Skylines** (40 tiles across Asia-Pacific & Gulf hubs)
  - **Riviera Gold** (40 tiles across Mediterranean & Alpine capitals)
- **Full Multiplayer & Bot Gameplay:** Public & private rooms, room codes & invite links, 2–8 players, Team Mode, Bot Practice, server-authoritative dice/movement/rent/houses/hotels/mortgages/trades/bankruptcy, turn timers, global & team chat, and Web Audio SFX & background music.
- **Responsive PC & Mobile UI:** Full square board layout on desktop and touch-friendly controls with slide-up drawers on mobile.
- **In-Memory Free Hosting Ready:** Zero database required to start or play. Legacy MySQL files remain preserved separately in `database/` and `server/src/database/` for future optional use.

---

## Run Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Start Backend + Frontend
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend & Socket.IO: `http://localhost:4000`
- Health Check: `http://localhost:4000/api/health`

### 3. Build & Test
```bash
npm run build
npm test
```

---

## Deploy for Free on Render

Deploy as two separate free Render services from this repository (or via `render.yaml` Blueprint):

### 1. Backend — Render Free Web Service
- **Root Directory:** `.` (repo root, so npm workspaces resolve cleanly)
- **Build Command:** `npm install && npm run build --workspace=server`
- **Start Command:** `npm run start --workspace=server`
- **Health Check Path:** `/api/health`
- **Environment Variables:**
  - `NODE_ENV` = `production`
  - `CLIENT_URL` = `https://<your-frontend-service>.onrender.com` *(comma-separated if multiple origins)*

### 2. Frontend — Render Free Static Site
- **Root Directory:** `.`
- **Build Command:** `npm install && npm run build --workspace=client`
- **Publish Directory:** `client/dist`
- **Environment Variables:**
  - `VITE_SOCKET_URL` = `https://<your-backend-service>.onrender.com`
- **Redirects / Rewrites Rule (for React Router deep links & `/join/:code`):**
  - Source: `/*`
  - Destination: `/index.html`
  - Action: `Rewrite`

> **Note on Render Free Hosting & In-Memory Storage:** Render Free Web Services sleep after inactivity and reset memory on restart. If the server restarts, active in-memory rooms and games are cleared and players are automatically notified in the UI with a fresh guest session.
