import { ref } from 'vue'

function getBrowserHint() {
  const ua = navigator.userAgent
  if (/iPhone|iPad/.test(ua))
    return { name: 'Safari (iOS)', steps: ['Open Settings → Safari → Camera', 'Set to "Allow"', 'Return here and tap Retry'] }
  if (/Android/.test(ua) && /Chrome/.test(ua))
    return { name: 'Chrome (Android)', steps: ['Tap the 🔒 lock icon in the address bar', 'Tap "Permissions" → Camera → Allow', 'Reload the page and tap Retry'] }
  if (/Chrome/.test(ua))
    return { name: 'Chrome', steps: ['Click the 🔒 lock icon in the address bar', 'Set Camera to "Allow"', 'Tap Retry below'] }
  if (/Firefox/.test(ua))
    return { name: 'Firefox', steps: ['Click the camera icon in the address bar', 'Select "Allow Camera"', 'Tap Retry below'] }
  if (/Safari/.test(ua))
    return { name: 'Safari', steps: ['Go to Safari → Settings for this Website', 'Set Camera to "Allow"', 'Tap Retry below'] }
  return { name: 'your browser', steps: ['Open site settings and allow Camera access', 'Then tap Retry below'] }
}

export function useCameraPermission() {
  const permissionState = ref('unknown') // 'unknown' | 'granted' | 'denied' | 'error'
  const errorMessage = ref('')
  const browserHint = ref(null)

  async function requestCamera(constraints) {
    // Camera API requires a secure context (HTTPS or localhost)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      permissionState.value = 'error'
      const isHttp = location.protocol === 'http:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1'
      errorMessage.value = isHttp
        ? 'Camera requires HTTPS. Open this page over https:// instead of http://.'
        : 'Camera API not supported in this browser.'
      return null
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia(constraints)
      permissionState.value = 'granted'
      errorMessage.value = ''
      return stream
    } catch (e) {
      if (e.name === 'NotAllowedError' || e.name === 'PermissionDeniedError') {
        permissionState.value = 'denied'
        errorMessage.value = 'Camera access was denied.'
        browserHint.value = getBrowserHint()
      } else if (e.name === 'NotFoundError') {
        permissionState.value = 'error'
        errorMessage.value = 'No camera found on this device.'
      } else if (e.name === 'NotReadableError') {
        permissionState.value = 'error'
        errorMessage.value = 'Camera is in use by another app. Close it and try again.'
      } else {
        permissionState.value = 'error'
        errorMessage.value = `Camera error: ${e.message}`
      }
      return null
    }
  }

  return { permissionState, errorMessage, browserHint, requestCamera }
}
