<template>
  <div class="fairness-wrap card">
    <div class="card-title">Statistical Fairness</div>
    <div class="fairness-row">
      <span class="player-label text-gold">{{ p1name }}</span>
      <span :class="['badge', verdictClass(p1s.chiVerdict)]">{{ p1s.chiVerdict }}</span>
    </div>
    <div class="fairness-detail text-muted">
      χ² = {{ p1s.chiSquare.toFixed(2) }} &nbsp;·&nbsp;
      Consistency: {{ (p1s.coefficientOfVariation * 100).toFixed(1) }}% CV &nbsp;·&nbsp;
      Pip efficiency: {{ (p1s.pipEfficiency * 100).toFixed(1) }}%
    </div>
    <div v-if="p1s.wrathOfSigmar" class="wrath-banner">
      ☠ Wrath of Sigmar — {{ p1name }} rolled more 1s than 6s
    </div>

    <hr class="divider" />

    <div class="fairness-row">
      <span class="player-label" style="color:var(--crimson-2);">{{ p2name }}</span>
      <span :class="['badge', verdictClass(p2s.chiVerdict)]">{{ p2s.chiVerdict }}</span>
    </div>
    <div class="fairness-detail text-muted">
      χ² = {{ p2s.chiSquare.toFixed(2) }} &nbsp;·&nbsp;
      Consistency: {{ (p2s.coefficientOfVariation * 100).toFixed(1) }}% CV &nbsp;·&nbsp;
      Pip efficiency: {{ (p2s.pipEfficiency * 100).toFixed(1) }}%
    </div>
    <div v-if="p2s.wrathOfSigmar" class="wrath-banner">
      ☠ Wrath of Sigmar — {{ p2name }} rolled more 1s than 6s
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useDiceStats } from '../composables/useDiceStats.js'

const props = defineProps({ p1rolls: Array, p2rolls: Array, p1name: String, p2name: String })

const p1s = computed(() => useDiceStats(props.p1rolls))
const p2s = computed(() => useDiceStats(props.p2rolls))

function verdictClass(verdict) {
  if (verdict.includes('Not enough')) return ''
  if (verdict.includes('Suspicious')) return 'danger'
  if (verdict.includes('Possible')) return 'badge'
  return 'success'
}
</script>

<style>
.fairness-wrap { }
.fairness-row { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; flex-wrap: wrap; }
.player-label { font-family: var(--font-title); font-size: 0.82rem; letter-spacing: 0.05em; }
.fairness-detail { font-size: 0.82rem; margin-bottom: 6px; }
.wrath-banner {
  background: #8b000033; border: 1px solid var(--crimson); color: var(--crimson-2);
  border-radius: var(--radius); padding: 6px 10px; font-family: var(--font-title);
  font-size: 0.78rem; letter-spacing: 0.05em; margin-top: 6px;
}
</style>
