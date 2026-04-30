<template>
  <div class="match-view">
    <!-- Header -->
    <PlayerHeader
      :p1="state.currentMatch.p1"
      :p2="state.currentMatch.p2"
      :round="state.currentMatch.round"
      :paused="paused"
      :audioEnabled="audio.enabled.value"
      :aiAutoMode="aiAutoMode"
      @undo="undoLastRoll"
      @next-round="nextRound"
      @toggle-pause="togglePause"
      @toggle-audio="audio.enabled.value = !audio.enabled.value"
      @toggle-ai-auto="toggleAiAutoMode"
      @end-match="showEndDialog = true"
    />

    <!-- AI camera -->
    <div class="camera-container">
      <CameraFeed
        ref="aiCameraRef"
        :paused="paused"
        :detecting="ai.detecting.value"
        :overlayFaces="[]"
        @camera-ready="onCameraReady"
        @camera-error="cameraError = $event"
      />
      <div v-if="cameraError" class="camera-error">{{ cameraError }}</div>
      <!-- Capture bar -->
      <div class="ai-capture-bar">
        <button class="btn btn-primary" :disabled="ai.detecting.value" @click="onDetectTap">
          {{ ai.detecting.value ? 'Analysing…' : '🤖 Detect' }}
        </button>
      </div>

      <!-- Toast — rendered after capture bar so it stacks on top -->
      <transition name="fade">
        <div v-if="statusMsg" class="status-badge">{{ statusMsg }}</div>
      </transition>
    </div>

    <!-- Auto mode indicator -->
    <div v-if="aiAutoMode && !paused" class="auto-mode-banner">
      <span class="auto-pulse"></span>
      <span>⚡ Auto Mode ON</span>
      <span v-if="ai.detecting.value" class="auto-mode-hint">— analysing…</span>
      <span v-else class="auto-mode-hint">
        — {{ motionDetect.currentScore.value }} px moving
        <span v-if="!ai.isCalibrated.value"> · calibrate for auto-log</span>
      </span>
    </div>

    <!-- Persistent error banner -->
    <div v-if="ai.lastError.value" class="ai-error-banner">⚠ {{ ai.lastError.value }}</div>

    <!-- Debug log panel -->
    <div v-if="showDebug && ai.lastRawResponse.value" class="ai-debug-panel">
      <span class="ai-debug-label">API response</span>
      <pre class="ai-debug-pre">{{ ai.lastRawResponse.value }}</pre>
    </div>

    <!-- Pending result panel -->
    <transition name="slide-up">
      <div v-if="pendingResult" class="result-panel card">
        <div class="card-title">Detected Roll <span class="text-muted" style="font-size:0.75rem; font-family:var(--font-body);">— tap a die to edit</span></div>
        <div v-if="pendingResult.p1.length" class="result-row">
          <span class="badge" style="flex-shrink:0;">{{ p1Name }}</span>
          <div class="dice-row">
            <span v-for="(d, i) in pendingResult.p1" :key="i"
              :class="['die-chip', `face-${d}`, 'tappable']"
              style="flex-shrink:0;"
              @click="editDie('p1', i)">{{ d }}</span>
          </div>
          <span class="text-muted" style="font-size:0.85rem; flex-shrink:0;">avg {{ avg(pendingResult.p1).toFixed(1) }}</span>
        </div>
        <div v-if="pendingResult.p2.length" class="result-row">
          <span class="badge crimson" style="flex-shrink:0;">{{ p2Name }}</span>
          <div class="dice-row">
            <span v-for="(d, i) in pendingResult.p2" :key="i"
              :class="['die-chip', `face-${d}`, 'tappable']"
              style="flex-shrink:0;"
              @click="editDie('p2', i)">{{ d }}</span>
          </div>
          <span class="text-muted" style="font-size:0.85rem; flex-shrink:0;">avg {{ avg(pendingResult.p2).toFixed(1) }}</span>
        </div>
        <div v-if="pendingResult.unassigned.length" class="result-row">
          <span class="text-muted" style="font-size:0.85rem; flex-shrink:0;">⚠ Unassigned:</span>
          <div class="dice-row">
            <span v-for="(f, i) in pendingResult.unassigned" :key="i"
              :class="['die-chip', `face-${f.value}`]" style="flex-shrink:0;">{{ f.value }}</span>
          </div>
        </div>
        <div v-if="needsManualAssign" class="stack mt-sm" style="gap:6px;">
          <span v-if="!ai.isCalibrated.value" class="text-muted" style="font-size:0.78rem;">
            AI can't tell dice apart without calibration — go to Setup to calibrate, or assign manually below.
          </span>
          <div class="row" style="gap:8px; flex-wrap:wrap; align-items:center;">
            <span class="text-muted" style="font-size:0.85rem;">Assign all to:</span>
            <button class="btn btn-sm" @click="assignAll('p1')">{{ p1Name }}</button>
            <button class="btn btn-sm" style="border-color:var(--crimson); color:var(--crimson-2);" @click="assignAll('p2')">{{ p2Name }}</button>
          </div>
          <div class="row" style="justify-content:space-between; margin-top:4px;">
            <button class="btn btn-ghost btn-sm" @click="discardPending">Discard</button>
            <button class="btn btn-retry btn-sm" :disabled="ai.detecting.value" @click="retryDetection">🔄 Retry</button>
          </div>
        </div>
        <div v-else class="row mt-sm" style="justify-content:space-between;">
          <button class="btn btn-ghost btn-sm" @click="discardPending">Discard</button>
          <div class="row" style="gap:8px;">
            <button class="btn btn-retry btn-sm" :disabled="ai.detecting.value" @click="retryDetection">🔄 Retry</button>
            <button class="btn btn-primary btn-sm" @click="commitPending">Confirm ✓</button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Die value picker — bottom sheet -->
    <transition name="slide-up">
      <div v-if="editingDie" class="picker-backdrop" @click="editingDie = null">
        <div class="picker-sheet" @click.stop>
          <div class="picker-header">
            <span class="picker-title">Change value — {{ editingDie.owner === 'p1' ? p1Name : p2Name }}</span>
            <button class="btn btn-ghost btn-sm" @click="editingDie = null">✕</button>
          </div>
          <div class="picker-grid">
            <button v-for="v in [1,2,3,4,5,6]" :key="v"
              :class="['picker-btn', `face-${v}`, currentEditValue === v ? 'selected' : '']"
              @click="setDieValue(editingDie.owner, editingDie.index, v)">
              {{ v }}
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Roll log -->
    <RollLog
      :p1rolls="state.currentMatch.p1.rolls"
      :p2rolls="state.currentMatch.p2.rolls"
      :p1name="p1Name"
      :p2name="p2Name"
    />

    <!-- Settings panel -->
    <details class="settings-panel card mt-sm">
      <summary class="card-title" style="cursor:pointer; list-style:none;">⚙ Settings</summary>
      <div class="stack mt-sm">

        <!-- AI section -->
        <div class="ai-key-section">
          <div class="row" style="justify-content:space-between; align-items:center; margin-bottom:6px;">
            <div class="card-title" style="font-size:0.8rem; margin-bottom:0;">🤖 AI Detection</div>
            <button class="btn btn-ghost btn-sm" @click="toggleDebug">{{ showDebug ? '🪵 Hide log' : '🪵 Show log' }}</button>
          </div>

          <div v-if="ai.sessionRequests.value > 0" class="cost-tracker">
            <span>
              {{ ai.sessionRequests.value }} req · {{ ai.sessionTokensIn.value + ai.sessionTokensOut.value }} tok · ${{ ai.sessionCostUSD.value.toFixed(4) }}
              <span v-if="ai.sessionBadDetections.value > 0" class="bad-detect-count"> · 👎 {{ ai.sessionBadDetections.value }}</span>
            </span>
            <button class="btn btn-ghost btn-sm" @click="ai.resetSessionStats()">Reset</button>
          </div>

          <div class="row mt-sm" style="gap:8px; align-items:center;">
            <label style="font-size:0.82rem; color:var(--muted); white-space:nowrap;">Provider:</label>
            <select class="ai-model-select" :value="ai.provider.value" @change="ai.saveProvider($event.target.value)">
              <option value="gemini">Gemini (Google) — Free tier</option>
              <option value="claude">Claude (Anthropic) — Paid</option>
            </select>
          </div>
          <p v-if="ai.provider.value === 'claude'" class="provider-cost-warn">
            ⚠ Claude charges per detection (~$0.001 each). For a full match use Gemini — it's free up to 1,500 req/day.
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

          <!-- Calibration subsection -->
          <div class="calib-inline mt-sm">
            <div class="row" style="justify-content:space-between; align-items:center;">
              <span class="calib-inline-label">
                🎯 AI Calibration
                <span v-if="ai.isCalibrated.value" style="color:var(--success); font-size:0.72rem; margin-left:4px;">✓</span>
              </span>
              <div class="row" style="gap:6px;">
                <button v-if="ai.isCalibrated.value && !calibStep" class="btn btn-ghost btn-sm" @click="ai.clearCalibration()">Clear</button>
                <button class="btn btn-ghost btn-sm" @click="calibStep = calibStep ? null : 'tray'">
                  {{ calibStep ? 'Cancel' : (ai.isCalibrated.value ? 'Recalibrate' : 'Calibrate') }}
                </button>
              </div>
            </div>

            <pre v-if="ai.isCalibrated.value && !calibStep" class="calib-context-text mt-sm">{{ calibContextClean }}</pre>

            <div v-if="calibStep" class="calib-wizard mt-sm">
              <div class="calib-step-hint">
                <template v-if="calibStep === 'tray'">Scroll up · point at the <strong>playing surface</strong> · tap Capture</template>
                <template v-else-if="calibStep === 'p1'">Scroll up · point at <strong>{{ p1Name }}'s dice</strong> · tap Capture</template>
                <template v-else-if="calibStep === 'p2'">Scroll up · point at <strong>{{ p2Name }}'s dice</strong> · tap Capture</template>
                <template v-else>Sending to AI…</template>
              </div>
              <div class="calib-dots mt-sm">
                <span :class="['calib-dot', calibFrames.tray ? 'done' : calibStep === 'tray' ? 'active' : '']"></span>
                <span :class="['calib-dot', calibFrames.p1  ? 'done' : calibStep === 'p1'   ? 'active' : '']"></span>
                <span :class="['calib-dot', calibFrames.p2  ? 'done' : calibStep === 'p2'   ? 'active' : '']"></span>
              </div>
              <div class="row mt-sm" style="justify-content:flex-end;">
                <button v-if="calibStep !== 'sending'" class="btn btn-primary btn-sm" :disabled="!videoEl" @click="captureCalibFrame">
                  📸 Capture
                </button>
                <span v-else class="row" style="gap:8px; color:var(--gold); font-size:0.85rem;">
                  <span class="spinner" style="width:16px;height:16px;"></span> Sending…
                </span>
              </div>
            </div>
          </div>

          <p v-if="ai.lastError.value" class="ai-error mt-sm">{{ ai.lastError.value }}</p>
        </div>

        <!-- Auto mode settings -->
        <div class="sub-settings">
          <div class="sub-settings-label">⚡ Auto Mode Settings</div>
          <div class="stack mt-sm">
            <div>
              <label>Motion sensitivity — trigger when &lt; {{ motionDetect.threshold.value }} pixels move (now: {{ motionDetect.currentScore.value }})</label>
              <input type="range" min="5" max="300" step="5" v-model.number="motionDetect.threshold.value" style="width:100%;" />
            </div>
            <div>
              <label>Settle time (~{{ (motionDetect.requiredStillFrames.value / 60).toFixed(1) }}s): {{ motionDetect.requiredStillFrames.value }} frames</label>
              <input type="range" min="5" max="60" step="1" v-model.number="motionDetect.requiredStillFrames.value" style="width:100%;" />
            </div>
          </div>
        </div>

      </div>
    </details>

    <!-- End match dialog -->
    <transition name="fade">
      <div v-if="showEndDialog" class="dialog-overlay" @click.self="showEndDialog = false">
        <div class="dialog card">
          <h3>End the Match?</h3>
          <p class="text-muted mt-sm" style="font-size:0.95rem;">This match will be sealed and cannot be edited. Results will be added to history.</p>
          <div class="row mt" style="justify-content:flex-end; gap:10px;">
            <button class="btn btn-ghost" @click="showEndDialog = false">Cancel</button>
            <button class="btn btn-primary" @click="endMatch">Seal the Match</button>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useMatchStore } from '../composables/useMatchStore.js'
