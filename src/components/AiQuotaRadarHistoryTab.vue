<template>
  <div class="qr-history-stack" :class="{ 'is-dark': isDark }">
    <!-- 1. Near 32-Week Heatmap -->
    <section ref="heatmapPanelRef" class="qr-panel" :aria-label="copy.heatmapTitle">
      <header class="qr-panel__head">
        <div>
          <h2>{{ copy.heatmapTitle }}</h2>
          <p class="qr-panel__sub">
            {{ isTouchDevice ? copy.heatmapMobileHint : copy.heatmapDesktopHint }}
          </p>
        </div>
        <div class="qr-filter-pills">
          <button
            v-for="opt in vendorFilterOptions"
            :key="opt.value"
            type="button"
            class="qr-filter-pill"
            :class="[opt.value !== 'all' ? `is-vendor-${opt.value}` : '', { 'is-active': heatmapFilter === opt.value }]"
            @click="emit('update:heatmapFilter', opt.value)"
          >
            {{ opt.label }}
          </button>
        </div>
      </header>

      <div v-if="isTouchDevice" class="qr-heatmap-mobile-bar">
        <div class="qr-heatmap-tooltip__head">
          <div class="qr-heatmap-tooltip__badges">
            <strong>{{ activeDay.date }}</strong>
            <small>UTC</small>
            <span v-if="activeDay.isToday" class="qr-tooltip-today">Today</span>
          </div>
        </div>
        <div v-if="activeDay.events.length" class="qr-heatmap-tooltip__list">
          <div v-for="ev in activeDay.events" :key="`mob-${ev.vendor}-${ev.id}`" class="qr-heatmap-tooltip__row">
            <div class="qr-heatmap-tooltip__tags">
              <span class="qr-log-vendor" :class="`is-vendor-${ev.vendor}`">
                <span class="qr-vendor-ink" :class="[`is-vendor-${ev.vendor}`, { 'qr-antigravity-ink': ev.vendor === 'antigravity', 'qr-grok-ink': ev.vendor === 'grok' }]">{{ vendorLabels[ev.vendor] }}</span>
              </span>
              <span class="qr-kind-badge" :class="`is-${ev.kind}`">{{ copy.kindLabels[ev.kind] || ev.kind }}</span>
              <span v-if="ev.scope" class="qr-scope-tag">{{ ev.scope }}</span>
            </div>
            <a v-if="ev.url" :href="ev.url" target="_blank" rel="noopener noreferrer" class="qr-heatmap-tooltip__link">
              {{ ev.title }} ↗
            </a>
          </div>
        </div>
        <p v-else class="qr-heatmap-tooltip__empty">{{ copy.heatmapEmptyDay }}</p>
      </div>

      <div class="qr-heatmap-scroll">
        <div class="qr-heatmap-frame">
          <div class="qr-heatmap-months">
            <span class="qr-heatmap-wd-spacer" aria-hidden="true" />
            <span v-for="(label, idx) in monthHeaders" :key="`hm-m-${idx}`">{{ label }}</span>
          </div>
          <div class="qr-heatmap-body">
            <div class="qr-heatmap-weekdays" aria-hidden="true">
              <span v-for="wd in weekdayLabels" :key="wd">{{ wd }}</span>
            </div>
            <div class="qr-heatmap-grid">
              <button
                v-for="cell in heatmapCells"
                :key="cell.date"
                type="button"
                class="qr-heatmap-cell"
                :class="[`is-${cell.intensity}`, { 'is-today': cell.isToday, 'is-future': cell.isFuture, 'is-selected': selectedHeatmapDay === cell.date }]"
                :disabled="cell.isFuture"
                :aria-label="`${cell.date}: ${cell.events.length}`"
                @pointerenter="onCellHover(cell, $event)"
                @pointermove="onCellMove($event)"
                @pointerleave="onCellLeave"
                @focus="onCellHover(cell, $event)"
                @blur="onCellLeave"
                @click="onCellClick(cell, $event)"
              >
                <span v-if="!cell.isFuture" class="qr-heatmap-day">{{ cell.utcDay }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <Teleport to="body">
        <div
          v-if="!isTouchDevice && tooltipDay && tooltipPos.visible"
          class="qr-heatmap-tooltip"
          :class="{ 'is-dark': isDark, 'is-pinned': Boolean(pinnedDay) }"
          :style="tooltipStyle"
          role="tooltip"
        >
          <div class="qr-heatmap-tooltip__head">
            <div class="qr-heatmap-tooltip__badges">
              <strong>{{ tooltipDay.date }}</strong>
              <small>UTC</small>
              <span v-if="tooltipDay.isToday" class="qr-tooltip-today">Today</span>
            </div>
            <button v-if="pinnedDay" type="button" class="qr-tooltip-close" @click="clearTooltipPin">×</button>
          </div>
          <div v-if="tooltipDay.events.length" class="qr-heatmap-tooltip__list">
            <div v-for="ev in tooltipDay.events" :key="`tip-${ev.vendor}-${ev.id}`" class="qr-heatmap-tooltip__row">
              <div class="qr-heatmap-tooltip__tags">
                <span class="qr-log-vendor" :class="`is-vendor-${ev.vendor}`">
                  <span class="qr-vendor-ink" :class="[`is-vendor-${ev.vendor}`, { 'qr-antigravity-ink': ev.vendor === 'antigravity', 'qr-grok-ink': ev.vendor === 'grok' }]">{{ vendorLabels[ev.vendor] }}</span>
                </span>
                <span class="qr-kind-badge" :class="`is-${ev.kind}`">{{ copy.kindLabels[ev.kind] || ev.kind }}</span>
                <span v-if="ev.scope" class="qr-scope-tag">{{ ev.scope }}</span>
              </div>
              <a v-if="ev.url" :href="ev.url" target="_blank" rel="noopener noreferrer" class="qr-heatmap-tooltip__link">
                {{ ev.title }} ↗
              </a>
              <span v-else class="qr-heatmap-tooltip__text">{{ ev.title }}</span>
            </div>
          </div>
          <p v-else class="qr-heatmap-tooltip__empty">{{ copy.heatmapEmptyDay }}</p>
        </div>
      </Teleport>

      <div class="qr-heatmap__legend">
        <span><i class="qr-dot is-full_reset" /> {{ copy.heatmapLegend.full }}</span>
        <span><i class="qr-dot is-banked_reset" /> {{ copy.heatmapLegend.banked }}</span>
        <span><i class="qr-dot is-promo_credits" /> {{ copy.heatmapLegend.promo }}</span>
        <span><i class="qr-dot is-community_reset" /> {{ copy.heatmapLegend.community }}</span>
        <span><i class="qr-dot is-policy" /> {{ copy.heatmapLegend.policy }}</span>
        <span><i class="qr-dot is-multi" /> {{ copy.heatmapLegend.multi }}</span>
      </div>
    </section>

    <!-- 2. Model Pool Isolation & Quota Rules Matrix -->
    <section class="qr-panel" :aria-label="copy.modelPoolTitle">
      <header class="qr-panel__head">
        <div>
          <h2>{{ copy.modelPoolTitle }}</h2>
          <p class="qr-panel__sub">{{ copy.modelPoolDesc }}</p>
        </div>
      </header>
      <div class="qr-pools-grid">
        <article v-for="pool in filteredPools" :key="pool.id" class="qr-pool-card" :class="`is-vendor-${pool.id}`">
          <header class="qr-pool-card__head">
            <span class="qr-pool-card__brand">
              <AiVendorBrandMark :vendor="pool.id" :size="16" />
              <strong class="qr-vendor-ink" :class="[`is-vendor-${pool.id}`, { 'qr-antigravity-ink': pool.id === 'antigravity', 'qr-grok-ink': pool.id === 'grok' }]">{{ pool.brandName }}</strong>
            </span>
            <code>{{ pool.usagePath }}</code>
          </header>
          <ul class="qr-pool-rules">
            <li v-for="(rule, rIdx) in pool.pools" :key="rIdx" class="qr-pool-rule" :class="`is-${rule.tone}`">
              <strong>{{ rule.name }}</strong>
              <p>{{ rule.detail }}</p>
            </li>
          </ul>
        </article>
      </div>
    </section>

    <!-- 2b. Official Promos, Student Plans & Black Friday Guide -->
    <section class="qr-panel" :aria-label="copy.promoSectionTitle">
      <header class="qr-panel__head">
        <h2>{{ copy.promoSectionTitle }}</h2>
      </header>
      <div class="qr-pools-grid qr-promo-strip">
        <article v-for="p in promoGuides" :key="`promo-${p.vendor}`" class="qr-pool-card qr-promo-card" :class="`is-vendor-${p.vendor}`">
          <header class="qr-pool-card__head">
            <span class="qr-pool-card__brand">
              <AiVendorBrandMark :vendor="p.vendor" :size="15" />
              <strong class="qr-vendor-ink" :class="[`is-vendor-${p.vendor}`, { 'qr-antigravity-ink': p.vendor === 'antigravity', 'qr-grok-ink': p.vendor === 'grok' }]">{{ vendorLabels[p.vendor] }}</strong>
            </span>
            <span class="qr-promo-flag" :class="{ 'is-live': p.hasActivePromo }">{{ p.badge }}</span>
          </header>
          <a :href="p.url" target="_blank" rel="noopener noreferrer" class="qr-promo-title" @click="openHistoryPromo($event, p)">{{ p.title }} ↗</a>
          <p class="qr-promo-detail">{{ p.detail }}</p>
        </article>
      </div>
    </section>

    <!-- 3. Verified Archive Ledger -->
    <section class="qr-panel" :aria-label="copy.archiveTitle">
      <header class="qr-panel__head">
        <h2>{{ copy.archiveTitle }}</h2>
        <div class="qr-log__filters">
          <input
            v-model="searchQuery"
            type="search"
            class="qr-search-input"
            :placeholder="copy.archiveSearchPlaceholder"
          />
          <div class="qr-filter-pills">
            <button
              v-for="opt in vendorFilterOptions"
              :key="`arc-v-${opt.value}`"
              type="button"
              class="qr-filter-pill"
              :class="[opt.value !== 'all' ? `is-vendor-${opt.value}` : '', { 'is-active': archiveVendorFilter === opt.value }]"
              @click="archiveVendorFilter = opt.value"
            >
              {{ opt.label }}
            </button>
          </div>
          <div class="qr-filter-pills">
            <button
              v-for="k in archiveKindOptions"
              :key="`arc-k-${k}`"
              type="button"
              class="qr-filter-pill"
              :class="{ 'is-active': archiveKindFilter === k }"
              @click="archiveKindFilter = k"
            >
              {{ k === 'all' ? copy.allKinds : copy.kindLabels[k] || k }}
            </button>
          </div>
        </div>
      </header>

      <div v-if="filteredArchiveRows.length" class="qr-archive-list">
        <article v-for="(ev, idx) in filteredArchiveRows" :key="`row-${ev.vendor}-${ev.id}`" class="qr-archive-row">
          <span class="qr-archive-date">{{ formatShortDate(ev.date) }}</span>
          <span class="qr-log-vendor" :class="`is-vendor-${ev.vendor}`">
            <span class="qr-vendor-ink" :class="[`is-vendor-${ev.vendor}`, { 'qr-antigravity-ink': ev.vendor === 'antigravity', 'qr-grok-ink': ev.vendor === 'grok' }]">{{ vendorLabels[ev.vendor] }}</span>
          </span>
          <span class="qr-kind-badge" :class="`is-${ev.kind}`">{{ copy.kindLabels[ev.kind] || ev.kind }}</span>
          <span v-if="ev.scope" class="qr-scope-tag">{{ ev.scope }}</span>
          <span v-if="ev.usableUntil" class="qr-expiry-tag">⏳ {{ formatShortDate(ev.usableUntil) }}</span>
          <a v-if="ev.url" :href="ev.url" target="_blank" rel="noopener noreferrer" class="qr-log-title" @click="openArchiveItem($event, ev, idx)">
            {{ ev.title }} ↗
          </a>
          <AiResetStatusBadge
            v-if="ev.kind === 'full_reset' || ev.kind === 'banked_reset' || ev.kind === 'community_reset'"
            :status="ev.kind === 'community_reset' ? 'observed' : 'declared'"
            :vendor="ev.vendor"
            :locale="locale"
          />
          <span v-if="ev.gapDaysFromPrev" class="qr-gap-tag">+{{ ev.gapDaysFromPrev }}{{ copy.daysUnit }}</span>
        </article>
      </div>
      <p v-else class="qr-empty">{{ copy.archiveEmpty }}</p>
    </section>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import AiResetStatusBadge from "@/components/AiResetStatusBadge.vue";
import AiVendorBrandMark from "@/components/AiVendorBrandMark.vue";
import { getLocalizedModelPools, getLocalizedPromoGuide } from "@/config/ai-quota-models.mjs";
import { useItemMockupTrigger } from "@/composables/useItemMockupTrigger";

const { openItemMockup } = useItemMockupTrigger();

const openHistoryPromo = (event, promo) => {
  if (!promo?.url) return;
  openItemMockup({
    event,
    item: { title: promo.title, desc: promo.detail || "", url: promo.url },
    items: promoGuides.value.map((entry) => ({
      title: entry.title,
      desc: entry.detail || "",
      url: entry.url,
    })),
    activeIndex: Math.max(0, promoGuides.value.indexOf(promo)),
    getSourceName: (_, idx) => promoGuides.value[idx]?.vendor || promo.vendor || "ai",
    getSourceLabel: (_, idx) =>
      props.vendorLabels?.[promoGuides.value[idx]?.vendor || promo.vendor] || "AI",
    getFallbackUrl: (entry) => entry?.url || "",
    category: "ai",
    extraMeta: { surface: "ai-quota-promo" },
  });
};

const openArchiveItem = (event, ev, idx) => {
  if (!ev?.url) return;
  openItemMockup({
    event,
    item: ev,
    items: filteredArchiveRows.value,
    activeIndex: idx,
    getSourceName: (entry) => entry?.vendor || "ai",
    getSourceLabel: (entry) =>
      props.vendorLabels?.[entry?.vendor] || entry?.vendor || "AI",
    getFallbackUrl: (entry) => entry?.url || "",
    category: "ai",
    extraMeta: { surface: "ai-quota-archive" },
  });
};

const props = defineProps({
  copy: { type: Object, required: true },
  locale: { type: String, required: true },
  heatmap: { type: Object, required: true },
  visibleVendors: { type: Array, required: true },
  heatmapFilter: { type: String, default: "all" },
  focusedVendor: { type: String, default: "" },
  vendorLabels: { type: Object, required: true },
  allArchiveEvents: { type: Array, required: true },
  isDark: { type: Boolean, default: false },
});

const emit = defineEmits(["update:heatmapFilter"]);

const weekdayLabels = computed(() =>
  ["zh-CN", "zh-TW"].includes(props.locale)
    ? ["一", "二", "三", "四", "五", "六", "日"]
    : props.copy.heatmapWeekdays,
);

const vendorFilterOptions = computed(() => [
  { value: "all", label: props.copy.allVendors },
  { value: "antigravity", label: "Antigravity" },
  { value: "openai", label: "ChatGPT" },
  { value: "claude", label: "Claude" },
  { value: "grok", label: "Grok" },
]);

const archiveVendorFilter = ref(props.focusedVendor || "all");
const archiveKindFilter = ref("all");
const searchQuery = ref("");
const archiveKindOptions = ["all", "full_reset", "banked_reset", "promo_credits", "policy", "community_reset"];

watch(
  () => props.focusedVendor,
  (val) => {
    archiveVendorFilter.value = val || "all";
  },
);

const heatmapCells = computed(() => {
  const days = props.heatmap?.days || [];
  if (props.heatmapFilter === "all") return days;
  return days.map((cell) => {
    if (cell.isFuture) return cell;
    const filtered = (cell.events || []).filter((e) => e.vendor === props.heatmapFilter);
    const resetEvents = filtered.filter((e) => e.kind !== "policy" && e.kind !== "promo_credits");
    const hasPromo = filtered.some((e) => e.kind === "promo_credits");
    const hasPolicy = filtered.some((e) => e.kind === "policy");
    const intensity =
      resetEvents.length >= 2
        ? "multi"
        : resetEvents.length === 1
          ? resetEvents[0].kind
          : hasPromo
            ? "promo_credits"
            : hasPolicy
              ? "policy"
              : "none";
    return { ...cell, events: filtered, intensity };
  });
});

const monthHeaders = computed(() => {
  const days = heatmapCells.value;
  const cols = [];
  for (let i = 0; i < days.length; i += 7) {
    cols.push(days[i]?.monthLabel || "");
  }
  return cols;
});

const heatmapPanelRef = ref(null);
const selectedHeatmapDay = ref("");
const hoveredDay = ref(null);
const pinnedDay = ref(null);
const isTouchDevice = ref(false);
const tooltipPos = ref({ x: 0, y: 0, visible: false });

const activeDay = computed(() => {
  const days = heatmapCells.value;
  return (
    days.find((d) => d.date === selectedHeatmapDay.value) ||
    [...days].reverse().find((d) => !d.isFuture && d.events.length) ||
    days.find((d) => d.isToday) ||
    { date: props.heatmap?.todayKey || "", isToday: true, events: [] }
  );
});

const tooltipDay = computed(() => pinnedDay.value || hoveredDay.value);
const tooltipStyle = computed(() => {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vh = typeof window !== "undefined" ? window.innerHeight : 900;
  const panelRect = heatmapPanelRef.value?.getBoundingClientRect?.();
  const minLeft = Math.max(12, panelRect ? Math.round(panelRect.left + 8) : 12);
  const maxRight = Math.min(vw - 12, panelRect ? Math.round(panelRect.right - 8) : vw - 12);
  const boxW = Math.min(356, Math.max(240, maxRight - minLeft));
  const flipLeft = tooltipPos.value.x + 14 + boxW > maxRight;
  const rawLeft = flipLeft ? tooltipPos.value.x - 14 - boxW : tooltipPos.value.x + 14;
  const left = Math.max(minLeft, Math.min(rawLeft, maxRight - boxW));
  const placeAbove = tooltipPos.value.y + 240 > vh && tooltipPos.value.y > 220;
  const top = placeAbove ? Math.max(12, tooltipPos.value.y - 14) : Math.min(vh - 18, tooltipPos.value.y + 18);
  return {
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
    maxWidth: `${boxW}px`,
    transform: placeAbove ? "translateY(-100%)" : "none",
  };
});

function syncPointerMode() {
  if (typeof window === "undefined" || !window.matchMedia) return;
  isTouchDevice.value = window.matchMedia("(max-width: 768px), (hover: none) and (pointer: coarse)").matches;
}

onMounted(() => {
  syncPointerMode();
  window.addEventListener("resize", syncPointerMode);
});
onBeforeUnmount(() => {
  if (typeof window !== "undefined") window.removeEventListener("resize", syncPointerMode);
});

function positionFromEvent(event) {
  if (!event) return;
  if (typeof event.clientX === "number" && (event.clientX > 0 || event.clientY > 0)) {
    tooltipPos.value = { x: event.clientX, y: event.clientY, visible: true };
    return;
  }
  const rect = event.currentTarget?.getBoundingClientRect?.();
  if (rect) {
    tooltipPos.value = { x: rect.left + rect.width / 2, y: rect.bottom, visible: true };
  }
}

function onCellHover(cell, event) {
  if (isTouchDevice.value || cell.isFuture) return;
  hoveredDay.value = cell;
  if (!pinnedDay.value) positionFromEvent(event);
}
function onCellMove(event) {
  if (isTouchDevice.value || pinnedDay.value || !hoveredDay.value) return;
  positionFromEvent(event);
}
function onCellLeave() {
  if (pinnedDay.value) return;
  hoveredDay.value = null;
  tooltipPos.value.visible = false;
}
function onCellClick(cell, event) {
  if (cell.isFuture) return;
  if (isTouchDevice.value) {
    selectedHeatmapDay.value = cell.date;
    return;
  }
  if (pinnedDay.value?.date === cell.date) {
    pinnedDay.value = null;
    selectedHeatmapDay.value = "";
    tooltipPos.value.visible = false;
    return;
  }
  pinnedDay.value = cell;
  selectedHeatmapDay.value = cell.date;
  positionFromEvent(event);
}
function clearTooltipPin() {
  pinnedDay.value = null;
  hoveredDay.value = null;
  selectedHeatmapDay.value = "";
  tooltipPos.value.visible = false;
}

const filteredPools = computed(() =>
  getLocalizedModelPools(props.locale, props.focusedVendor),
);
const promoGuides = computed(() =>
  getLocalizedPromoGuide(props.locale, props.focusedVendor),
);

const filteredArchiveRows = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  return props.allArchiveEvents.filter((ev) => {
    if (archiveVendorFilter.value !== "all" && ev.vendor !== archiveVendorFilter.value) return false;
    if (archiveKindFilter.value !== "all" && ev.kind !== archiveKindFilter.value) return false;
    if (q && !`${ev.title} ${ev.scope} ${ev.vendor}`.toLowerCase().includes(q)) return false;
    return true;
  });
});

