import { ref, onUnmounted } from 'vue'

const DOWNSAMPLE_W = 80
const DOWNSAMPLE_H = 60
// Per-pixel noise floor: changes below this threshold (total R+G+B) are camera noise, not motion.
const NOISE_FLOOR = 30

export function useMotionDetection(onSettled, options = {}) {
  const threshold = ref(options.threshold ?? 20)
  const requiredStillFrames = ref(options.requiredStillFrames ?? 10)
  const currentScore = ref(0)

  let rafId = null
  let prevData = null
  let stillCount = 0
  let lastSettledHash = null
  let paused = false
  let armed = true  // false after firing; re-armed only when motion is detected

  const offscreen = document.createElement('canvas')
  offscreen.width = DOWNSAMPLE_W
  offscreen.height = DOWNSAMPLE_H
  const offCtx = offscreen.getContext('2d', { willReadFrequently: true })

  function pixelHash(data) {
    let h = 0
    for (let i = 0; i < data.length; i += 32) h += data[i]
    return h
  }

  // Returns number of pixels whose R+G+B change exceeds NOISE_FLOOR.
  // This ignores camera noise (tiny per-channel jitter) and only counts
  // pixels with real motion. Much more stable than summing all differences.
  function motionScore(prev, curr) {
    let changed = 0
    for (let i = 0; i < prev.length; i += 4) {
      const d = Math.abs(prev[i] - curr[i]) + Math.abs(prev[i + 1] - curr[i + 1]) + Math.abs(prev[i + 2] - curr[i + 2])
      if (d > NOISE_FLOOR) changed++
    }
    return changed
  }

  function tick(videoEl) {
    if (paused || videoEl.readyState < 2) {
      rafId = requestAnimationFrame(() => tick(videoEl))
      return
    }

    offCtx.drawImage(videoEl, 0, 0, DOWNSAMPLE_W, DOWNSAMPLE_H)
    const currData = offCtx.getImageData(0, 0, DOWNSAMPLE_W, DOWNSAMPLE_H).data

    if (prevData) {
      const score = motionScore(prevData, currData)
      currentScore.value = score
      if (score < threshold.value) {
        stillCount++
        if (armed && stillCount >= requiredStillFrames.value) {
          lastSettledHash = pixelHash(currData)
          stillCount = 0
          armed = false  // disarm until real motion re-arms us
          onSettled(videoEl)
        }
      } else {
        stillCount = 0
        armed = true  // motion detected — ready to fire on next settle
      }
    }

    prevData = currData.slice()
    rafId = requestAnimationFrame(() => tick(videoEl))
  }

  function start(videoEl) {
    stop()
    prevData = null
    stillCount = 0
    lastSettledHash = null
    armed = true
    paused = false
    rafId = requestAnimationFrame(() => tick(videoEl))
  }

  function stop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null }
    prevData = null
    stillCount = 0
    currentScore.value = 0
  }

  function pause() { paused = true }
  function resume() { paused = false }
  // Call after discard to allow immediate re-detect of the same still scene.
  function resetHash() { lastSettledHash = null; armed = true }

  onUnmounted(stop)

  return { start, stop, pause, resume, resetHash, threshold, requiredStillFrames, currentScore }
}