import { useAiDetection } from '../composables/useAiDetection.js'
import { useMotionDetection } from '../composables/useMotionDetection.js'
import { useWakeLock } from '../composables/useWakeLock.js'
import { useAudio } from '../composables/useAudio.js'
import { runningAvg } from '../composables/useDiceStats.js'
import PlayerHeader from '../components/PlayerHeader.vue'
import CameraFeed from '../components/CameraFeed.vue'
import RollLog from '../components/RollLog.vue'

const router = useRouter()
const { state, addRoll, undoLastRoll, nextRound, confirmMatch } = useMatchStore()
const ai = useAiDetection()
const wakeLock = useWakeLock()
const audio = useAudio()

const aiCameraRef = ref(null)
const aiAutoMode = ref(false)
const paused = ref(false)
const cameraError = ref('')
const statusMsg = ref('')
const showEndDialog = ref(false)
const pendingResult = ref(null)
const editingDie = ref(null)
const showDebug = ref(localStorage.getItem('aos-show-debug') !== 'false')

// Inline calibration wizard state
const calibStep = ref(null)  // null | 'tray' | 'p1' | 'p2' | 'sending'
const calibFrames = ref({ tray: null, p1: null, p2: null })
const calibContextClean = computed(() => ai.calibrationContext.value)