const formatShortDate = (iso) => {
  const ts = Date.parse(String(iso || ""));
  if (!Number.isFinite(ts)) return "--";
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
</script>

<style scoped>
.qr-history-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.qr-heatmap-mobile-bar {
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.04);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.qr-pools-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
}

.qr-pool-card {
  padding: 13px;
  border-radius: 12px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.025);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.qr-pool-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qr-pool-card__brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
}

.qr-pool-card__head code {
  font-size: 10.5px;
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(128, 128, 128, 0.1);
  color: var(--qr-text-3);
}

.qr-pool-rules {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.qr-pool-rule {
  padding: 8px 10px;
  border-radius: 9px;
  border-left: 3px solid var(--qr-border);
  background: var(--qr-card-bg);
}

.qr-pool-rule.is-primary { border-left-color: #ea444d; }
.qr-pool-rule.is-secondary { border-left-color: var(--ai-vendor-grok, #18181b); }
.qr-pool-rule.is-note { border-left-color: #d97706; }

.qr-promo-strip { margin-top: 12px; }
.qr-promo-card { display: flex; flex-direction: column; gap: 6px; }
.qr-promo-flag {
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  background: rgba(128, 128, 128, 0.12);
  color: var(--qr-text-3);
}
.qr-promo-flag.is-live { background: rgba(217, 119, 6, 0.14); color: #b45309; }
.qr-promo-title { font-size: 12.5px; font-weight: 700; color: var(--qr-text); text-decoration: none; }
.qr-promo-title:hover { text-decoration: underline; }
.qr-promo-detail { margin: 0; font-size: 11.5px; line-height: 1.5; color: var(--qr-text-2); }

.qr-pool-rule strong {
  display: block;
  font-size: 12px;
  margin-bottom: 2px;
}

.qr-pool-rule p {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--qr-text-2);
}

.qr-search-input {
  min-width: 190px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--qr-border);
  background: var(--qr-bg);
  color: var(--qr-text);
  font-size: 12px;
}

.qr-expiry-tag {
  padding: 1px 7px;
  border-radius: 999px;
  background: rgba(217, 119, 6, 0.14);
  color: #b45309;
  font-size: 10.5px;
  font-weight: 700;
}

.qr-dot.is-promo_credits,
.qr-heatmap-cell.is-promo_credits {
  background: #d97706;
}

.qr-kind-badge.is-promo_credits {
  background: rgba(217, 119, 6, 0.16);
  color: #b45309;
}

.qr-filter-pill.is-vendor-grok.is-active {
  background: rgba(24, 24, 27, 0.08);
  border-color: rgba(24, 24, 27, 0.3);
  color: #18181b;
}

.qr-history-stack.is-dark .qr-filter-pill.is-vendor-grok.is-active {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.3);
  color: #f4f4f5;
}

.qr-history-stack.is-dark .qr-promo-flag.is-live,
.qr-history-stack.is-dark .qr-expiry-tag,
.qr-history-stack.is-dark .qr-kind-badge.is-promo_credits {
  color: #fcd34d;
  background: rgba(245, 158, 11, 0.18);
}
</style>
