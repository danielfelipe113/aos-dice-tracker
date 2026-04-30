<template>
  <div class="stat-table-wrap">
    <table class="stat-table">
      <thead>
        <tr>
          <th>Face</th>
          <th class="text-gold">{{ p1name }}</th>
          <th class="text-crimson">{{ p2name }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="face in 6" :key="face" :class="{ 'row-highlight': face === 1 || face === 6 }">
          <td class="face-cell">
            <span :class="['die-chip', `face-${face}`]" style="width:28px;height:28px;font-size:0.85rem;">{{ face }}</span>
          </td>
          <td>
            <span class="count">{{ p1s.faceCounts[face-1] }}</span>
            <span class="pct text-muted"> {{ p1s.facePercents[face-1].toFixed(0) }}%</span>
            <span v-if="Math.abs(p1s.faceDeviations[face-1]) > 5" :class="['dev-badge', p1s.faceDeviations[face-1] > 0 ? 'success' : 'danger']">
              {{ p1s.faceDeviations[face-1] > 0 ? '+' : '' }}{{ p1s.faceDeviations[face-1].toFixed(0) }}%
            </span>
          </td>
          <td>
            <span class="count">{{ p2s.faceCounts[face-1] }}</span>
            <span class="pct text-muted"> {{ p2s.facePercents[face-1].toFixed(0) }}%</span>
            <span v-if="Math.abs(p2s.faceDeviations[face-1]) > 5" :class="['dev-badge', p2s.faceDeviations[face-1] > 0 ? 'success' : 'danger']">
              {{ p2s.faceDeviations[face-1] > 0 ? '+' : '' }}{{ p2s.faceDeviations[face-1].toFixed(0) }}%
            </span>
          </td>
        </tr>
      </tbody>
      <tfoot>
        <tr class="footer-row">
          <td>Total dice</td>
          <td class="text-gold">{{ p1s.total }}</td>
          <td class="text-crimson">{{ p2s.total }}</td>
        </tr>
        <tr class="footer-row">
          <td>Average pip</td>
          <td class="text-gold">{{ p1s.total ? p1s.mean.toFixed(2) : '—' }}</td>
          <td class="text-crimson">{{ p2s.total ? p2s.mean.toFixed(2) : '—' }}</td>
        </tr>
        <tr class="footer-row">
          <td>Crit rate (6s)</td>
          <td class="text-gold">{{ p1s.total ? p1s.critHitRate.toFixed(1) + '%' : '—' }}</td>
          <td class="text-crimson">{{ p2s.total ? p2s.critHitRate.toFixed(1) + '%' : '—' }}</td>
        </tr>
        <tr class="footer-row">
          <td>Fail rate (1s)</td>
          <td class="text-gold">{{ p1s.total ? p1s.critFailRate.toFixed(1) + '%' : '—' }}</td>
          <td class="text-crimson">{{ p2s.total ? p2s.critFailRate.toFixed(1) + '%' : '—' }}</td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useDiceStats } from '../composables/useDiceStats.js'

const props = defineProps({
  p1rolls: Array,
  p2rolls: Array,
  p1name: { type: String, default: 'Player 1' },
  p2name: { type: String, default: 'Player 2' },
})

const p1s = computed(() => useDiceStats(props.p1rolls))
const p2s = computed(() => useDiceStats(props.p2rolls))
</script>

<style>
.stat-table-wrap { overflow-x: auto; }
.stat-table {
  width: 100%; border-collapse: collapse; font-family: var(--font-body); font-size: 0.95rem;
}
.stat-table th, .stat-table td { padding: 8px 10px; text-align: center; border-bottom: 1px solid var(--border); }
.stat-table th { font-family: var(--font-title); font-size: 0.75rem; letter-spacing: 0.06em; color: var(--text-muted); }
.stat-table td:first-child { text-align: left; }
.stat-table .row-highlight td { background: var(--surface-2); }
.stat-table tfoot td { font-family: var(--font-title); font-size: 0.78rem; letter-spacing: 0.04em; }
.footer-row td { border-top: 2px solid var(--border); }
.count { font-weight: 600; }
.pct { font-size: 0.8rem; }
.dev-badge {
  display: inline-block; font-size: 0.7rem; padding: 1px 5px; border-radius: 4px;
  margin-left: 3px; font-family: var(--font-title);
}
.dev-badge.success { background: #4a8c4a33; color: var(--success); }
.dev-badge.danger { background: #c0392b33; color: var(--danger); }
</style>