let statusTimeout = null
let videoEl = null
let lastAutoDetectAt = 0
const AUTO_COOLDOWN_MS = 5000  // minimum gap between auto-triggered detections

const p1Name = computed(() => state.currentMatch.p1.name || 'Player 1')
const p2Name = computed(() => state.currentMatch.p2.name || 'Player 2')

const needsManualAssign = computed(() => {
  if (!pendingResult.value) return false
  return pendingResult.value.p1.length === 0 && pendingResult.value.p2.length === 0
})

const currentEditValue = computed(() => {
  if (!editingDie.value || !pendingResult.value) return null
  return pendingResult.value[editingDie.value.owner][editingDie.value.index]
})

function avg(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0 }

function setStatus(msg, duration = 2500) {
  statusMsg.value = msg
  clearTimeout(statusTimeout)
  statusTimeout = setTimeout(() => { statusMsg.value = '' }, duration)
}

function captureCalibFrame() {
  if (!videoEl || calibStep.value === 'sending') return
  const jpeg = ai.calibrate(videoEl, calibStep.value)
  calibFrames.value[calibStep.value] = jpeg
  if (calibStep.value === 'tray') { calibStep.value = 'p1'; return }
  if (calibStep.value === 'p1') { calibStep.value = 'p2'; return }
  calibStep.value = 'sending'
  ai.calibrateAll({
    trayJpeg: calibFrames.value.tray,
    p1Jpeg: calibFrames.value.p1,
    p2Jpeg: calibFrames.value.p2,
    p1Name: state.currentMatch.p1.name || 'P1',
    p2Name: state.currentMatch.p2.name || 'P2',
  }).then(ok => {
    calibStep.value = null
    if (!ok) calibFrames.value = { tray: null, p1: null, p2: null }
  })
}

