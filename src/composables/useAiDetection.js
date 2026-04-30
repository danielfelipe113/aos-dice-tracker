// AI-powered dice detection with session calibration.
//
// Flow:
//   1. CALIBRATE (once per session): send 3 photos — tray, P1 dice, P2 dice.
//      AI returns a short text description of each player's dice appearance.
//      That text is stored in localStorage and included in every subsequent prompt.
//
//   2. DETECT (per roll): send 1 scene photo + saved calibration text (~100 tokens).
//      Cheaper and more accurate than sending reference images every time.
//
// Cost estimate (Haiku):
//   Calibration: ~$0.002 once per session (3× 320×240 images)
//   Detection:   ~$0.0004 per capture (1× 640×480 + short text context)

import { ref, computed } from 'vue'

const LS = 'aos-dice-ai-'

export const CLAUDE_MODELS = [
  { id: 'claude-haiku-4-5-20251001', label: 'Haiku 4.5 — ~$0.0004/capture' },
  { id: 'claude-sonnet-4-6',         label: 'Sonnet 4.6 — ~$0.002/capture' },
]

// ── Singleton state ───────────────────────────────────────────────────────────
const provider            = ref(localStorage.getItem(LS + 'provider')      ?? 'gemini')
const claudeKey           = ref(localStorage.getItem(LS + 'claude-key')    ?? '')
const geminiKey           = ref(localStorage.getItem(LS + 'gemini-key')    ?? '')
const model               = ref(localStorage.getItem(LS + 'model')         ?? '')
const calibrationContext  = ref(localStorage.getItem(LS + 'calibration')   ?? '')
const detecting           = ref(false)
const calibrating         = ref(false)
const lastError           = ref('')
const lastRawResponse     = ref('')
const geminiModels        = ref([])
const loadingModels       = ref(false)

// ── Session cost tracking ─────────────────────────────────────────────────────
const sessionRequests     = ref(0)
const sessionTokensIn     = ref(0)
const sessionTokensOut    = ref(0)
const sessionCostUSD      = ref(0)
const sessionBadDetections = ref(0)

// Pricing per 1M tokens (input / output). Update if pricing changes.
const MODEL_PRICING = {
  'claude-haiku-4-5-20251001': { in: 0.80,  out: 4.00  },
  'claude-sonnet-4-6':         { in: 3.00,  out: 15.00 },
}
// Gemini flash/pro preview models are free-tier — cost 0
function modelPrice() {
  return MODEL_PRICING[model.value] ?? { in: 0, out: 0 }
}

function trackUsage(inputTokens, outputTokens) {
  sessionRequests.value++
  sessionTokensIn.value  += inputTokens
  sessionTokensOut.value += outputTokens
  const p = modelPrice()
  sessionCostUSD.value += (inputTokens * p.in + outputTokens * p.out) / 1_000_000
}

function resetSessionStats() {
  sessionRequests.value = 0
  sessionTokensIn.value = 0
  sessionTokensOut.value = 0
  sessionCostUSD.value = 0
  sessionBadDetections.value = 0
}

function reportBadDetection() {
  sessionBadDetections.value++
}

const activeKey    = computed(() => provider.value === 'claude' ? claudeKey.value : geminiKey.value)
const isCalibrated = computed(() => calibrationContext.value.length > 0)

// ── Persistence helpers ───────────────────────────────────────────────────────
function saveProvider(p) {
  provider.value = p
  localStorage.setItem(LS + 'provider', p)
  model.value = ''
  localStorage.removeItem(LS + 'model')
}

function saveKey(p, key) {
  const v = key.trim()
  if (p === 'claude') {
    claudeKey.value = v
    v ? localStorage.setItem(LS + 'claude-key', v) : localStorage.removeItem(LS + 'claude-key')
  } else {
    geminiKey.value = v
    v ? localStorage.setItem(LS + 'gemini-key', v) : localStorage.removeItem(LS + 'gemini-key')
  }
}

function saveModel(m) {
  model.value = m
  localStorage.setItem(LS + 'model', m)
}

function clearCalibration() {
  calibrationContext.value = ''
  localStorage.removeItem(LS + 'calibration')
}

// ── Frame capture ─────────────────────────────────────────────────────────────
// Returns base64 JPEG (no data-URL prefix).
function captureJpeg(videoEl, w, h, quality = 0.82) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  c.getContext('2d').drawImage(videoEl, 0, 0, w, h)
  return c.toDataURL('image/jpeg', quality).split(',')[1]
}

