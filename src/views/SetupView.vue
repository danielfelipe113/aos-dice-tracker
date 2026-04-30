<template>
  <div class="page setup-page">
    <div class="text-center mt">
      <h1>⚔ AoS Dice Tracker</h1>
      <p class="ornament">— Chronicle of the Dice —</p>
    </div>

    <div class="stack mt-lg">
      <!-- Player 1 -->
      <div class="card">
        <div class="card-title">Player 1</div>
        <div class="stack">
          <div>
            <label>Name</label>
            <input v-model="p1.name" placeholder="Player 1" />
          </div>
          <div>
            <label>Army</label>
            <select v-model="p1.armySelect" @change="onArmySelect('p1')">
              <option value="">— Select faction —</option>
              <optgroup v-for="g in AOS_FACTIONS" :key="g.group" :label="g.group">
                <option v-for="f in g.factions" :key="f" :value="f">{{ f }}</option>
              </optgroup>
              <option value="__other__">Other / Custom</option>
            </select>
            <input v-if="p1.showCustomArmy" v-model="p1.army" placeholder="Custom army name" class="mt-sm" />
          </div>
          <div>
            <label>Dice Set Name</label>
            <input v-model="p1.diceSetName" placeholder="e.g. Red Citadel Dice" />
          </div>
          <SymbolFaceConfig v-model="p1.symbolFaceValue" />
        </div>
      </div>

      <!-- Player 2 -->
      <div class="card">
        <div class="card-title">Player 2</div>
        <div class="stack">
          <div>
            <label>Name</label>
            <input v-model="p2.name" placeholder="Player 2" />
          </div>
          <div>
            <label>Army</label>
            <select v-model="p2.armySelect" @change="onArmySelect('p2')">
              <option value="">— Select faction —</option>
              <optgroup v-for="g in AOS_FACTIONS" :key="g.group" :label="g.group">
                <option v-for="f in g.factions" :key="f" :value="f">{{ f }}</option>
              </optgroup>
              <option value="__other__">Other / Custom</option>
            </select>
            <input v-if="p2.showCustomArmy" v-model="p2.army" placeholder="Custom army name" class="mt-sm" />
          </div>
          <div>
            <label>Dice Set Name</label>
            <input v-model="p2.diceSetName" placeholder="e.g. Black Tournament Set" />
          </div>
          <SymbolFaceConfig v-model="p2.symbolFaceValue" />
        </div>
      </div>

      <!-- Detection Settings -->
      <div class="card">
        <div class="card-title">🤖 Detection Settings</div>

        <div class="row mt-sm" style="gap:8px; align-items:center;">
          <label style="font-size:0.82rem; color:var(--muted); white-space:nowrap;">Provider:</label>
          <select class="ai-model-select" :value="ai.provider.value" @change="ai.saveProvider($event.target.value)">
            <option value="gemini">Gemini (Google)</option>
            <option value="claude">Claude (Anthropic)</option>
          </select>
        </div>
        <p v-if="ai.provider.value === 'claude'" class="provider-cost-warn mt-sm">
          ⚠ Claude charges per detection (~$0.001 each). For a full match use Gemini.
        </p>

        <template v-if="ai.provider.value === 'gemini'">
          <label class="mt-sm" style="font-size:0.82rem; color:var(--muted); display:block;">
            Google AI Studio API key <span style="font-size:0.75rem;">— stored locally only</span>
          </label>
          <div class="row mt-sm" style="gap:8px; align-items:center;">
            <input type="password" class="ai-key-input" placeholder="AIza…"
              :value="ai.geminiKey.value"
              @change="ai.saveKey('gemini', $event.target.value)" />
            <span v-if="ai.geminiKey.value" style="color:var(--success); font-size:0.8rem;">✓</span>
          </div>
          <div class="row mt-sm" style="gap:8px; align-items:center; flex-wrap:wrap;">
            <label style="font-size:0.82rem; color:var(--muted);">Model:</label>
            <select v-if="ai.geminiModels.value.length" class="ai-model-select"
              :value="ai.model.value" @change="ai.saveModel($event.target.value)">
              <option v-for="m in ai.geminiModels.value" :key="m.id" :value="m.id">{{ m.label }}</option>
            </select>
            <span v-else style="font-size:0.8rem; color:var(--muted);">{{ ai.model.value || 'none selected' }}</span>
            <button class="btn btn-sm btn-ghost" :disabled="ai.loadingModels.value" @click="ai.fetchGeminiModels()">
              {{ ai.loadingModels.value ? '…' : 'Load models' }}
            </button>
          </div>
        </template>

        <template v-else>
          <label class="mt-sm" style="font-size:0.82rem; color:var(--muted); display:block;">
            Anthropic API key <span style="font-size:0.75rem;">— stored locally only</span>
          </label>
          <div class="row mt-sm" style="gap:8px; align-items:center;">
            <input type="password" class="ai-key-input" placeholder="sk-ant-…"
              :value="ai.claudeKey.value"
              @change="ai.saveKey('claude', $event.target.value)" />
            <span v-if="ai.claudeKey.value" style="color:var(--success); font-size:0.8rem;">✓</span>
          </div>
          <div class="row mt-sm" style="gap:8px; align-items:center;">
            <label style="font-size:0.82rem; color:var(--muted);">Model:</label>
            <select class="ai-model-select" :value="ai.model.value" @change="ai.saveModel($event.target.value)">
              <option v-for="m in ai.CLAUDE_MODELS" :key="m.id" :value="m.id">{{ m.label }}</option>
            </select>
          </div>
        </template>
      </div>

      <!-- AI Calibration -->
      <div class="card">
        <div class="row" style="justify-content:space-between; align-items:center; margin-bottom:10px;">
          <div class="card-title" style="margin:0;">🎯 AI Calibration</div>
          <span v-if="ai.isCalibrated.value" class="badge success" style="font-size:0.7rem;">Calibrated ✓</span>
        </div>

        <!-- Calibrated state: show description -->
        <template v-if="ai.isCalibrated.value && !calibOpen">
          <pre class="calib-desc-preview">{{ ai.calibrationContext.value }}</pre>
          <div class="row mt-sm" style="gap:8px;">
            <button class="btn btn-ghost btn-sm" @click="ai.clearCalibration()">Clear</button>
            <button class="btn btn-ghost btn-sm" @click="openCalib">Recalibrate</button>
          </div>
        </template>

        <!-- Not calibrated + closed -->
        <template v-else-if="!calibOpen">
          <p class="text-muted" style="font-size:0.88rem; margin-bottom:10px;">
            Calibrate so the AI can tell your dice apart. Takes 3 quick photos. You can also skip and calibrate during the match.
          </p>
          <button class="btn btn-primary btn-sm" @click="openCalib">Calibrate Now</button>
        </template>

        <!-- Calibration wizard (camera open) -->
        <template v-else>
          <!-- Camera permission error -->
          <div v-if="camError" class="calib-cam-error">
            <p>{{ camError }}</p>
            <button class="btn btn-ghost btn-sm mt-sm" @click="startCalibCamera">Retry</button>
          </div>

          <!-- Live viewfinder -->
          <div v-else class="calib-camera-wrap">
            <video ref="calibVideoEl" autoplay playsinline muted class="calib-video" />

            <!-- Step instructions overlay -->
            <div class="calib-step-badge">
              <template v-if="calibStep === 'tray'">Point at the <strong>playing surface</strong> (empty tray / mat)</template>
              <template v-else-if="calibStep === 'p1'">Point at <strong>{{ p1.name || 'P1' }}'s dice</strong> (fill the frame)</template>
              <template v-else-if="calibStep === 'p2'">Point at <strong>{{ p2.name || 'P2' }}'s dice</strong> (fill the frame)</template>
              <template v-else-if="calibStep === 'sending'">Analysing photos…</template>
            </div>
          </div>

          <!-- Progress dots -->
          <div class="calib-dots mt-sm">
            <span :class="['calib-dot', calibFrames.tray ? 'done' : calibStep === 'tray' ? 'active' : '']"></span>
            <span :class="['calib-dot', calibFrames.p1   ? 'done' : calibStep === 'p1'   ? 'active' : '']"></span>
            <span :class="['calib-dot', calibFrames.p2   ? 'done' : calibStep === 'p2'   ? 'active' : '']"></span>
          </div>

          <!-- Action buttons -->
          <div class="row mt-sm" style="gap:8px; justify-content:space-between;">
            <button class="btn btn-ghost btn-sm" @click="closeCalib">Cancel</button>
            <button v-if="calibStep !== 'sending' && !camError" class="btn btn-primary" @click="captureCalibStep">
              📸 Capture
            </button>
            <span v-if="calibStep === 'sending'" class="row" style="gap:8px; color:var(--gold); font-size:0.85rem;">
              <span class="spinner" style="width:18px;height:18px;"></span> Sending…
            </span>
          </div>

          <p v-if="ai.lastError.value" class="ai-error mt-sm">{{ ai.lastError.value }}</p>
        </template>
      </div>
    </div>

    <div class="row mt-lg" style="justify-content:space-between; align-items:center;">
      <button class="btn btn-ghost btn-sm" @click="goHistory">📜 History</button>
      <button class="btn btn-primary btn-lg" @click="startMatch">Begin the Match</button>
    </div>

    <div class="mt" style="text-align:center;">
      <button v-if="state.currentMatch && state.currentMatch.p1.rolls.length > 0 && !state.currentMatch.confirmed"
        class="btn btn-ghost btn-sm" @click="resumeMatch">
        ↩ Resume in-progress match
      </button>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, nextTick, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { AOS_FACTIONS } from '../data/aosFactions.js'
