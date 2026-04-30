# AoS Dice Tracker — Session Handoff

## What this is
A **Warhammer: Age of Sigmar dice roll tracker** — a fully local, offline-capable PWA built with Vue 3 + Vite. No server. Deployable to GitHub Pages. Installable on phone as a standalone app.

Detection is **AI-only** (Gemini or Claude vision API). OpenCV has been removed. The AI identifies dice values and player ownership from a camera photo.

---

## Tech Stack
- **Vue 3** (Composition API only, no Options API)
- **Vite** + **vite-plugin-pwa** (service worker, offline, installable)
- **Chart.js** (distribution, momentum, trend charts)
- **Anthropic / Google Gemini** vision APIs — direct browser calls, user-supplied key
- **qrcode** npm package (client-side QR)
- Hash-based Vue Router (`createWebHashHistory`) — GitHub Pages compatible

---

## Project Structure
```
tracker/
  public/icons/         PWA icons
  src/
    App.vue             Global CSS tokens + utility classes (no OpenCV loader)
    main.js
    router.js           Hash router: /, /match, /summary, /history, /dice-set/:name
    views/
      SetupView.vue     Player setup + AI calibration wizard (tray→P1→P2 photos)
      MatchView.vue     AI detection, roll log, auto/manual modes, result editing
      SummaryView.vue   Post-match stats, charts, share modal, QR code
      HistoryView.vue   Past matches + lifetime stats
      DiceSetView.vue   Named dice set analysis across sessions
    components/
      CameraFeed.vue    Video element + overlay canvas (boundingBox-safe)
      RollLog.vue       Timestamped roll list per player per round
      StatTable.vue     Stats display table
      PlayerHeader.vue  Player name/score header, mode toggle (auto/manual), round control
      FairnessIndicator.vue  Chi-square verdict + per-face deviation
      DistributionChart.vue  Bar chart: actual vs expected per face
      MomentumChart.vue      Line chart: running avg pip over time
      ShareModal.vue    Base64 share URL + QR code
      SymbolFaceConfig.vue   Checkbox + face selector for symbol dice
    composables/
      useMatchStore.js      State + localStorage persistence
      useAiDetection.js     AI detection (Gemini + Claude), calibration, cost tracking
      useCameraPermission.js Camera permission + browser-specific unlock instructions
      useMotionDetection.js  Frame differencing auto-capture (~10fps, 80×60 canvas)
      useDiceStats.js        Pure stat functions (chi-square, streaks, momentum, etc.)
      useAudio.js            Web Audio API sound effects (no files)
      useWakeLock.js         Screen wake lock during active match
    data/
      aosFactions.js    All AoS factions grouped by grand alliance
```

---

## Global CSS Conventions
- **No scoped styles** — all styles global
- Design tokens in `App.vue`:
  - `--bg`, `--surface`, `--surface-2`, `--gold`, `--gold-dim`, `--crimson`, `--crimson-2`
  - `--text`, `--muted`, `--danger`, `--success`, `--border`
  - `--font-title: 'Cinzel'`, `--font-body: 'Crimson Text'`
- Utility classes: `.btn`, `.btn-primary`, `.btn-ghost`, `.btn-sm`, `.btn-lg`, `.card`, `.card-title`, `.badge`, `.die-chip`, `.page`, `.stack`, `.row`, `.gap-sm`, `.mt`, `.mt-sm`, `.mt-lg`, `.text-center`, `.text-muted`, `.grow`
- `.die-chip.face-1` through `.face-6` — styled pip buttons
- `.spinner` — CSS keyframe spinner

---

## State Model (`useMatchStore.js`)
```js
{
  currentMatch: {
    id: string,
    date: ISO string,
    round: 1,
    confirmed: false,
    trayHue: null,          // retained for legacy history; not used in detection
    p1: {
      name, army, diceSetName,
      diceColor: string,    // plain text, e.g. "black" — used in AI prompt fallback
      hue: null,            // legacy (OpenCV), kept for old history compatibility
      pipHue: null,         // legacy
      symbolFaceValue: null,
      rolls: [{ dice: [int,...], round, timestamp, mode: 'auto'|'manual'|'ai' }]
    },
    p2: { /* same */ }
  },
  history: [...confirmedMatches],
  diceSets: { [name]: { matches: [id,...] } }
}
```
Persisted to localStorage. Watched with `watch(state, save, { deep: true })`.

---

## AI Detection System (`useAiDetection.js`)

### Overview
All detection is via direct browser API calls to Anthropic or Google Gemini. No server, no proxy. User supplies their own API key per provider.

### Two-Phase Design
**Phase 1 — Calibration** (once per session, triggered from SetupView or MatchView):
- User takes 3 photos: playing surface → P1 dice → P2 dice
- All 3 sent together to the AI model
- AI returns a text description: *"P1: matte black dice with white pips. P2: translucent blue dice with gold markings. Surface: dark green felt."*
- Stored in `localStorage` (`aos-dice-ai-calibration`) and included in every detection prompt

**Phase 2 — Detection** (per roll):
- 1 scene photo (640×480 JPEG) + calibration text in system prompt
- AI returns `{"dice":[{"player":"p1","value":3},{"player":"p2","value":5}]}`
- Face objects: `{ value, player: 'p1'|'p2'|'unknown', boundingBox: null, isSymbol: false }`
- Player assignment comes directly from the AI label — no `classifyByColor` needed