// ── JSON extraction ───────────────────────────────────────────────────────────
function extractJson(text) {
  if (!text) return { dice: [] }
  try { return JSON.parse(text) } catch {}
  const stripped = text.replace(/```[a-z]*\n?/gi, '').replace(/```/g, '').trim()
  try { return JSON.parse(stripped) } catch {}
  const match = stripped.match(/\{[\s\S]*\}/)
  if (match) { try { return JSON.parse(match[0]) } catch {} }
  return { dice: [] }
}

// ── Gemini model list ─────────────────────────────────────────────────────────
async function fetchGeminiModels() {
  if (!geminiKey.value) { lastError.value = 'Enter your Google API key first.'; return }
  loadingModels.value = true
  lastError.value = ''
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${geminiKey.value}&pageSize=100`)
    if (!res.ok) throw new Error(`ListModels ${res.status}: ${await res.text()}`)
    const data = await res.json()
    const usable = (data.models ?? [])
      .filter(m => m.supportedGenerationMethods?.includes('generateContent') && /flash|pro/i.test(m.name) && !/embed|vision|aqa/i.test(m.name))
      .map(m => ({ id: m.name.replace('models/', ''), label: m.displayName ?? m.name.replace('models/', '') }))
    geminiModels.value = usable
    if (usable.length && !usable.find(m => m.id === model.value)) saveModel(usable[0].id)
  } catch (err) {
    lastError.value = err.message
  } finally {
    loadingModels.value = false
  }
}

// ── Calibration ───────────────────────────────────────────────────────────────
// Sends 3 small photos to the AI and saves the returned text description.
// trayJpeg, p1Jpeg, p2Jpeg: base64 JPEG strings (no prefix).
async function runCalibration(trayJpeg, p1Jpeg, p2Jpeg, p1Name, p2Name) {
  const systemText = `You are a dice identification expert for a tabletop game tracker.
You will receive three reference photos: the playing surface, Player 1's dice, and Player 2's dice.
Write a brief description (1–2 sentences each) of each player's dice appearance — focus on body color, opacity, pip color and style.
Also note the playing surface color. Be specific enough that the dice can be reliably identified in game photos.`

  const userText = `Describe these for future reference so we can identify each player's dice in game photos.`

  if (provider.value === 'claude') {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': claudeKey.value,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: model.value,
        max_tokens: 300,
        system: systemText,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: trayJpeg } },
            { type: 'text',  text: 'Playing surface:' },
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: p1Jpeg } },
            { type: 'text',  text: `Player 1 "${p1Name}" dice:` },
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: p2Jpeg } },
            { type: 'text',  text: `Player 2 "${p2Name}" dice: ${userText}` },
          ],
        }],
      }),
    })
    if (!res.ok) throw new Error(`Claude ${res.status}: ${await res.text()}`)
    const data = await res.json()
    return data.content?.[0]?.text ?? ''
  } else {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model.value}:generateContent?key=${geminiKey.value}`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemText }] },
        contents: [{
          parts: [
            { inline_data: { mime_type: 'image/jpeg', data: trayJpeg } },
            { text: 'Playing surface:' },
            { inline_data: { mime_type: 'image/jpeg', data: p1Jpeg } },
            { text: `Player 1 "${p1Name}" dice:` },
            { inline_data: { mime_type: 'image/jpeg', data: p2Jpeg } },
            { text: `Player 2 "${p2Name}" dice: ${userText}` },
          ],
        }],
        generationConfig: { maxOutputTokens: 600 },
      }),
    })
    if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`)
    const data = await res.json()
    return data.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
  }
}

// Called from SetupView to capture one calibration frame. Returns base64 JPEG string.
function calibrate(videoEl, step) {
  return captureJpeg(videoEl, 400, 300, 0.82)
}

async function calibrateAll({ trayJpeg, p1Jpeg, p2Jpeg, p1Name, p2Name }) {
  if (!activeKey.value) { lastError.value = 'No API key set.'; return false }
  if (!model.value) {
    lastError.value = provider.value === 'gemini'
      ? 'No Gemini model selected — go back and click "Load models" in Detection Settings.'
      : 'No Claude model selected — go back and pick a model in Detection Settings.'
    return false
  }
  calibrating.value = true
  lastError.value = ''
  try {
    const description = await runCalibration(trayJpeg, p1Jpeg, p2Jpeg, p1Name, p2Name)
    if (!description) throw new Error('Empty response from AI')
    const cleaned = description.replace(/\*\*(.*?)\*\*/g, '$1').replace(/\*(.*?)\*/g, '$1').trim()
    calibrationContext.value = cleaned
    localStorage.setItem(LS + 'calibration', cleaned)
    return true
  } catch (err) {
    lastError.value = err.message
    return false
  } finally {
    calibrating.value = false
  }
}

