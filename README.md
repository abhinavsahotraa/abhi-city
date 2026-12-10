# ABHI CITY — Online Multiplayer Property Trading Board Game

> **BUILD YOUR EMPIRE. RULE THE CITY.**

ABHI CITY is a real-time multiplayer property-trading board game built with **React + Vite + TypeScript + Tailwind CSS + Framer Motion**, **Node.js + Express + Socket.IO**, and **MySQL**.

---

## Features

- **4 Playable International Maps:**
  - **Mr. Worldwide** (44-tile world tour across Brazil, Israel, India, Italy, USA, UK, Japan, France, and China)
  - **Death Valley** (40-tile transatlantic showdown across Canada, USA, UK, and Germany)
  - **Neon Skylines** (40-tile Asia-Pacific & Gulf financial hubs)
  - **Riviera Gold** (40-tile Mediterranean & Alpine ports)
- **12 Original Cartoon Characters:** Extracted directly from `raw/` artwork (`char_01`–`char_12`) with selective canvas-based layer color customization (hat/bandana, hair, accessory, and board token ring colors).
- **Authoritative Real-Time Multiplayer (Socket.IO):** Server-side dice rolling, movement, rent calculation, houses/hotels with even-building rules, mortgages, atomic player-to-player trading, debt resolution, bankruptcy, turn timers, and full reconnection sync.
- **Game Modes:** Public Lobby, Private Room (code & invite link), Friends Mode, Bot Practice (Casual / Balanced / Shark AI), and Team Mode.
- **Persistent Accounts & Social:** Registration & login (`bcryptjs` + JWT), player statistics, match history, friends list & requests, room chat (`All` / `Team`), mute/block/report controls, and synthesized Web Audio sound effects & music.
- **Responsive PC & Mobile UI:** Full square board layout on desktop with sidebars, and touch-friendly mobile layout with horizontal player strip, sticky action bar, and slide-up chat/asset drawers.

---

## Project Structure

```text
abhi-city/
├── client/                  # React + Vite + TypeScript + Tailwind CSS frontend
├── server/                  # Express + Socket.IO + TypeScript authoritative backend
├── database/
│   ├── migrations/          # MySQL relational schema (23 tables)
│   └── seeds/               # Initial character & map seed SQL
├── raw/                     # Original character assets + extracted PNGs
├── .env.example             # Environment variables template
└── package.json             # Monorepo workspace scripts
```

---

## Local Setup & MySQL Configuration

### 1. Prerequisites
- **Node.js** v20+ (tested on Node v24)
- **MySQL 8.0+**

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment
Copy `.env.example` to `.env` and update your MySQL credentials & JWT secret:
```bash
cp .env.example .env
```

### 4. Initialize MySQL Database
Start your MySQL server, then run migrations and seed data:
```bash
npm run db:migrate
npm run db:seed
```
*(Note: If MySQL is temporarily unreachable in local development, the server automatically logs a notice and uses a local `node:sqlite` fallback at `server/data/abhi_city_local.sqlite` so you can still test gameplay immediately. Once MySQL is running, it connects directly to MySQL.)*

### 5. Run Locally (Server + Client)
```bash
npm run dev
```
- Client UI: `http://localhost:5173`
- Backend API & Socket.IO: `http://localhost:4000`

---

## Testing & Verification

Run the game engine unit tests and Socket.IO multiplayer integration tests:
```bash
npm test
```

Build both server and client for production:
```bash
npm run build
```

---

## Map Property Price Configuration

All map property names, color groups, and fixed prices are defined explicitly in `server/src/game/maps/`:
- `mrWorldwide.ts`
- `deathValley.ts`
- `neonMetropolis.ts`
- `rivieraGold.ts`

Edit those configuration files and re-run `npm run db:seed` if you wish to customize any reference board prices.

---

## Production Deployment Notes

1. Provision a MySQL 8 database and run `npm run db:migrate && npm run db:seed`.
2. Set `NODE_ENV=production`, a strong `JWT_SECRET`, `CLIENT_URL`, and `DB_*` variables on your Node host.
3. Run `npm run build` and start the backend with `npm run start --workspace=server`.
4. Serve `client/dist` via Nginx, Vercel, Netlify, or CDN with `VITE_API_URL` and `VITE_SOCKET_URL` pointing to your backend origin.
