<template>
  <div class="page">
    <div class="page-header">
      <button class="btn btn-ghost btn-sm" @click="router.push('/history')">← History</button>
      <h2 style="flex:1; text-align:center;">🎲 {{ name }}</h2>
    </div>

    <div v-if="!matches.length" class="text-center mt-lg text-muted">No match data for this dice set.</div>

    <div class="stack mt" v-else>
      <!-- Aggregated stats -->
      <div class="card">
        <div class="card-title">Lifetime Stats — {{ allRolls.length }} total dice</div>
        <StatTable
          :p1rolls="allRolls"
          :p2rolls="[]"
          :p1name="name"
          p2name="(none)"
        />
        <FairnessIndicator
          :p1rolls="allRolls"
          :p2rolls="[]"
          :p1name="name"
          p2name=""
        />
      </div>

      <!-- Trend chart -->
      <div class="chart-wrap card">
        <div class="card-title">Average Pip Per Match</div>
        <canvas ref="trendCanvas" height="180" />
      </div>

      <!-- Per-match breakdown -->
      <h3 style="margin-top:8px;">Match History</h3>
      <div v-for="(m, i) in matches" :key="m.id" class="card">
        <div class="row" style="justify-content:space-between;">
          <span class="text-muted" style="font-size:0.85rem;">{{ formatDate(m.date) }}</span>
          <span class="text-gold" style="font-family:var(--font-title); font-size:0.85rem;">
            avg {{ matchAvg(m) }}
          </span>
        </div>
        <div class="text-muted mt-sm" style="font-size:0.82rem;">{{ matchRolls(m).length }} dice</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Chart, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip } from 'chart.js'
import { useMatchStore } from '../composables/useMatchStore.js'
import { useDiceStats } from '../composables/useDiceStats.js'
import StatTable from '../components/StatTable.vue'
import FairnessIndicator from '../components/FairnessIndicator.vue'

Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip)

const route = useRoute()
const router = useRouter()
const { state } = useMatchStore()
const trendCanvas = ref(null)
let chart = null

const name = computed(() => decodeURIComponent(route.params.name))

const matches = computed(() => {
  const ds = state.diceSets[name.value]
  if (!ds) return []
  return ds.matches.map(id => state.history.find(m => m.id === id)).filter(Boolean)
})

const allRolls = computed(() => {
  return matches.value.flatMap(m => {
    const rolls = []
    if (m.p1.diceSetName === name.value) rolls.push(...m.p1.rolls)
    if (m.p2.diceSetName === name.value) rolls.push(...m.p2.rolls)
    return rolls
  })
})

function matchRolls(m) {
  const r = []
  if (m.p1.diceSetName === name.value) r.push(...m.p1.rolls)
  if (m.p2.diceSetName === name.value) r.push(...m.p2.rolls)
  return r.flatMap(x => x.dice)
}

function matchAvg(m) {
  const dice = matchRolls(m)
  return dice.length ? (dice.reduce((a, b) => a + b, 0) / dice.length).toFixed(2) : '—'
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

onMounted(() => {
  if (!trendCanvas.value || !matches.value.length) return
  const labels = matches.value.map((m, i) => `#${i + 1}`)
  const data = matches.value.map(m => {
    const dice = matchRolls(m)
    return dice.length ? parseFloat((dice.reduce((a, b) => a + b, 0) / dice.length).toFixed(2)) : null
  })
  chart = new Chart(trendCanvas.value, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Avg pip',
          data,
          borderColor: '#c8a84b',
          backgroundColor: '#c8a84b22',
          fill: true,
          tension: 0.3,
          pointRadius: 4,
          pointBackgroundColor: '#c8a84b',
        },
        {
          label: 'Expected (3.5)',
          data: new Array(matches.value.length).fill(3.5),
          borderColor: '#7a6e5a55',
          borderWidth: 1,
          borderDash: [4, 4],
          pointRadius: 0,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `avg: ${ctx.parsed.y}` } } },
      scales: {
        x: { ticks: { color: '#7a6e5a', font: { family: 'Cinzel', size: 10 } }, grid: { color: '#3a3020' } },
        y: { ticks: { color: '#7a6e5a' }, grid: { color: '#3a3020' }, min: 1, max: 6 },
      },
    },
  })
})

onUnmounted(() => chart?.destroy())
</script>
