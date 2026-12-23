<template>
  <div class="quota-elapsed" :class="[`is-${vendor}`, `is-tone-${tone}`]">
    <div v-if="caption" class="quota-elapsed__caption">
      {{ caption }}
    </div>
    <div v-if="elapsed" class="quota-elapsed__grid">
      <div class="quota-elapsed__cell">
        <strong>{{ elapsed.days }}</strong>
        <span>{{ units.days }}</span>
      </div>
      <div class="quota-elapsed__cell">
        <strong>{{ pad2(elapsed.hours) }}</strong>
        <span>{{ units.hours }}</span>
      </div>
      <div class="quota-elapsed__cell">
        <strong>{{ pad2(elapsed.minutes) }}</strong>
        <span>{{ units.minutes }}</span>
      </div>
      <div class="quota-elapsed__cell">
        <strong>{{ pad2(elapsed.seconds) }}</strong>
        <span>{{ units.seconds }}</span>
      </div>
    </div>
    <div v-else class="quota-elapsed__empty">
      {{ emptyText }}
    </div>
  </div>
</template>

<script setup>
defineProps({
  vendor: { type: String, default: "openai" },
  tone: { type: String, default: "muted" },
  caption: { type: String, default: "" },
  elapsed: { type: Object, default: null },
  units: {
    type: Object,
    default: () => ({ days: "天", hours: "时", minutes: "分", seconds: "秒" }),
  },
  emptyText: { type: String, default: "" },
});

const pad2 = (n) => String(Math.max(0, Math.floor(Number(n) || 0))).padStart(2, "0");
</script>

<style scoped>
.quota-elapsed {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.quota-elapsed__caption {
  font-size: 11.5px;
  color: var(--qr-text-3, #71717a);
  font-variant-numeric: tabular-nums;
}

.quota-elapsed__grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 6px;
}

.quota-elapsed__cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 8px 4px;
  border-radius: 10px;
  border: 1px solid var(--qr-border, rgba(128, 128, 128, 0.2));
  background: rgba(128, 128, 128, 0.045);
  font-variant-numeric: tabular-nums;
}

.quota-elapsed__cell strong {
  font-size: 18px;
  font-weight: 750;
  line-height: 1.15;
  color: var(--qr-text, inherit);
}

.quota-elapsed__cell span {
  margin-top: 2px;
  font-size: 10.5px;
  color: var(--qr-text-3, #71717a);
}

/* Subtle semantic tint ONLY when an active reset or banked voucher exists */
.quota-elapsed.is-tone-positive .quota-elapsed__cell {
  border-color: rgba(16, 163, 127, 0.28);
  background: rgba(16, 163, 127, 0.055);
}

.quota-elapsed.is-tone-banked .quota-elapsed__cell {
  border-color: rgba(99, 102, 241, 0.28);
  background: rgba(99, 102, 241, 0.055);
}

.quota-elapsed__empty {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px dashed var(--qr-border, rgba(128, 128, 128, 0.24));
  font-size: 12px;
  color: var(--qr-text-3, #71717a);
}
</style>