// ── Detection ─────────────────────────────────────────────────────────────────
function buildDetectPrompts(p1Name, p2Name) {
  // System: format rules only — no context, no player info. Short and unambiguous.
  const system =
    'You are a dice pip counter. Output raw JSON only — no prose, no markdown, no code fences. ' +
    'Format: {"dice":[{"player":"p1","value":3},{"player":"p2","value":5}]} ' +
    'player must be "p1", "p2", or "unknown". value must be an integer 1–6. ' +
    'If no dice are visible return {"dice":[]}.'

  // User turn: calibration reference first, then the task.
  const reference = calibrationContext.value
    ? `Reference from calibration session:\n${calibrationContext.value}`
    : `Player 1 is "${p1Name}", Player 2 is "${p2Name}".`

  const user = `${reference}\n\nCount the pips on every die visible in this image and identify each die's owner. Return raw JSON only.`

  return { system, user }
}

async function detectWithAi(videoEl, { p1Name = 'P1', p2Name = 'P2' } = {}) {
  if (!activeKey.value) {
    lastError.value = `No ${provider.value === 'claude' ? 'Anthropic' : 'Google'} API key — enter it in Detection Settings.`
    return []
  }
  if (!model.value) {
    lastError.value = provider.value === 'gemini'
      ? 'No Gemini model selected — open Detection Settings and click "Load models".'
      : 'No Claude model selected — open Detection Settings and pick a model.'
    return []
  }

  detecting.value = true
  lastError.value = ''
  lastRawResponse.value = ''

  try {
    const base64Jpg = captureJpeg(videoEl, 320, 240, 0.75)
    const { system, user } = buildDetectPrompts(p1Name, p2Name)
    let result

    if (provider.value === 'claude') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': claudeKey.value,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: model.value,
          max_tokens: 256,
          system,
          messages: [{
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64Jpg } },
              { type: 'text', text: user },
            ],
          }],
        }),
      })
      if (!res.ok) throw new Error(`Claude ${res.status}: ${await res.text()}`)
      const data = await res.json()
      const text = data.content?.[0]?.text ?? '{}'
      lastRawResponse.value = text
      trackUsage(data.usage?.input_tokens ?? 0, data.usage?.output_tokens ?? 0)
      result = extractJson(text)
    } else {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model.value}:generateContent?key=${geminiKey.value}`
      const geminiConfig = {
        maxOutputTokens: 2048,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'object',
          properties: {
            dice: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  player: { type: 'string', enum: ['p1', 'p2', 'unknown'] },
                  value:  { type: 'integer', minimum: 1, maximum: 6 },
                },
                required: ['player', 'value'],
              },
            },
          },
          required: ['dice'],
        },
      }
      // Gemini 2.5 models use thinking tokens by default; thinking counts against
      // maxOutputTokens and causes JSON to be cut off. Disable it for this task.
      if (/2\.5/.test(model.value)) geminiConfig.thinkingConfig = { thinkingBudget: 0 }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: system }] },
          contents: [{ parts: [
            { inline_data: { mime_type: 'image/jpeg', data: base64Jpg } },
            { text: user },
          ]}],
          generationConfig: geminiConfig,
        }),
      })
      if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`)
      const data = await res.json()
      // Thinking models split output into thought parts + response parts.
      // Find the first non-thinking part for the actual JSON.
      const parts = data.candidates?.[0]?.content?.parts ?? []
      const text = (parts.find(p => !p.thought) ?? parts[0] ?? {}).text ?? '{}'
      lastRawResponse.value = text
      const meta = data.usageMetadata ?? {}
      trackUsage(meta.promptTokenCount ?? 0, meta.candidatesTokenCount ?? 0)
      result = extractJson(text)
    }

    const faces = []
    for (const d of (result.dice ?? [])) {
      const val = parseInt(d.value, 10)
      if (val < 1 || val > 6) continue
      const player = ['p1', 'p2'].includes(d.player) ? d.player : 'unknown'
      faces.push({ value: val, player, boundingBox: null, isSymbol: false })
    }
    return faces
  } catch (err) {
    lastError.value = err.message
    lastRawResponse.value = err.message
    return []
  } finally {
    detecting.value = false
  }
}

export function useAiDetection() {
  return {
    provider, claudeKey, geminiKey, model, activeKey,
    detecting, calibrating, lastError, lastRawResponse,
    calibrationContext, isCalibrated,
    geminiModels, loadingModels,
    sessionRequests, sessionTokensIn, sessionTokensOut, sessionCostUSD, sessionBadDetections,
    reportBadDetection,
    CLAUDE_MODELS,
    saveProvider, saveKey, saveModel, fetchGeminiModels,
    calibrate, calibrateAll, clearCalibration, resetSessionStats,
    detectWithAi,
  }
}
