import { ref, onUnmounted } from 'vue'

export function useWakeLock() {
  const supported = ref('wakeLock' in navigator)
  const active = ref(false)
  let lock = null

  async function acquire() {
    if (!supported.value) return
    try {
      lock = await navigator.wakeLock.request('screen')
      active.value = true
      lock.addEventListener('release', () => { active.value = false })
    } catch {
      // silently fail — not critical
    }
  }

  async function release() {
    if (lock) {
      await lock.release()
      lock = null
      active.value = false
    }
  }

  // Re-acquire when page becomes visible again (iOS/Android suspend)
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible' && active.value) await acquire()
  })

  onUnmounted(release)

  return { supported, active, acquire, release }
}