function toggleDebug() {
  showDebug.value = !showDebug.value
  localStorage.setItem('aos-show-debug', showDebug.value)
}

function editDie(owner, index) {
  editingDie.value = { owner, index }
}

function setDieValue(owner, index, value) {
  if (!pendingResult.value) return
  pendingResult.value[owner][index] = value
  editingDie.value = null
}

const motionDetect = useMotionDetection(onDiceSettled, { threshold: 20, requiredStillFrames: 10 })

async function onDiceSettled(vid) {
  if (paused.value || !aiAutoMode.value || ai.detecting.value) return
  const now = Date.now()
  if (now - lastAutoDetectAt < AUTO_COOLDOWN_MS) return
  lastAutoDetectAt = now
  await onAiCapture(vid)
}

async function onAiCapture(vid) {
  if (ai.detecting.value) return
  videoEl = vid

  // Second tap with an existing pending result → commit it first
  if (pendingResult.value) commitPending()

  const m = state.currentMatch
  const faces = await ai.detectWithAi(vid, {
    p1Name: m.p1.name || 'P1',
    p2Name: m.p2.name || 'P2',
  })

  if (ai.lastError.value) { setStatus(ai.lastError.value, 4000); return }
  if (!faces.length) { setStatus('No dice detected'); return }

  const p1vals = faces.filter(f => f.player === 'p1').map(f => f.value)
  const p2vals = faces.filter(f => f.player === 'p2').map(f => f.value)
  const unassigned = faces.filter(f => f.player === 'unknown')

  // Play sounds immediately at detection (nat6, nat1, or generic chime)
  const allValues = [...p1vals, ...p2vals, ...unassigned.map(f => f.value)]
  audio.playDetected(allValues)

  pendingResult.value = { p1: p1vals, p2: p2vals, unassigned }
  editingDie.value = null

  // Auto mode: commit when all dice are player-assigned.
  // If some are unknown but at least one player has known dice, absorb unknowns into
  // whichever player has known dice (single-sided roll). If everything is unknown,
  // leave the pending result open for manual assign — auto mode can't guess ownership.
  if (aiAutoMode.value) {
    const onlyP1 = p1vals.length && !p2vals.length
    const onlyP2 = p2vals.length && !p1vals.length
    if (!unassigned.length) {
      // All assigned — commit immediately
      const summary = [
        p1vals.length ? `${p1Name.value} [${p1vals.join(',')}]` : '',
        p2vals.length ? `${p2Name.value} [${p2vals.join(',')}]` : '',
      ].filter(Boolean).join(' · ')
      setStatus(summary, 3000)
      commitPending()
    } else if (onlyP1) {
      // P1 roll with extras misclassified as unknown — pull them in
      pendingResult.value.p1 = [...p1vals, ...unassigned.map(f => f.value)]
      pendingResult.value.unassigned = []
      const summary = `${p1Name.value} [${pendingResult.value.p1.join(',')}]`
      setStatus(summary, 3000)
      commitPending()
    } else if (onlyP2) {
      pendingResult.value.p2 = [...p2vals, ...unassigned.map(f => f.value)]
      pendingResult.value.unassigned = []
      const summary = `${p2Name.value} [${pendingResult.value.p2.join(',')}]`
      setStatus(summary, 3000)
      commitPending()
    }
    // else: mixed unknown — leave pending for manual assign
  }
}

