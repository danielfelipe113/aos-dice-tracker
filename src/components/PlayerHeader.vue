<template>
  <div class="player-header">
    <div class="player-stat p1-side">
      <span class="player-name text-gold">{{ p1.name || 'P1' }}</span>
      <span class="stat-val">{{ p1total }} <span class="text-muted">dice</span></span>
      <span class="stat-val">{{ p1avg }} <span class="text-muted">avg</span></span>
    </div>

    <div class="header-center">
      <div class="round-badge">Round {{ round }}</div>
      <div class="header-actions">
        <button class="icon-btn" @click="$emit('next-round')" title="Next Round">⚔</button>
        <button class="icon-btn" @click="$emit('undo')" title="Undo last roll">↩</button>
        <button class="icon-btn" :class="aiAutoMode ? 'active' : ''" @click="$emit('toggle-ai-auto')" title="Auto-detect (motion trigger)">⚡</button>
        <button class="icon-btn" @click="$emit('toggle-pause')" :title="paused ? 'Resume' : 'Pause'">
          {{ paused ? '▶' : '⏸' }}
        </button>
        <button class="icon-btn" @click="$emit('toggle-audio')" :title="audioEnabled ? 'Mute' : 'Sound on'">
          {{ audioEnabled ? '🔊' : '🔇' }}
        </button>
        <button class="icon-btn danger" @click="$emit('end-match')" title="End Match">🏁</button>
      </div>
    </div>

    <div class="player-stat p2-side">
      <span class="player-name" style="color:var(--crimson-2);">{{ p2.name || 'P2' }}</span>
      <span class="stat-val">{{ p2total }} <span class="text-muted">dice</span></span>
      <span class="stat-val">{{ p2avg }} <span class="text-muted">avg</span></span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  p1: Object, p2: Object, round: Number,
  paused: Boolean, audioEnabled: Boolean, aiAutoMode: Boolean,
})
defineEmits(['undo', 'next-round', 'toggle-pause', 'toggle-audio', 'end-match', 'toggle-ai-auto'])

function totalDice(p) { return p.rolls.flatMap(r => r.dice).length }
function avgPip(p) {
  const all = p.rolls.flatMap(r => r.dice)
  return all.length ? (all.reduce((a, b) => a + b, 0) / all.length).toFixed(2) : '—'
}

const p1total = computed(() => totalDice(props.p1))
const p2total = computed(() => totalDice(props.p2))
const p1avg = computed(() => avgPip(props.p1))
const p2avg = computed(() => avgPip(props.p2))
</script>

<style>
.player-header {
  display: flex; align-items: center; justify-content: space-between;
  background: var(--surface); border-bottom: 1px solid var(--border);
  padding: 8px 10px; gap: 8px; flex-shrink: 0;
}
.player-stat { display: flex; flex-direction: column; align-items: center; min-width: 70px; }
.player-name { font-family: var(--font-title); font-size: 0.78rem; letter-spacing: 0.05em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 80px; }
.stat-val { font-family: var(--font-title); font-size: 0.75rem; color: var(--text); }

.header-center { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.round-badge { font-family: var(--font-title); font-size: 0.7rem; color: var(--gold-dim); letter-spacing: 0.1em; }
.header-actions { display: flex; gap: 4px; flex-wrap: wrap; justify-content: center; }

.icon-btn {
  background: transparent; border: 1px solid var(--border); border-radius: 6px;
  color: var(--text-muted); cursor: pointer; padding: 4px 7px; font-size: 0.85rem;
  transition: border-color 0.15s, color 0.15s;
}
.icon-btn:hover { border-color: var(--gold-dim); color: var(--gold); }
.icon-btn.active { border-color: var(--gold); color: var(--gold); background: var(--gold-glow); }
.icon-btn.danger:hover { border-color: var(--danger); color: var(--danger); }
</style>