import { useMatchStore } from '../composables/useMatchStore.js'
import { useAiDetection } from '../composables/useAiDetection.js'
import SymbolFaceConfig from '../components/SymbolFaceConfig.vue'

const router = useRouter()
const { state, startNewMatch } = useMatchStore()
const ai = useAiDetection()

// ── Player state ──────────────────────────────────────────────────────────────
const p1 = reactive({ name: '', army: '', armySelect: '', diceSetName: '', symbolFaceValue: null, showCustomArmy: false })
const p2 = reactive({ name: '', army: '', armySelect: '', diceSetName: '', symbolFaceValue: null, showCustomArmy: false })

function onArmySelect(player) {
  const p = player === 'p1' ? p1 : p2
  if (p.armySelect === '__other__') { p.showCustomArmy = true; p.army = '' }
  else { p.showCustomArmy = false; p.army = p.armySelect }
}

// ── AI Calibration wizard ─────────────────────────────────────────────────────
const calibOpen = ref(false)
const calibStep = ref('tray')  // 'tray' | 'p1' | 'p2' | 'sending'
const calibFrames = ref({ tray: null, p1: null, p2: null })
const calibVideoEl = ref(null)
const camError = ref('')
let calibStream = null

async function openCalib() {
  calibOpen.value = true
  calibStep.value = 'tray'
  calibFrames.value = { tray: null, p1: null, p2: null }
  camError.value = ''
  ai.lastError.value = ''
  await startCalibCamera()
}

