import { ref } from 'vue'

export function useAudio() {
  const enabled = ref(true)
  let ctx = null

  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  }

  function tone(freq, duration, type = 'sine', gain = 0.3, delay = 0) {
    if (!enabled.value) return
    const c = getCtx()
    const osc = c.createOscillator()
    const gainNode = c.createGain()
    osc.connect(gainNode)
    gainNode.connect(c.destination)
    osc.type = type
    osc.frequency.value = freq
    gainNode.gain.setValueAtTime(0, c.currentTime + delay)
    gainNode.gain.linearRampToValueAtTime(gain, c.currentTime + delay + 0.02)
    gainNode.gain.exponentialRampToValueAtTime(0.001, c.currentTime + delay + duration)
    osc.start(c.currentTime + delay)
    osc.stop(c.currentTime + delay + duration)
  }

  // Generic detection chime when no special values present
  function playDetect() {
    tone(880, 0.12, 'sine', 0.25)
    tone(1108, 0.12, 'sine', 0.20, 0.08)
  }

  // Natural 6 — quick triumphant burst
  function playNatSix() {
    tone(659, 0.08, 'triangle', 0.35)
    tone(880, 0.08, 'triangle', 0.35, 0.07)
    tone(1319, 0.18, 'triangle', 0.40, 0.14)
  }

  // Natural 1 — ominous descending
  function playNatOne() {
    tone(260, 0.18, 'sawtooth', 0.28)
    tone(196, 0.22, 'sawtooth', 0.24, 0.16)
    tone(130, 0.28, 'sawtooth', 0.18, 0.36)
  }

  // Called immediately at detection time with all detected die values
  function playDetected(values) {
    if (!enabled.value) return
    const hasSix = values.some(v => v === 6)
    const hasOne = values.some(v => v === 1)
    if (hasSix) playNatSix()
    else if (hasOne) playNatOne()
    else playDetect()
  }

  // Triumphant flourish: roll average ≥1 above session average
  function playHotRoll() {
    tone(523, 0.10, 'triangle', 0.3)
    tone(659, 0.10, 'triangle', 0.3, 0.10)
    tone(784, 0.15, 'triangle', 0.3, 0.20)
    tone(1047, 0.25, 'triangle', 0.3, 0.30)
  }

  // Wrath of Sigmar: roll average ≥1 below session average
  function playColdRoll() {
    tone(392, 0.15, 'sawtooth', 0.2)
    tone(311, 0.15, 'sawtooth', 0.2, 0.15)
    tone(247, 0.25, 'sawtooth', 0.2, 0.30)
  }

  // Called at commit time — evaluates hot/cold against session running average
  function evaluateRoll(rollAvg, sessionAvg) {
    if (!enabled.value) return
    setTimeout(() => {
      if (rollAvg - sessionAvg >= 1.0) playHotRoll()
      else if (sessionAvg - rollAvg >= 1.0) playColdRoll()
    }, 350)
  }

  return { enabled, playDetected, playHotRoll, playColdRoll, evaluateRoll }
}
