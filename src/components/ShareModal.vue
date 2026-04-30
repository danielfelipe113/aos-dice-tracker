<template>
  <transition name="fade">
    <div v-if="open" class="dialog-overlay" @click.self="$emit('close')">
      <div class="dialog card">
        <h3>Share Match</h3>

        <div class="stack mt-sm">
          <div>
            <div class="card-title">Share URL</div>
            <p class="text-muted" style="font-size:0.85rem; margin-bottom:8px;">Anyone with this link can view the match summary.</p>
            <div class="share-url-row">
              <input :value="shareUrl" readonly style="font-size:0.75rem;" />
              <button class="btn btn-sm" @click="copyUrl">{{ urlCopied ? '✓ Copied' : 'Copy' }}</button>
            </div>
          </div>

          <div v-if="qrDataUrl" class="text-center">
            <div class="card-title">QR Code</div>
            <img :src="qrDataUrl" alt="QR Code" style="width:160px; height:160px; border-radius:8px; margin-top:8px;" />
            <p class="text-muted" style="font-size:0.8rem; margin-top:4px;">Both players scan to save results</p>
          </div>

          <div>
            <div class="card-title">Plain Text Summary</div>
            <textarea :value="textSummary" readonly rows="8" style="font-size:0.8rem; font-family:monospace;" />
            <button class="btn btn-sm btn-ghost mt-sm" @click="copyText">{{ textCopied ? '✓ Copied' : 'Copy text' }}</button>
          </div>
        </div>

        <div class="row mt" style="justify-content:flex-end;">
          <button class="btn btn-ghost" @click="$emit('close')">Close</button>
        </div>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { ref, watch } from 'vue'
import QRCode from 'qrcode'
import { useDiceStats } from '../composables/useDiceStats.js'

const props = defineProps({ open: Boolean, match: Object })
defineEmits(['close'])

const qrDataUrl = ref('')
const urlCopied = ref(false)
const textCopied = ref(false)
const shareUrl = ref('')
const textSummary = ref('')

watch(() => props.open, async (v) => {
  if (!v || !props.match) return
  const encoded = btoa(JSON.stringify(props.match))
  const url = `${location.origin}${location.pathname}#/shared?data=${encoded}`
  shareUrl.value = url
  textSummary.value = buildText(props.match)
  try {
    qrDataUrl.value = await QRCode.toDataURL(url, { width: 200, color: { dark: '#c8a84b', light: '#1e1a14' } })
  } catch {}
})

function buildText(match) {
  const p1 = match.p1, p2 = match.p2
  const p1s = useDiceStats(p1.rolls)
  const p2s = useDiceStats(p2.rolls)
  const date = new Date(match.date).toLocaleDateString()
  let out = `AoS Dice Tracker — ${date}\n`
  out += `${p1.name} (${p1.army}) vs ${p2.name} (${p2.army})\n`
  out += `${'─'.repeat(40)}\n`
  out += `Face  | ${p1.name.padEnd(12)} | ${p2.name.padEnd(12)}\n`
  for (let i = 0; i < 6; i++) {
    const fc = String(i + 1).padStart(4)
    const p1c = `${p1s.faceCounts[i]} (${p1s.facePercents[i].toFixed(0)}%)`.padEnd(12)
    const p2c = `${p2s.faceCounts[i]} (${p2s.facePercents[i].toFixed(0)}%)`
    out += `${fc}  | ${p1c} | ${p2c}\n`
  }
  out += `${'─'.repeat(40)}\n`
  out += `Total | ${String(p1s.total).padEnd(12)} | ${p2s.total}\n`
  out += `Avg   | ${p1s.mean.toFixed(2).padEnd(12)} | ${p2s.mean.toFixed(2)}\n`
  out += `Crits | ${p1s.critHitRate.toFixed(1).padEnd(11)}% | ${p2s.critHitRate.toFixed(1)}%\n`
  out += `\n${p1s.chiVerdict}\n${p2s.chiVerdict}\n`
  return out
}

async function copyUrl() {
  await navigator.clipboard.writeText(shareUrl.value)
  urlCopied.value = true
  setTimeout(() => urlCopied.value = false, 2000)
}

async function copyText() {
  await navigator.clipboard.writeText(textSummary.value)
  textCopied.value = true
  setTimeout(() => textCopied.value = false, 2000)
}
</script>

<style>
.share-url-row { display: flex; gap: 8px; align-items: center; }
.share-url-row input { flex: 1; }
</style>