async function startCalibCamera() {
  camError.value = ''
  try {
    calibStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } }, audio: false,
    })
    await nextTick()
    if (calibVideoEl.value) {
      calibVideoEl.value.srcObject = calibStream
      await calibVideoEl.value.play()
    }
  } catch (err) {
    camError.value = err.name === 'NotAllowedError'
      ? 'Camera permission denied. Allow camera access and retry.'
      : `Camera error: ${err.message}`
  }
}

function stopCalibCamera() {
  if (calibStream) { calibStream.getTracks().forEach(t => t.stop()); calibStream = null }
}

function closeCalib() {
  stopCalibCamera()
  calibOpen.value = false
}

async function captureCalibStep() {
  if (!calibVideoEl.value || calibStep.value === 'sending') return
  const jpeg = ai.calibrate(calibVideoEl.value, calibStep.value)
  calibFrames.value[calibStep.value] = jpeg

  if (calibStep.value === 'tray') { calibStep.value = 'p1'; return }
  if (calibStep.value === 'p1')  { calibStep.value = 'p2'; return }

  // p2 captured — send all three
  calibStep.value = 'sending'
  stopCalibCamera()
  const ok = await ai.calibrateAll({
    trayJpeg: calibFrames.value.tray,
    p1Jpeg:   calibFrames.value.p1,
    p2Jpeg:   calibFrames.value.p2,
    p1Name:   p1.name || 'P1',
    p2Name:   p2.name || 'P2',
  })
  if (ok) {
    calibOpen.value = false
  } else {
    calibStep.value = 'tray'
    calibFrames.value = { tray: null, p1: null, p2: null }
  }
}

// ── Match start ───────────────────────────────────────────────────────────────
function startMatch() {
  startNewMatch()
  const m = state.currentMatch
  m.p1.name = p1.name.trim() || 'Player 1'
  m.p1.army = p1.army || p1.armySelect
  m.p1.diceSetName = p1.diceSetName.trim()
  m.p1.symbolFaceValue = p1.symbolFaceValue
  m.p2.name = p2.name.trim() || 'Player 2'
  m.p2.army = p2.army || p2.armySelect
  m.p2.diceSetName = p2.diceSetName.trim()
  m.p2.symbolFaceValue = p2.symbolFaceValue
  stopCalibCamera()
  router.push('/match')
}

function resumeMatch() { stopCalibCamera(); router.push('/match') }
function goHistory() { stopCalibCamera(); router.push('/history') }

onUnmounted(stopCalibCamera)
</script>

<style>
.setup-page { padding-bottom: 40px; }

/* Calibration section */
.calib-desc-preview {
  font-family: var(--font-body); font-size: 0.85rem; color: var(--text-muted);
  white-space: pre-wrap; word-break: break-word;
  max-height: 100px; overflow-y: auto;
  padding: 8px 10px; background: var(--surface-2); border-radius: var(--radius);
  border: 1px solid var(--border);
}

.calib-camera-wrap { position: relative; border-radius: var(--radius); overflow: hidden; background: #000; }
.calib-video { width: 100%; display: block; max-height: 280px; object-fit: cover; }

.calib-step-badge {
  position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%);
  background: rgba(0,0,0,0.78); color: var(--gold);
  font-family: var(--font-title); font-size: 0.75rem;
  padding: 5px 14px; border-radius: 20px; border: 1px solid var(--gold-dim);
  pointer-events: none; white-space: nowrap; max-width: 90%;
  text-align: center;
}

.calib-dots { display: flex; gap: 10px; justify-content: center; }
.calib-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--border); transition: background 0.2s; }
.calib-dot.active { background: var(--gold); }
.calib-dot.done { background: var(--success); }

.calib-cam-error {
  padding: 12px; background: var(--surface-2); border-radius: var(--radius);
  color: var(--danger); font-size: 0.88rem;
}

.ai-error { color: var(--danger); font-size: 0.8rem; }
</style>
