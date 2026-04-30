<template>
  <div class="chart-wrap card">
    <div class="card-title">Match Momentum</div>
    <p class="text-muted" style="font-size:0.82rem; margin-bottom:8px;">Running average pip value over time</p>
    <canvas ref="chartCanvas" height="180" />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { Chart, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler } from 'chart.js'
import { useDiceStats } from '../composables/useDiceStats.js'

Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend, Filler)

const props = defineProps({
  p1rolls: Array, p2rolls: Array,
  p1name: { type: String, default: 'Player 1' },
  p2name: { type: String, default: 'Player 2' },
})

const chartCanvas = ref(null)
let chart = null

function buildChart() {
  const p1s = useDiceStats(props.p1rolls)
  const p2s = useDiceStats(props.p2rolls)
  const len = Math.max(p1s.momentum.length, p2s.momentum.length)
  const labels = Array.from({ length: len }, (_, i) => `R${i + 1}`)

  if (chart) chart.destroy()
  chart = new Chart(chartCanvas.value, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: props.p1name,
          data: p1s.momentum,
          borderColor: '#c8a84b',
          backgroundColor: '#c8a84b22',
          fill: true,
          tension: 0.3,
          pointRadius: 3,
          pointBackgroundColor: '#c8a84b',
        },
        {
          label: props.p2name,
          data: p2s.momentum,
          borderColor: '#b00000',
          backgroundColor: '#8b000022',
          fill: true,
          tension: 0.3,
          pointRadius: 3,
          pointBackgroundColor: '#b00000',
        },
        {
          label: 'Expected (3.5)',
          data: new Array(len).fill(3.5),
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
      plugins: {
        legend: { labels: { color: '#e8dcc8', font: { family: 'Cinzel', size: 11 } } },
        tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(2)}` } },
      },
      scales: {
        x: { ticks: { color: '#7a6e5a', font: { family: 'Cinzel', size: 10 }, maxTicksLimit: 12 }, grid: { color: '#3a3020' } },
        y: {
          ticks: { color: '#7a6e5a', font: { family: 'Cinzel' } },
          grid: { color: '#3a3020' },
          min: 1, max: 6,
        },
      },
    },
  })
}

watch(() => [props.p1rolls, props.p2rolls], buildChart, { deep: true })
onMounted(buildChart)
onUnmounted(() => chart?.destroy())
</script>
