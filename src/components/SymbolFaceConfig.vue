<template>
  <div class="symbol-config">
    <div class="row gap-sm" style="align-items:center;">
      <input type="checkbox" id="sym-toggle" :checked="modelValue !== null" @change="toggle" style="width:auto; margin:0;" />
      <label for="sym-toggle" style="margin:0; cursor:pointer; font-size:0.82rem; color:var(--text);">
        My dice have a symbol instead of a number
      </label>
    </div>

    <transition name="fade">
      <div v-if="modelValue !== null" class="symbol-detail mt-sm">
        <p class="text-muted" style="font-size:0.82rem; margin-bottom:8px;">
          The symbol replaces which face value?
          <br><span style="font-size:0.78rem;">(e.g. Stormcast bolt = 6, Chaos star = 1)</span>
        </p>
        <div class="symbol-face-row">
          <button
            v-for="v in [1,2,3,4,5,6]" :key="v"
            :class="['die-chip', `face-${v}`, modelValue === v ? 'selected' : '']"
            @click="$emit('update:modelValue', v)"
          >{{ v }}</button>
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup>
defineProps({ modelValue: { type: Number, default: null } })
const emit = defineEmits(['update:modelValue'])

function toggle(e) {
  emit('update:modelValue', e.target.checked ? 6 : null)
}
</script>

<style>
.symbol-config { }
.symbol-detail { background: var(--surface-2); border-radius: var(--radius); padding: 10px 12px; }
.symbol-face-row { display: flex; gap: 8px; flex-wrap: wrap; }
.die-chip.selected {
  background: var(--gold);
  color: var(--bg);
  border-color: var(--gold);
}
.die-chip.face-1.selected { background: var(--danger); border-color: var(--danger); color: #fff; }
.die-chip.face-6.selected { background: var(--success); border-color: var(--success); color: #fff; }
</style>
