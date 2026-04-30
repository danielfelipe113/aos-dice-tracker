<template>
  <div class="page summary-page">
    <div class="page-header">
      <button class="btn btn-ghost btn-sm" @click="router.push('/')">← New Match</button>
      <h2 style="flex:1; text-align:center;">Match Summary</h2>
      <button class="btn btn-ghost btn-sm" @click="router.push('/history')">History</button>
    </div>

    <div class="stack mt" v-if="match">
      <!-- Meta -->
      <div class="card">
        <div class="row" style="justify-content:space-between; flex-wrap:wrap; gap:8px;">
          <div>
            <div class="text-gold" style="font-family:var(--font-title); font-size:1rem;">{{ match.p1.name }}</div>
            <div class="text-muted" style="font-size:0.85rem;">{{ match.p1.army }}</div>
            <div v-if="match.p1.diceSetName" class="text-muted" style="font-size:0.8rem;">🎲 {{ match.p1.diceSetName }}</div>
          </div>
          <div class="text-muted" style="font-family:var(--font-title); font-size:0.8rem; text-align:center;">
            <div>{{ formatDate(match.date) }}</div>
            <div style="font-size:1.2rem; margin:4px 0;">⚔</div>
            <div>{{ match.round - 1 }} round{{ match.round > 2 ? 's' : '' }}</div>
          </div>
          <div style="text-align:right;">
            <div style="color:var(--crimson-2); font-family:var(--font-title); font-size:1rem;">{{ match.p2.name }}</div>
            <div class="text-muted" style="font-size:0.85rem;">{{ match.p2.army }}</div>
            <div v-if="match.p2.diceSetName" class="text-muted" style="font-size:0.8rem;">🎲 {{ match.p2.diceSetName }}</div>
          </div>
        </div>
      </div>

      <!-- Round toggle -->
      <div v-if="hasRounds" class="row" style="justify-content:center; gap:8px;">
        <button :class="['btn btn-sm', viewMode === 'totals' ? 'btn-primary' : 'btn-ghost']" @click="viewMode = 'totals'">Totals</button>
        <button :class="['btn btn-sm', viewMode === 'rounds' ? 'btn-primary' : 'btn-ghost']" @click="viewMode = 'rounds'">By Round</button>
      </div>

      <!-- Stats table -->
      <StatTable
        v-if="viewMode === 'totals'"
        :p1rolls="match.p1.rolls"
        :p2rolls="match.p2.rolls"
        :p1name="match.p1.name"
        :p2name="match.p2.name"
      />

      <!-- Round-by-round -->
      <div v-else class="stack">
        <div v-for="r in roundNumbers" :key="r" class="card">
          <div class="card-title">Round {{ r }}</div>
          <StatTable
            :p1rolls="match.p1.rolls.filter(x => x.round === r)"
            :p2rolls="match.p2.rolls.filter(x => x.round === r)"
            :p1name="match.p1.name"
            :p2name="match.p2.name"
          />
        </div>
      </div>

      <!-- Fairness -->
      <FairnessIndicator
        :p1rolls="match.p1.rolls"
        :p2rolls="match.p2.rolls"
        :p1name="match.p1.name"
        :p2name="match.p2.name"
      />

      <!-- Charts -->
      <DistributionChart
        :p1rolls="match.p1.rolls"
        :p2rolls="match.p2.rolls"
        :p1name="match.p1.name"
        :p2name="match.p2.name"
      />
      <MomentumChart
        :p1rolls="match.p1.rolls"
        :p2rolls="match.p2.rolls"
        :p1name="match.p1.name"
        :p2name="match.p2.name"
      />

      <!-- Nerdy extras -->
      <div class="card">
        <div class="card-title">Highlights</div>
        <div class="highlights-grid">
          <div class="highlight-item">
            <span class="hl-label">Longest Lucky Streak</span>
            <span class="hl-val text-gold">{{ p1s.longestLucky }} <span class="text-muted" style="font-size:0.8rem;">vs</span> {{ p2s.longestLucky }}</span>
          </div>
          <div class="highlight-item">
            <span class="hl-label">Longest Unlucky Streak</span>
            <span class="hl-val" style="color:var(--crimson-2);">{{ p1s.longestUnlucky }} <span class="text-muted" style="font-size:0.8rem;">vs</span> {{ p2s.longestUnlucky }}</span>
          </div>
          <div class="highlight-item">
            <span class="hl-label">Pip Efficiency</span>
            <span class="hl-val">{{ (p1s.pipEfficiency * 100).toFixed(1) }}% <span class="text-muted">vs</span> {{ (p2s.pipEfficiency * 100).toFixed(1) }}%</span>
          </div>
          <div class="highlight-item">
            <span class="hl-label">Roll Consistency (CV)</span>
            <span class="hl-val">{{ (p1s.coefficientOfVariation * 100).toFixed(1) }}% <span class="text-muted">vs</span> {{ (p2s.coefficientOfVariation * 100).toFixed(1) }}%</span>
          </div>
          <div v-if="p1s.afterSixAvg !== null" class="highlight-item">
            <span class="hl-label">After rolling a 6, {{ match.p1.name }} averaged</span>
            <span class="hl-val text-gold">{{ p1s.afterSixAvg.toFixed(2) }}</span>
          </div>
          <div v-if="p2s.afterSixAvg !== null" class="highlight-item">
            <span class="hl-label">After rolling a 6, {{ match.p2.name }} averaged</span>
            <span class="hl-val" style="color:var(--crimson-2);">{{ p2s.afterSixAvg.toFixed(2) }}</span>
          </div>
          <div v-if="p1s.bestRound" class="highlight-item">
            <span class="hl-label">{{ match.p1.name }}'s best round</span>
            <span class="hl-val text-gold">R{{ p1s.bestRound.round }} ({{ p1s.bestRound.avg.toFixed(2) }} avg)</span>
          </div>
          <div v-if="p2s.bestRound" class="highlight-item">
            <span class="hl-label">{{ match.p2.name }}'s best round</span>
            <span class="hl-val" style="color:var(--crimson-2);">R{{ p2s.bestRound.round }} ({{ p2s.bestRound.avg.toFixed(2) }} avg)</span>
          </div>
        </div>
      </div>

      <!-- Share & actions -->
      <div class="row" style="justify-content:center; gap:10px; flex-wrap:wrap; padding-bottom:32px;">
        <button class="btn" @click="showShare = true">🔗 Share</button>
        <button class="btn btn-ghost" @click="router.push('/history')">📜 History</button>
        <button class="btn btn-primary" @click="router.push('/')">New Match</button>
      </div>
    </div>

    <div v-else class="text-center mt-lg text-muted">No match data found.</div>

    <ShareModal :open="showShare" :match="match" @close="showShare = false" />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useMatchStore } from '../composables/useMatchStore.js'
