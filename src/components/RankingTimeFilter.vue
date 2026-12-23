<template>
  <div v-if="nativeOptions.length > 1" class="ranking-time-filter" :class="{ 'is-compact': compact }">
    <div class="ranking-time-filter__header">
      <span class="ranking-time-filter__label">{{ label }}</span>
    </div>
    <div class="ranking-time-filter__options" role="group" :aria-label="label">
      <button
        v-for="item in options"
        :key="item.value"
        type="button"
        class="ranking-time-filter__option"
        :class="{
          'is-active': item.value === selectedValue,
        }"
        :aria-pressed="item.value === selectedValue"
        :disabled="disabled"
        :title="item.label"
        @click="selectPeriod(item)"
      >
        {{ item.shortLabel }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTrendsCatalogRevision } from '@/composables/useTrendsCatalogRevision';
import { rankingPeriodLabel } from '@/utils/rankingPeriods.mjs';
import { getSourcePeriodOptions } from '@/utils/sourceSubtypes.js';

const PERIOD_ORDER = [
  'today', 'yesterday', '3d', 'week', '7d', '14d', 'month', '30d',
  'quarter', 'half-year', 'year', 'alltime', '1h', '3h', '6h',
];

const props = defineProps({
  sourceName: { type: String, required: true },
  activeVariant: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  compact: { type: Boolean, default: false },
});
const emit = defineEmits(['change']);
const { locale } = useI18n({ useScope: 'global' });
const catalogRevision = useTrendsCatalogRevision();
const zh = computed(() => String(locale.value || '').startsWith('zh'));
const label = computed(() => (zh.value ? '时间范围' : 'Time range'));
const nativeOptions = computed(() => {
  catalogRevision.value;
  return getSourcePeriodOptions(props.sourceName, props.activeVariant);
});

const options = computed(() =>
  nativeOptions.value
    .map((option) => ({
      ...option,
      shortLabel: rankingPeriodLabel(option.period, locale.value) || option.label,
      label: rankingPeriodLabel(option.period, locale.value) || option.label,
    }))
    .sort((a, b) => {
      const ia = PERIOD_ORDER.indexOf(a.period);
      const ib = PERIOD_ORDER.indexOf(b.period);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    }),
);

const selectedValue = computed(() => {
  const match = nativeOptions.value.find((o) => o.value === props.activeVariant);
  return match ? match.value : nativeOptions.value[0]?.value || '';
});

const selectPeriod = (item) => {
  if (props.disabled || item.value === selectedValue.value) return;
  emit('change', item.value);
};
</script>

<style scoped>
.ranking-time-filter {
  display: grid;
  gap: 7px;
  min-width: 0;
}

.ranking-time-filter.is-compact {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.ranking-time-filter__header {
  display: flex;
  align-items: center;
}

.ranking-time-filter__label {
  font-size: 12px;
  font-weight: 700;
  color: var(--n-text-color-3, #71717a);
}

.ranking-time-filter__options {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.ranking-time-filter__option {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 28px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--n-border-color, rgba(128, 128, 128, 0.24));
  background: transparent;
  color: var(--n-text-color-2, inherit);
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease;
}

.ranking-time-filter.is-compact .ranking-time-filter__option {
  min-height: 26px;
  padding: 0 10px;
}

.ranking-time-filter__option:hover:not(:disabled):not(.is-active) {
  border-color: rgba(234, 68, 77, 0.45);
  color: #ea444d;
  background: rgba(234, 68, 77, 0.06);
}

.ranking-time-filter__option.is-active {
  border-color: rgba(234, 68, 77, 0.45);
  background: rgba(234, 68, 77, 0.11);
  color: #ea444d;
  font-weight: 700;
}

.ranking-time-filter__option:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ranking-time-filter__option:focus-visible {
  outline: 2px solid rgba(234, 68, 77, 0.45);
  outline-offset: 1px;
}

:global(html[data-dailyhot-theme="dark"] .ranking-time-filter__option.is-active),
:global(body.dark .ranking-time-filter__option.is-active) {
  background: rgba(255, 107, 114, 0.16);
  border-color: rgba(255, 107, 114, 0.5);
  color: #ff858c;
}
</style>
