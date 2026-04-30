import { ref } from 'vue'

export function useCamera() {
  const stream = ref(null)
  const error = ref(null)
  const active = ref(false)

  async function start(videoEl) {
    error.value = null
    try {
      stream.value = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      })
      videoEl.srcObject = stream.value
      await videoEl.play()
      active.value = true
    } catch (e) {
      error.value = e.name === 'NotAllowedError'
        ? 'Camera access denied. Please allow camera access in your browser settings and reload.'
        : `Camera error: ${e.message}`
    }
  }

  function stop() {
    if (stream.value) {
      stream.value.getTracks().forEach(t => t.stop())
      stream.value = null
    }
    active.value = false
  }

  // Capture current video frame to an offscreen canvas, return ImageData + dataURL
  function captureFrame(videoEl, width, height) {
    const canvas = document.createElement('canvas')
    canvas.width = width || videoEl.videoWidth
    canvas.height = height || videoEl.videoHeight
    const ctx = canvas.getContext('2d')
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height)
    return {
      canvas,
      imageData: ctx.getImageData(0, 0, canvas.width, canvas.height),
      dataURL: canvas.toDataURL('image/jpeg', 0.85),
    }
  }

  return { stream, error, active, start, stop, captureFrame }
}
