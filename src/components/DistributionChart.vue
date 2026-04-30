<template>
  <div class="chart-wrap card">
    <div class="card-title">Face Distribution</div>
    <canvas ref="chartCanvas" height="200" />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { Chart, BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js'
import { useDiceStats } from '../composables/useDiceStats.js'

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend)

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
  const labels = ['1', '2', '3', '4', '5', '6']
  const expected = new Array(6).fill(p1s.expectedPercent)

  if (chart) chart.destroy()
  chart = new Chart(chartCanvas.value, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: props.p1name,
          data: p1s.facePercents.map(v => parseFloat(v.toFixed(1))),
          backgroundColor: '#c8a84b99',
          borderColor: '#c8a84b',
          borderWidth: 1,
        },
        {
          label: props.p2name,
          data: p2s.facePercents.map(v => parseFloat(v.toFixed(1))),
          backgroundColor: '#8b000099',
          borderColor: '#b00000',
          borderWidth: 1,
        },
        {
          label: 'Expected (16.7%)',
          data: expected,
          type: 'line',
          borderColor: '#c8a84b55',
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
        tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)}%` } },
      },
      scales: {
        x: { ticks: { color: '#7a6e5a', font: { family: 'Cinzel' } }, grid: { color: '#3a3020' } },
        y: {
          ticks: { color: '#7a6e5a', font: { family: 'Cinzel' }, callback: v => v + '%' },
          grid: { color: '#3a3020' },
          min: 0,
        },
      },
    },
  })
}

watch(() => [props.p1rolls, props.p2rolls], buildChart, { deep: true })
onMounted(buildChart)
onUnmounted(() => chart?.destroy())
</script>

<style>
.chart-wrap canvas { max-height: 200px; }
</style>
