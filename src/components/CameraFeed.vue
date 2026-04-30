<template>
  <div class="camera-feed">
    <!-- Permission denied / error state -->
    <div v-if="permissionState !== 'unknown' && permissionState !== 'granted'" class="camera-blocked">
      <div class="blocked-inner">
        <div class="blocked-icon">📷</div>
        <p class="blocked-msg">{{ errorMessage }}</p>

        <template v-if="permissionState === 'denied' && browserHint">
          <p class="blocked-browser">How to allow in {{ browserHint.name }}:</p>
          <ol class="blocked-steps">
            <li v-for="(step, i) in browserHint.steps" :key="i">{{ step }}</li>
          </ol>
        </template>

        <button class="btn btn-primary mt-sm" @click="retry">Retry</button>
      </div>
    </div>

    <template v-else>
      <video ref="videoEl" autoplay playsinline muted class="video-el" />
      <canvas ref="overlayCanvas" class="overlay-canvas" />
      <div v-if="detecting" class="detecting-indicator">
        <span class="spinner" style="width:18px;height:18px;"></span>
        <span style="font-size:0.75rem; font-family:var(--font-title); color:var(--gold);">Analysing…</span>
      </div>
      <div v-if="paused" class="paused-overlay">
        <span style="font-family:var(--font-title); color:var(--gold); font-size:1rem;">⏸ Paused</span>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useCameraPermission } from '../composables/useCameraPermission.js'

const props = defineProps({
  paused: Boolean,
  detecting: Boolean,
  overlayFaces: { type: Array, default: () => [] },
})
const emit = defineEmits(['camera-ready', 'camera-error'])

const videoEl = ref(null)
const overlayCanvas = ref(null)
const { permissionState, errorMessage, browserHint, requestCamera } = useCameraPermission()
let stream = null

const CONSTRAINTS = {
  video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
  audio: false,
}

async function startCamera() {
  stream = await requestCamera(CONSTRAINTS)
  if (!stream) { emit('camera-error', errorMessage.value); return }
  videoEl.value.srcObject = stream
  await videoEl.value.play()
  syncOverlaySize()
  emit('camera-ready', videoEl.value)
}

async function retry() {
  permissionState.value = 'unknown'
  await startCamera()
}

function syncOverlaySize() {
  if (!overlayCanvas.value || !videoEl.value) return
  overlayCanvas.value.width = videoEl.value.videoWidth || videoEl.value.clientWidth
  overlayCanvas.value.height = videoEl.value.videoHeight || videoEl.value.clientHeight
}

function stopCamera() {
  if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null }
}

function pauseCamera() { stopCamera() }
async function resumeCamera() { await startCamera() }

watch(() => props.overlayFaces, (faces) => {
  if (!overlayCanvas.value) return
  syncOverlaySize()
  const ctx = overlayCanvas.value.getContext('2d')
  ctx.clearRect(0, 0, overlayCanvas.value.width, overlayCanvas.value.height)
  if (!faces.length) return
  ctx.strokeStyle = '#c8a84b'
  ctx.lineWidth = 2
  ctx.font = 'bold 18px Cinzel, serif'
  ctx.fillStyle = '#c8a84b'
  for (const face of faces) {
    if (!face.boundingBox) continue
    const { x, y, width, height } = face.boundingBox
    ctx.strokeRect(x, y, width, height)
    ctx.fillText(String(face.value), x + 4, y + 20)
  }
}, { deep: true })

defineExpose({ pauseCamera, resumeCamera })

onMounted(startCamera)
onUnmounted(stopCamera)
</script>

<style>
.camera-feed { position: relative; width: 100%; background: #000; max-height: 55dvh; overflow: hidden; }
.video-el { width: 100%; height: 100%; object-fit: cover; display: block; }
.overlay-canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }

.camera-blocked {
  min-height: 200px; display: flex; align-items: center; justify-content: center;
  background: var(--surface); padding: 20px;
}
.blocked-inner { max-width: 320px; text-align: center; }
.blocked-icon { font-size: 2rem; margin-bottom: 8px; }
.blocked-msg { color: var(--danger); font-family: var(--font-title); font-size: 0.85rem; margin-bottom: 10px; }
.blocked-browser { color: var(--gold); font-family: var(--font-title); font-size: 0.78rem; letter-spacing: 0.05em; margin-bottom: 6px; }
.blocked-steps { text-align: left; color: var(--text); font-size: 0.88rem; padding-left: 18px; line-height: 1.8; }

.detecting-indicator {
  position: absolute; top: 10px; right: 10px;
  background: var(--surface); border: 1px solid var(--gold-dim); border-radius: 20px;
  padding: 5px 12px; display: flex; align-items: center; gap: 6px;
}
.paused-overlay {
  position: absolute; inset: 0; background: rgba(0,0,0,0.6);
  display: flex; align-items: center; justify-content: center;
}
</style>
