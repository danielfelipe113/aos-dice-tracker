<template>
  <div class="page">
    <div class="page-header">
      <button class="btn btn-ghost btn-sm" @click="router.push('/')">← Back</button>
      <h2 style="flex:1; text-align:center;">Match History</h2>
    </div>

    <div v-if="!state.history.length" class="text-center mt-lg text-muted">
      <p style="font-family:var(--font-title); font-size:1rem; color:var(--gold-dim);">No matches recorded yet</p>
      <p class="mt-sm" style="font-size:0.9rem;">Your match history will appear here after each sealed match.</p>
      <button class="btn btn-primary mt" @click="router.push('/')">Start a Match</button>
    </div>

    <div class="stack mt" v-else>
      <div v-for="match in state.history" :key="match.id" class="card history-card">
        <div class="row" style="justify-content:space-between; align-items:flex-start;">
          <div>
            <span class="text-gold" style="font-family:var(--font-title); font-size:0.9rem;">{{ match.p1.name }}</span>
            <span class="text-muted" style="font-size:0.85rem;"> vs </span>
            <span style="color:var(--crimson-2); font-family:var(--font-title); font-size:0.9rem;">{{ match.p2.name }}</span>
          </div>
          <span class="text-muted" style="font-size:0.78rem;">{{ formatDate(match.date) }}</span>
        </div>
        <div class="row mt-sm" style="gap:12px; flex-wrap:wrap;">
          <span class="text-muted" style="font-size:0.82rem;">{{ match.p1.army }}</span>
          <span class="text-muted" style="font-size:0.82rem;">vs</span>
          <span class="text-muted" style="font-size:0.82rem;">{{ match.p2.army }}</span>
        </div>
        <div class="row mt-sm" style="gap:12px;">
          <span class="text-muted" style="font-size:0.82rem;">🎲 P1: {{ totalDice(match.p1) }} dice · avg {{ avgPip(match.p1) }}</span>
          <span class="text-muted" style="font-size:0.82rem;">🎲 P2: {{ totalDice(match.p2) }} dice · avg {{ avgPip(match.p2) }}</span>
        </div>

        <!-- Expandable stats -->
        <details class="mt-sm">
          <summary class="text-muted" style="cursor:pointer; font-size:0.82rem; font-family:var(--font-title);">View full stats ▾</summary>
          <div class="mt-sm">
            <StatTable
              :p1rolls="match.p1.rolls"
              :p2rolls="match.p2.rolls"
              :p1name="match.p1.name"
              :p2name="match.p2.name"
            />
            <FairnessIndicator
              :p1rolls="match.p1.rolls"
              :p2rolls="match.p2.rolls"
              :p1name="match.p1.name"
              :p2name="match.p2.name"
            />
          </div>
        </details>

        <div class="row mt-sm" style="justify-content:flex-end; gap:8px;">
          <button class="btn btn-ghost btn-sm" @click="deleteMatch(match.id)">🗑</button>
        </div>
      </div>

      <!-- Lifetime stats per dice set -->
      <div v-if="Object.keys(state.diceSets).length" class="mt">
        <h3 class="text-center" style="margin-bottom:12px;">Dice Set Records</h3>
        <div v-for="(ds, name) in state.diceSets" :key="name" class="card">
          <div class="row" style="justify-content:space-between;">
            <span class="text-gold" style="font-family:var(--font-title);">🎲 {{ name }}</span>
            <button class="btn btn-ghost btn-sm" @click="router.push(`/diceset/${encodeURIComponent(name)}`)">Details →</button>
          </div>
          <div class="text-muted mt-sm" style="font-size:0.85rem;">{{ ds.matches.length }} matches</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { useMatchStore } from '../composables/useMatchStore.js'
import StatTable from '../components/StatTable.vue'
import FairnessIndicator from '../components/FairnessIndicator.vue'

const router = useRouter()
const { state, deleteMatch } = useMatchStore()

function totalDice(p) { return p.rolls.flatMap(r => r.dice).length }
function avgPip(p) {
  const all = p.rolls.flatMap(r => r.dice)
  return all.length ? (all.reduce((a, b) => a + b, 0) / all.length).toFixed(2) : '—'
}
function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}
</script>

<style>
.history-card { margin-bottom: 4px; }
</style>
