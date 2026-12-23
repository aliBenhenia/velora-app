# Velora

A dating app where you only talk to people who liked you back.

Live: https://velora-match.vercel.app

## What you can do

- Make a profile with photos, a short bio and your interests
- Browse people near you, filtered by age, distance, interests and city
- Like someone. If they like you back, it's a match
- Chat in real time, with read receipts and "typing…"
- Send emojis and voice messages (up to 2 minutes)
- Call your match: one-to-one voice calls in the browser
- Block or report anyone. Enough reports remove an account automatically

Test accounts are marked "(Test account)" in their bio and answer chats with an automatic reply, so you can try everything alone.

## How it works

- **Frontend:** Next.js, Tailwind, Framer Motion
- **Backend:** Express (TypeScript), PostgreSQL
- **Real time:** WebSockets. Two people can be connected to different server instances, so events are passed between instances with Postgres `LISTEN/NOTIFY`
- **Voice messages:** recorded in the browser (MediaRecorder), stored in Postgres, served with byte ranges so Safari can play them
- **Voice calls:** WebRTC, browser to browser. The server only passes the call setup between two matched users; the audio never goes through it
- **Hosting:** Vercel (frontend and backend), Neon Postgres

## Run it locally

```bash
cp .env.example .env      # fill in the Postgres and JWT values
docker compose up --build
```

Or without Docker: start Postgres, then `pnpm install`, `pnpm --dir backend dev` and `pnpm --dir frontend dev`.

Tests (they run against two backend instances to check real-time delivery between them):

```bash
API_A=http://localhost:5000 API_B=http://localhost:5001 pnpm --dir backend test
```

## Credits

Velora started at 1337 Coding School as the Matcha project. The original team repository is [noureddine-ake/Matcha](https://github.com/noureddine-ake/Matcha). This repository continues it with new features, hosting and design.