### Singleton State (module-level refs)
```js
provider            // 'gemini' | 'claude'
claudeKey           // Anthropic API key
geminiKey           // Google AI Studio API key
model               // selected model ID
calibrationContext  // saved calibration text
detecting           // bool — API call in flight
calibrating         // bool — calibration call in flight
lastError           // string
lastRawResponse     // full raw text from last API call (debug)
sessionTokens       // { input: n, output: n } — running total this session
sessionCost         // float USD — running total this session
sessionRequests     // int — number of API calls this session
geminiModels        // ref<Array> — populated by fetchGeminiModels()
loadingModels       // bool
```

All saved to `localStorage` with prefix `aos-dice-ai-`.

### Cost Tracking
Token counts come from API responses:
- **Claude**: `response.usage.input_tokens` / `response.usage.output_tokens`
- **Gemini**: `response.usageMetadata.promptTokenCount` / `response.usageMetadata.candidatesTokenCount`

Pricing constants (per 1M tokens, update if pricing changes):
```js
const PRICING = {
  'claude-haiku-4-5-20251001': { input: 0.80, output: 4.00 },
  'claude-sonnet-4-6':         { input: 3.00, output: 15.00 },
  'gemini-2.5-flash':          { input: 0.00, output: 0.00 },  // free tier
}
```

### JSON Extraction (`extractJson`)
Model output is not always clean JSON. Pipeline:
1. `JSON.parse(text)` direct
2. Strip markdown fences (` ```json `, ` ``` `) → retry
3. Regex `{[\s\S]*}` to find first object block → retry
4. Return `{ dice: [] }` as safe fallback (shows "No dice detected")

### Gemini Call Config
```js
generationConfig: {
  maxOutputTokens: 512,
  responseMimeType: 'application/json',
  responseSchema: { /* enforces {dice:[{player,value}]} shape */ }
}
```
`responseSchema` is critical — without it, `responseMimeType:'application/json'` alone causes the model to emit `{}`.

### Calibration Image Size
Calibration frames: 400×300 JPEG at quality 0.82 (small enough to be cheap, large enough to show dice clearly).

---

## MatchView Modes

| Mode | Button icon | Behaviour |
|---|---|---|
| `'auto'` | 📷 | OpenCV-style: motion detection auto-triggers on dice settle |
| `'manual'` | ✋ | ManualCapture component: tap to capture |
| `'ai'` | 🤖 | AI camera with manual "Detect" button + optional ⚡ Auto toggle |

Default mode on mount: `'ai'`.

### AI Mode Sub-toggle
`aiAutoMode` ref (default `false`): when enabled, hooks motion detection (`useMotionDetection`) to auto-trigger `onAiCapture` when scene settles. Frame hash prevents re-sending the same static frame.

### Pending Result
```js
pendingResult = {
  p1: [int,...],       // die values for P1
  p2: [int,...],       // die values for P2
  unassigned: [face,...] // faces with player='unknown'
}
```
User can tap individual die chips to edit value (1–6 selector). User can reassign unassigned dice to a player. Confirm → `commitPending()` → `addRoll()`.

---

## Cost Tracking Display
Session stats shown in MatchView settings panel:
- Requests made this session
- Total tokens (input + output)
- Estimated cost in USD
- Reset on new match or manually

---

## Debug Log
Toggleable panel (default: on, persisted in localStorage):
- Shows raw API response text after each detection
- Scrollable, `max-height: 160px`
- Toggle button in settings panel

---

## Audio (`useAudio.js`)
Web Audio API, no sound files. AudioContext resumed on first user gesture.
- Detection chime: on every successful capture
- Hot roll flourish: roll avg ≥ 1.0 above session avg
- Cold roll descending tone: session avg ≥ 1.0 above roll avg
- Toggle in settings, off by default
- **Mobile fix**: `ctx.resume()` called in `getCtx()` to handle suspended state

---

## Statistics (`useDiceStats.js`)
Pure functions on rolls arrays:
- Face distribution, chi-square test, critical hit/fail rates
- Average pip value, pip efficiency, roll consistency
- Longest streaks (lucky ≥4, unlucky ≤3)
- Match momentum (running avg pip), "Wrath of Sigmar" flag
- Hot hand analysis (after a 6, what came next?)

---

## Share / Export
- "Copy summary" → plain text to clipboard
- "Share URL" → base64 match JSON in URL hash
- QR code → client-side via `qrcode` npm package

---

## Scripts
```
npm run dev         HTTP dev server
npm run dev:https   HTTPS dev server (mobile camera testing on LAN)
npm run build       Production build
npm run preview     Preview production build
```

---

## Removed (no longer in codebase)
- **OpenCV.js** — WASM dice detection entirely removed
- `useDiceDetection.js` — OpenCV wrapper
- `useClaudeDetection.js` — superseded by `useAiDetection.js`
- `ManualCapture.vue` — replaced by CameraFeed in manual AI mode
- `ColorRegistration.vue` — OpenCV color tap-to-register
- OpenCV CDN script injection from `App.vue`

---

## Known Issues / Next Steps
- Symbol dice (non-pip faces): not yet wired in AI mode — the `symbolFaceValue` field exists in state but the AI prompt doesn't mention it
- Dice set tracking still works via `diceSetName` field — historical data preserved
- `hue` / `pipHue` / `trayHue` fields kept in state schema for backwards-compatible history rendering — not used in detection

---

## Development Notes
- **No scoped styles** (global project rule)
- **Never commit or push** (working tree only)
- Vue Router uses hash history — `createWebHashHistory()`
- UUID fallback: `crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36)`
- `navigator.mediaDevices` guard in `useCameraPermission.js` for HTTP contexts
