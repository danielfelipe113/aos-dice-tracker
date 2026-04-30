<template>
  <details class="roll-log card" open>
    <summary class="card-title" style="cursor:pointer; list-style:none; display:flex; justify-content:space-between; align-items:center;">
      <span>Roll Log</span>
      <span class="text-muted" style="font-size:0.8rem;">{{ allRolls.length }} rolls</span>
    </summary>
    <div class="log-scroll scroll-y mt-sm">
      <div v-if="!allRolls.length" class="text-muted text-center" style="font-size:0.9rem; padding:12px 0;">No rolls yet</div>
      <template v-for="(item, i) in logItems" :key="i">
        <div v-if="item.type === 'round'" class="log-round-header">Round {{ item.round }}</div>
        <div v-else :class="['log-entry', item.batchStart && 'log-batch-start', item.batchEnd && 'log-batch-end']">
          <span :class="['log-player', item.player === 'p1' ? 'text-gold' : 'text-crimson']">
            {{ item.player === 'p1' ? p1name : p2name }}
          </span>
          <div class="log-dice-scroll">
            <span v-for="(d, j) in item.dice" :key="j" :class="['die-chip', `face-${d}`]" style="width:28px;height:28px;font-size:0.9rem;flex-shrink:0;">{{ d }}</span>
          </div>
          <span class="log-avg text-muted">{{ rollAvg(item.dice) }}</span>
        </div>
      </template>
    </div>
  </details>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  p1rolls: Array, p2rolls: Array, p1name: String, p2name: String,
})

const allRolls = computed(() => {
  const entries = [
    ...props.p1rolls.map(r => ({ ...r, player: 'p1' })),
    ...props.p2rolls.map(r => ({ ...r, player: 'p2' })),
  ]
  return entries.sort((a, b) => b.timestamp - a.timestamp)
})

const BATCH_GAP_MS = 1500

// Insert a round header on round change; mark the first roll of each new detection
// batch (timestamp gap > BATCH_GAP_MS) so it gets a visible separator above it.
const logItems = computed(() => {
  const rolls = allRolls.value
  const items = []
  let lastRound = null
  let lastTs = null
  for (const r of rolls) {
    const roundChanged = r.round !== lastRound
    if (roundChanged) {
      items.push({ type: 'round', round: r.round })
      lastRound = r.round
      lastTs = null  // reset so first roll after header has no batch gap
    }
    const batchStart = !roundChanged && lastTs !== null && (lastTs - r.timestamp) > BATCH_GAP_MS
    if (batchStart && items.length) {
      const prev = items[items.length - 1]
      if (prev.type === 'roll') prev.batchEnd = true
    }
    items.push({ type: 'roll', batchStart, batchEnd: false, ...r })
    lastTs = r.timestamp
  }
  return items
})

function rollAvg(dice) {
  if (!dice.length) return '—'
  return (dice.reduce((a, b) => a + b, 0) / dice.length).toFixed(1)
}
</script>

<style>
.roll-log { margin: 8px 12px; flex: 1; }
.roll-log summary::-webkit-details-marker { display: none; }
.log-scroll { max-height: 180px; overflow-y: auto; }
.log-round-header {
  font-family: var(--font-title); font-size: 0.7rem; color: var(--gold-dim);
  letter-spacing: 0.08em; text-transform: uppercase;
  padding: 7px 0 5px 7px;
  border-left: 2px solid var(--gold-dim);
  border-bottom: 1px solid #5a4e38;
  margin-top: 4px;
}
.log-round-header:first-child { margin-top: 0; }
.log-entry {
  display: flex; align-items: center; gap: 8px; padding: 5px 0;
  border-bottom: 1px solid #5a4e38; flex-wrap: nowrap; min-width: 0;
}
.log-batch-end { border-bottom: none; }
.log-batch-start { margin-top: 6px; border-top: 2px solid #7a6a4a; padding-top: 7px; }
.log-player { font-family: var(--font-title); font-size: 0.78rem; width: 60px; flex-shrink: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.log-dice-scroll {
  display: flex; gap: 5px; align-items: center;
  overflow-x: auto; flex: 1; min-width: 0;
  padding-bottom: 2px;
  scrollbar-width: thin; scrollbar-color: var(--border) transparent;
}
.log-dice-scroll::-webkit-scrollbar { height: 3px; }
.log-dice-scroll::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }
.log-avg { font-size: 0.8rem; flex-shrink: 0; }
</style>