import { useDiceStats } from '../composables/useDiceStats.js'
import StatTable from '../components/StatTable.vue'
import FairnessIndicator from '../components/FairnessIndicator.vue'
import DistributionChart from '../components/DistributionChart.vue'
import MomentumChart from '../components/MomentumChart.vue'
import ShareModal from '../components/ShareModal.vue'

const router = useRouter()
const { state } = useMatchStore()
const showShare = ref(false)
const viewMode = ref('totals')

const match = computed(() => state.currentMatch?.confirmed ? state.currentMatch : state.history[0] ?? null)
const p1s = computed(() => match.value ? useDiceStats(match.value.p1.rolls) : {})
const p2s = computed(() => match.value ? useDiceStats(match.value.p2.rolls) : {})

const hasRounds = computed(() => {
  if (!match.value) return false
  const rounds = new Set([...match.value.p1.rolls, ...match.value.p2.rolls].map(r => r.round))
  return rounds.size > 1
})

const roundNumbers = computed(() => {
  if (!match.value) return []
  const rounds = new Set([...match.value.p1.rolls, ...match.value.p2.rolls].map(r => r.round))
  return [...rounds].sort((a, b) => a - b)
})

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}
</script>

<style>
.summary-page { padding-bottom: 40px; }
.highlights-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.highlight-item { background: var(--surface-2); border-radius: var(--radius); padding: 8px 10px; }
.hl-label { display: block; font-size: 0.75rem; color: var(--text-muted); font-family: var(--font-title); letter-spacing: 0.04em; margin-bottom: 2px; }
.hl-val { font-family: var(--font-title); font-size: 1rem; font-weight: 600; }
@media (max-width: 400px) { .highlights-grid { grid-template-columns: 1fr; } }
</style>