// Tap the Detect button — also handles second-tap commit (done in onAiCapture)
function onDetectTap() {
  if (videoEl) onAiCapture(videoEl)
}

function commitPending() {
  if (!pendingResult.value) return
  const { p1, p2 } = pendingResult.value
  if (p1.length) {
    audio.evaluateRoll(avg(p1), runningAvg(state.currentMatch.p1.rolls))
    addRoll('p1', p1, 'ai')
  }
  if (p2.length) {
    audio.evaluateRoll(avg(p2), runningAvg(state.currentMatch.p2.rolls))
    addRoll('p2', p2, 'ai')
  }
  pendingResult.value = null
  editingDie.value = null
}

function assignAll(player) {
  if (!pendingResult.value) return
  const all = [
    ...pendingResult.value.p1,
    ...pendingResult.value.p2,
    ...pendingResult.value.unassigned.map(f => f.value),
  ]
  audio.evaluateRoll(avg(all), runningAvg(state.currentMatch[player].rolls))
  addRoll(player, all, 'ai')
  pendingResult.value = null
  editingDie.value = null
}

function discardPending() {
  pendingResult.value = null
  editingDie.value = null
  motionDetect.resetHash()
}

function retryDetection() {
  ai.reportBadDetection()
  pendingResult.value = null
  editingDie.value = null
  motionDetect.resetHash()
  if (videoEl) onAiCapture(videoEl)
}

function onCameraReady(vid) {
  videoEl = vid
  if (!paused.value && aiAutoMode.value) motionDetect.start(vid)
}

