# AoS Dice Tracker

Warhammer: Age of Sigmar dice roll tracker. Runs entirely in the browser — no server, no cloud, no internet required after first load.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in Chrome on desktop or mobile.

## Deploy to GitHub Pages

```bash
npm run build
# Push the dist/ folder to your gh-pages branch
```

The app uses hash-based routing (`#/`) so it works on any static host without server config.

## Install as PWA (Phone)

1. Open the deployed URL in Chrome (Android) or Safari (iOS)
2. Android: tap the "Install app" banner or Menu → Add to Home Screen
3. iOS: tap Share → Add to Home Screen

Once installed: full-screen, offline-capable, no browser chrome.

## Features

- **Auto dice detection** via OpenCV.js (Hough Circle) — detects when dice settle and reads pip values
- **Color-based player assignment** — register each player's dice color once; rolls auto-assign
- **Manual mode** — tap Capture for precise control
- **Pause / Resume** — saves battery; screen stays on during active match (WakeLock API)
- **Round tracking** — optional; toggle totals vs per-round in summary
- **Full statistics** — distribution, chi-square fairness, momentum chart, streaks, pip efficiency
- **Match history** — all matches stored in localStorage, browsable and expandable
- **Dice set tracking** — name your dice; track lifetime stats across all matches
- **Share** — share URL or QR code containing full match data (self-contained, no server)
- **Audio feedback** — Web Audio API; chime on detection, hot/cold roll sounds based on running average

## Tips for Best Detection

- Place dice on a **flat, light-coloured surface** (white paper is ideal)
- Hold phone **directly overhead** on a tripod
- Ensure **even lighting** — avoid harsh shadows
- If detection struggles, lower the **Pip Contrast** slider in Settings

## Tech Stack

Vue 3 · Vite · OpenCV.js · Chart.js · vite-plugin-pwa · qrcode
