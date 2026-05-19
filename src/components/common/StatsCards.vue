<script setup>
defineProps({
  items: { type: Array, default: () => [] },
})
</script>

<template>
  <div class="stats-cards">
    <div
      v-for="(it, i) in items"
      :key="i"
      class="card"
      :style="{ background: it.bg || '#fff' }"
    >
      <div class="label" :style="{ color: it.labelColor || '#677280' }">{{ it.label }}</div>
      <div class="value" :style="{ color: it.color || '#1e273a' }">
        {{ it.value }}<span v-if="it.unit" class="unit">{{ it.unit }}</span>
      </div>
      <div v-if="it.hint" class="hint">{{ it.hint }}</div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 16px;
}
.card {
  height: 88px;
  border-radius: 4px;
  padding: 12px 20px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  border: 1px solid #e6ecf2;
}
.label { font-size: 13px; }
.value {
  font-size: 24px;
  font-weight: 600;
  line-height: 1.2;
  .unit { font-size: 13px; margin-left: 4px; color: #677280; font-weight: 400; }
}
.hint { font-size: 12px; color: #8f99a6; }
</style>