function togglePause() {
  paused.value = !paused.value
  if (paused.value) {
    motionDetect.pause()
    wakeLock.release()
    aiCameraRef.value?.pauseCamera()
  } else {
    aiCameraRef.value?.resumeCamera()
    motionDetect.resume()
    wakeLock.acquire()
  }
}

function toggleAiAutoMode() {
  aiAutoMode.value = !aiAutoMode.value
  if (aiAutoMode.value && videoEl) motionDetect.start(videoEl)
  else motionDetect.stop()
}

function endMatch() {
  showEndDialog.value = false
  confirmMatch()
  motionDetect.stop()
  wakeLock.release()
  router.push('/summary')
}

onMounted(() => {
  if (!state.currentMatch.p1.name) { router.replace('/'); return }
  wakeLock.acquire()
})

onUnmounted(() => {
  motionDetect.stop()
  wakeLock.release()
})
</script>

<style>
.match-view { display: flex; flex-direction: column; min-height: 100dvh; }

.camera-container { position: relative; flex-shrink: 0; }

.status-badge {
  position: absolute; bottom: 56px; left: 50%; transform: translateX(-50%);
  background: var(--surface); border: 1px solid var(--gold-dim); color: var(--gold);
  padding: 6px 16px; border-radius: 20px; font-family: var(--font-title); font-size: 0.78rem;
  letter-spacing: 0.06em; white-space: nowrap; pointer-events: none;
}

.camera-error { background: var(--surface); color: var(--danger); padding: 12px 16px; font-size: 0.9rem; text-align: center; }

.auto-mode-banner {
  display: flex; align-items: center; gap: 8px;
  margin: 6px 12px; padding: 7px 14px;
  background: var(--gold-glow); border: 1px solid var(--gold-dim); border-radius: 8px;
  font-family: var(--font-title); font-size: 0.78rem; color: var(--gold); letter-spacing: 0.04em;
}
.auto-pulse {
  width: 8px; height: 8px; border-radius: 50%; background: var(--gold); flex-shrink: 0;
  animation: pulse 1.4s ease-in-out infinite;
}
@keyframes pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.7); }
}
.auto-mode-hint { color: var(--gold-dim); font-size: 0.72rem; }

.provider-cost-warn {
  font-size: 0.78rem; color: var(--danger); margin-top: 6px; line-height: 1.4;
}

.btn-retry {
  border-color: var(--gold-dim); color: var(--gold);
}
.btn-retry:hover, .btn-retry:active { background: var(--gold-glow); }
.btn-retry:disabled { opacity: 0.4; pointer-events: none; }

.bad-detect-count { color: var(--danger); }

.ai-error-banner {
  margin: 6px 12px; padding: 8px 14px; background: var(--surface-2);
  border: 1px solid var(--danger); border-radius: 8px;
  color: var(--danger); font-family: var(--font-title); font-size: 0.78rem; letter-spacing: 0.04em;
}

.result-panel { margin: 8px 12px; }
.result-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: nowrap; min-width: 0; }
.dice-row {
  display: flex; gap: 6px; align-items: center; flex: 1; min-width: 0;
  overflow-x: auto; padding-bottom: 2px;
  scrollbar-width: thin; scrollbar-color: var(--border) transparent;
}
.dice-row::-webkit-scrollbar { height: 3px; }
.dice-row::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }

.die-chip.tappable { cursor: pointer; }
.die-chip.tappable:hover, .die-chip.tappable:active { border-color: var(--gold); background: var(--gold-glow); }

.settings-panel { margin: 8px 12px; }
.settings-panel summary::-webkit-details-marker { display: none; }

.sub-settings { border-top: 1px solid var(--border); padding-top: 10px; margin-top: 4px; }
.sub-settings-label {
  font-family: var(--font-title); font-size: 0.78rem; color: var(--gold-dim);
  letter-spacing: 0.06em; margin-bottom: 2px;
}

.calib-inline { border-top: 1px solid var(--border); padding-top: 10px; }
.calib-inline-label { font-family: var(--font-title); font-size: 0.78rem; color: var(--gold-dim); letter-spacing: 0.06em; }

.calib-wizard {
  background: var(--surface-2); border: 1px solid var(--border); border-radius: 8px;
  padding: 10px 12px;
}
.calib-step-hint { font-family: var(--font-body); font-size: 0.88rem; color: var(--text); line-height: 1.5; }
.calib-step-hint strong { color: var(--gold); }
.calib-dots { display: flex; gap: 10px; }
.calib-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--border); transition: background 0.2s; }
.calib-dot.active { background: var(--gold); }
.calib-dot.done { background: var(--success); }

.cost-tracker {
  display: flex; align-items: center; justify-content: space-between;
  padding: 6px 10px; background: var(--surface-2); border-radius: 6px;
  font-family: var(--font-title); font-size: 0.72rem; color: var(--gold-dim);
  margin-top: 6px; gap: 8px;
}

.dialog-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.7); z-index: 100;
  display: flex; align-items: center; justify-content: center; padding: 24px;
}
.dialog { max-width: 360px; width: 100%; }

.ai-capture-bar {
  position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%);
  display: flex; align-items: center; gap: 10px;
  background: rgba(13,13,13,0.88); border: 1px solid var(--gold-dim);
  border-radius: 24px; padding: 8px 16px;
}

.ai-key-section { border-top: 1px solid var(--border); padding-top: 10px; }
.ai-key-input {
  flex: 1; background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px;
  color: var(--text); font-family: var(--font-body); font-size: 0.85rem; padding: 6px 10px;
  outline: none; min-width: 0;
}
.ai-key-input:focus { border-color: var(--gold-dim); }
.ai-model-select {
  background: var(--surface-2); border: 1px solid var(--border); border-radius: 6px;
  color: var(--text); font-family: var(--font-body); font-size: 0.82rem; padding: 5px 8px;
}
.ai-error { color: var(--danger); font-size: 0.8rem; margin-top: 6px; }

.calib-context-text {
  font-family: var(--font-body); font-size: 0.82rem; color: var(--text-muted);
  white-space: pre-wrap; word-break: break-word; margin: 4px 0 0;
  max-height: 120px; overflow-y: auto;
}

.ai-debug-panel {
  margin: 6px 12px; background: var(--surface-2); border: 1px solid var(--gold-dim);
  border-radius: 8px; padding: 8px 12px;
}
.ai-debug-label { font-family: var(--font-title); font-size: 0.7rem; color: var(--gold-dim); letter-spacing: 0.08em; display: block; margin-bottom: 4px; }
.ai-debug-pre {
  font-family: monospace; font-size: 0.78rem; color: var(--text);
  white-space: pre-wrap; word-break: break-all; margin: 0;
  max-height: 160px; overflow-y: auto;
}

/* ── Die value picker bottom sheet ── */
.picker-backdrop {
  position: fixed; inset: 0; background: rgba(0,0,0,0.55); z-index: 200;
  display: flex; align-items: flex-end;
}
.picker-sheet {
  width: 100%; background: var(--surface); border-top: 2px solid var(--gold-dim);
  border-radius: 16px 16px 0 0; padding: 16px 20px 32px;
}
.picker-header {
  display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px;
}
.picker-title {
  font-family: var(--font-title); font-size: 0.85rem; color: var(--gold); letter-spacing: 0.06em;
}
.picker-grid {
  display: grid; grid-template-columns: repeat(6, 1fr); gap: 10px;
}
.picker-btn {
  display: flex; align-items: center; justify-content: center;
  height: 56px; border-radius: 10px;
  background: var(--surface-2); border: 2px solid var(--border);
  color: var(--text); font-family: var(--font-title); font-size: 1.4rem; font-weight: 700;
  cursor: pointer; transition: border-color 0.12s, background 0.12s;
}
.picker-btn:hover, .picker-btn:active { border-color: var(--gold); background: var(--gold-glow); }
.picker-btn.face-1 { color: var(--danger); border-color: color-mix(in srgb, var(--danger) 40%, var(--border)); }
.picker-btn.face-6 { color: var(--success); border-color: color-mix(in srgb, var(--success) 40%, var(--border)); }
.picker-btn.selected { border-color: var(--gold) !important; background: var(--gold-glow) !important; box-shadow: 0 0 0 1px var(--gold); }
</style>
