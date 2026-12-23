<template>
  <div class="qr-tools-stack" :class="{ 'is-dark': isDark }">
    <!-- Top Twin Interactive Calculators -->
    <div class="qr-calc-grid">
      <!-- 1. 5-Hour Rolling Window Recovery Calculator -->
      <section class="qr-panel" :aria-label="copy.calc5hTitle">
        <header class="qr-panel__head">
          <div>
            <h2>{{ copy.calc5hTitle }}</h2>
            <p class="qr-panel__sub">{{ copy.calc5hDesc }}</p>
          </div>
        </header>

        <div class="qr-vendor-seg" role="tablist">
          <button
            v-for="v in fiveHourVendorOptions"
            :key="v.id"
            type="button"
            class="qr-filter-pill"
            :class="[`is-vendor-${v.id}`, { 'is-active': fiveHourVendor === v.id }]"
            @click="fiveHourVendor = v.id"
          >
            {{ v.name }}
          </button>
        </div>

        <div class="qr-mode-toggle">
          <button
            type="button"
            class="qr-mode-btn"
            :class="{ 'is-active': fiveHourMode === 'start' }"
            @click="fiveHourMode = 'start'"
          >
            {{ copy.calc5hModeStart }}
          </button>
          <button
            type="button"
            class="qr-mode-btn"
            :class="{ 'is-active': fiveHourMode === 'remaining' }"
            @click="fiveHourMode = 'remaining'"
          >
            {{ copy.calc5hModeRemaining }}
          </button>
        </div>

        <div v-if="fiveHourMode === 'start'" class="qr-field-row">
          <label class="qr-field">
            <span>{{ copy.calc5hStartInput }}</span>
            <input v-model="fiveHourStartInput" type="datetime-local" class="qr-input" />
          </label>
        </div>
        <div v-else class="qr-field-pair">
          <label class="qr-field">
            <span>{{ copy.calc5hRemHours }}</span>
            <input v-model.number="remHours" type="number" min="0" max="5" class="qr-input" />
          </label>
          <label class="qr-field">
            <span>{{ copy.calc5hRemMins }}</span>
            <input v-model.number="remMins" type="number" min="0" max="59" class="qr-input" />
          </label>
        </div>

        <div v-if="fiveHourResult.valid" class="qr-calc-output">
          <div class="qr-calc-output__main">
            <div>
              <small>{{ copy.calc5hUnlockAt }}</small>
              <strong>{{ formatLocalDateTime(fiveHourResult.resetAtIso) }}</strong>
            </div>
            <span class="qr-calc-countdown">{{ formatClockMs(fiveHourResult.remainingMs) }}</span>
          </div>
          <div class="qr-progress-track">
            <div
              class="qr-progress-fill"
              :class="`is-${fiveHourVendor}`"
              :style="{ width: `${fiveHourResult.progressPct}%` }"
            />
          </div>
          <div class="qr-calc-output__foot">
            <span>{{ copy.calc5hElapsed }}: {{ fiveHourResult.progressPct }}%</span>
            <div class="qr-calc-actions">
              <button type="button" class="qr-mini-btn is-primary" @click="pinFiveHourToSlots">
                {{ pinnedToast ? copy.calc5hPinnedToast : copy.calc5hPinBtn }}
              </button>
              <button type="button" class="qr-mini-btn" @click="downloadFiveHourIcs">
                {{ copy.calc5hIcsBtn }}
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. Weekly Quota Consumption Planner -->
      <section class="qr-panel" :aria-label="copy.weeklyTitle">
        <header class="qr-panel__head">
          <div>
            <h2>{{ copy.weeklyTitle }}</h2>
            <p class="qr-panel__sub">{{ copy.weeklyDesc }}</p>
          </div>
        </header>

        <div class="qr-field-pair">
          <label class="qr-field">
            <span>{{ copy.weeklyVendorLabel }}</span>
            <select v-model="weeklyVendor" class="qr-input">
              <option v-for="pool in modelPools" :key="pool.id" :value="pool.id">
                {{ pool.brandName }}
              </option>
            </select>
          </label>
          <label class="qr-field">
            <span>&nbsp;</span>
            <select v-model="weeklyTierId" class="qr-input">
              <option v-for="tier in currentWeeklyTiers" :key="tier.id" :value="tier.id">
                {{ tier.label }}
              </option>
            </select>
          </label>
        </div>

        <div class="qr-field-row">
          <label class="qr-field">
            <span>{{ copy.weeklyUsedLabel }}: <strong>{{ weeklyUsedPct }}%</strong></span>
            <input v-model.number="weeklyUsedPct" type="range" min="0" max="100" step="1" class="qr-range" />
          </label>
        </div>

        <div class="qr-field-row">
          <label class="qr-field">
            <span>{{ copy.weeklyResetLabel }}</span>
            <input v-model="weeklyResetInput" type="datetime-local" class="qr-input" />
          </label>
        </div>

        <div v-if="weeklyPlan.valid" class="qr-weekly-metrics">
          <div class="qr-weekly-stat">
            <small>{{ copy.weeklyRemainingQuota }}</small>
            <strong>{{ weeklyPlan.remainingPct }}%</strong>
          </div>
          <div class="qr-weekly-stat">
            <small>{{ copy.weeklyDailyBudget }}</small>
            <strong>{{ weeklyPlan.safeDailyBudgetPct }}% / {{ copy.daysUnit }}</strong>
            <span>{{ copy.weeklyBaselineNote }}</span>
          </div>
          <div class="qr-weekly-stat">
            <small>{{ copy.weeklyProjectedTotal }}</small>
            <div class="qr-pace-row">
              <strong>{{ weeklyPlan.projectedCycleTotalPct }}%</strong>
              <span class="qr-pace-pill" :class="`is-${weeklyPlan.paceRating}`">
                {{ copy.weeklyPaceLabels[weeklyPlan.paceRating] }}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>

    <!-- 3. 24h / 48h Empirical Reset Probability & Cadence Comparison -->
    <section class="qr-panel" :aria-label="copy.forecastTitle">
      <header class="qr-panel__head">
        <div>
          <h2>{{ copy.forecastTitle }}</h2>
          <p class="qr-panel__sub">{{ forecastDisclaimer }}</p>
        </div>
      </header>

      <div class="qr-forecast-grid">
        <article
          v-for="card in visibleCards"
          :key="card.id"
          class="qr-forecast-card"
          :class="`is-vendor-${card.id}`"
        >
          <div class="qr-forecast-card__head">
            <span class="qr-forecast-brand" :class="`is-vendor-${card.id}`">
              <AiVendorBrandMark :vendor="card.id" :size="16" />
              <span class="qr-vendor-ink" :class="[`is-vendor-${card.id}`, { 'qr-antigravity-ink': card.id === 'antigravity', 'qr-grok-ink': card.id === 'grok' }]">{{ card.brandTitle }}</span>
            </span>
            <span class="qr-outlook-score" :class="`is-${card.outlook?.level || 'calm'}`">
              {{ card.outlook?.score || 0 }}/100
            </span>
          </div>

          <div class="qr-prob-pair">
            <div class="qr-prob-box">
              <small>{{ copy.forecastProb24 }}</small>
              <strong>{{ card.outlook?.prob24h ?? 0 }}%</strong>
              <span>{{ formatRange(card.outlook?.prob24hRange) }}</span>
            </div>
            <div class="qr-prob-box">
              <small>{{ copy.forecastProb48 }}</small>
              <strong>{{ card.outlook?.prob48h ?? 0 }}%</strong>
              <span>{{ formatRange(card.outlook?.prob48hRange) }}</span>
            </div>
          </div>

          <div v-if="card.outlook?.peakHoursUtc?.length" class="qr-peak-hours">
            <small>{{ copy.forecastPeakHours }}:</small>
            <span>{{ formatLocalPeakHours(card.outlook.peakHoursUtc) }}</span>
          </div>

          <ul class="qr-outlook-factors">
            <li v-for="(f, idx) in card.outlook?.factors || []" :key="idx" :class="`is-${f.tone}`">
              {{ f.text }}
            </li>
          </ul>
        </article>
      </div>

      <!-- Elapsed Wait vs Historical Mean + 7-Month Cadence -->
      <div class="qr-cadence-split">
        <div class="qr-cadence-block">
          <h3>{{ copy.forecastWaitBarTitle }}</h3>
          <div class="qr-wait-list">
            <div v-for="card in visibleCards" :key="`wait-${card.id}`" class="qr-wait-row">
              <div class="qr-wait-row__head">
                <span class="qr-wait-vendor" :class="`is-vendor-${card.id}`">
                  <span class="qr-vendor-ink" :class="[`is-vendor-${card.id}`, { 'qr-antigravity-ink': card.id === 'antigravity', 'qr-grok-ink': card.id === 'grok' }]">{{ card.brandTitle }}</span>
                </span>
                <span class="qr-wait-nums">
                  <strong>{{ card.cadence.daysSinceLastReset ?? "-" }}{{ copy.daysUnit }}</strong>
                  / {{ copy.forecastMedianGap }} {{ card.cadence.medianGapDays ?? card.cadence.avgGapDays ?? "-" }}{{ copy.daysUnit }}
                  · max {{ card.cadence.longestDroughtDays ?? "-" }}{{ copy.daysUnit }}
                </span>
              </div>
              <div class="qr-wait-track">
                <div
                  class="qr-wait-fill"
                  :class="`is-${card.id}`"
                  :style="{ width: `${waitFillPct(card)}%` }"
                />
              </div>
            </div>
          </div>
        </div>

        <div class="qr-cadence-block">
          <h3>{{ copy.forecastMonthlyTitle }}</h3>
          <div class="qr-monthly-bars">
            <div v-for="m in monthlyCharts.months" :key="m.month" class="qr-month-col">
              <div class="qr-month-stacks">
                <div
                  v-for="vId in visibleVendorIds"
                  :key="vId"
                  class="qr-bar"
                  :class="`is-${barClassForVendor(vId)}`"
                  :style="{ height: barHeight(m[vId]) }"
                  :title="`${vId}: ${m[vId]}`"
                />
              </div>
              <span class="qr-month-label">{{ m.label }}</span>
            </div>
          </div>
          <div class="qr-monthly-legend">
            <span v-for="v in visibleCards" :key="`leg-${v.id}`">
              <i class="qr-dot" :class="`is-${barClassForVendor(v.id)}`" />
              <span class="qr-vendor-ink" :class="`is-vendor-${v.id}`">
                <span :class="{ 'qr-antigravity-ink': v.id === 'antigravity', 'qr-grok-ink': v.id === 'grok' }">{{ v.brandTitle }}</span>
              </span>
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- 4. Personal Multi-Vendor Countdowns -->
    <section class="qr-panel" :aria-label="copy.personalTitle">
      <header class="qr-panel__head">
        <div>
          <h2>{{ copy.personalTitle }}</h2>
          <p class="qr-panel__sub">{{ copy.personalDesc }}</p>
        </div>
      </header>
      <div class="qr-personal-grid">
        <div v-for="slot in visibleSlots" :key="slot.key" class="qr-personal-slot">
          <div class="qr-personal-slot__top">
            <label :for="`slot-${slot.key}`">{{ slot.label }}</label>
            <span v-if="slot.countdownText" class="qr-personal-cd" :class="{ 'is-expired': slot.expired }">
              {{ slot.countdownText }}
            </span>
          </div>
          <div class="qr-personal-slot__inputs">
            <input
              :id="`slot-${slot.key}`"
              type="datetime-local"
              :value="slot.value"
              @input="emit('update-slot', slot.key, $event.target.value)"
            />
            <button type="button" class="qr-mini-btn" @click="emit('set-slot-now', slot.key)">
              {{ copy.personalNow }}
            </button>
            <button v-if="slot.value" type="button" class="qr-mini-btn" @click="emit('clear-slot', slot.key)">
              {{ copy.personalClear }}
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, ref, watch } from "vue";
import AiVendorBrandMark from "@/components/AiVendorBrandMark.vue";
import { AI_QUOTA_MODEL_POOLS, getLocalizedModelPools } from "@/config/ai-quota-models.mjs";
import {
  buildSingleWindowIcs,
  calculateFiveHourWindow,
  calculateWeeklyQuotaPlan,
} from "@/utils/aiQuotaCalculators.mjs";

const props = defineProps({
  copy: { type: Object, required: true },
  locale: { type: String, required: true },
  vendorCards: { type: Array, required: true },
  focusedVendor: { type: String, default: "" },
  isDark: { type: Boolean, default: false },
  monthlyCharts: { type: Object, required: true },
  personalSlots: { type: Array, required: true },
  nowMs: { type: Number, required: true },
});

const emit = defineEmits(["pin-window", "update-slot", "set-slot-now", "clear-slot"]);

const toLocalDatetimeInput = (ms) => {
  const d = new Date(ms);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const fiveHourVendorOptions = computed(() => [
  { id: "claude", name: "Claude" },
  { id: "openai", name: "ChatGPT" },
  { id: "antigravity", name: "Antigravity" },
  { id: "grok", name: "Grok" },
]);

const fiveHourVendor = ref(props.focusedVendor || "claude");
const fiveHourMode = ref("start");
const fiveHourStartInput = ref(toLocalDatetimeInput(Date.now() - 90 * 60_000));
const remHours = ref(3);
const remMins = ref(30);
const pinnedToast = ref(false);

const weeklyVendor = ref(props.focusedVendor || "claude");
const weeklyUsedPct = ref(42);
const weeklyResetInput = ref(toLocalDatetimeInput(Date.now() + 3.5 * 86400_000));

watch(
  () => props.focusedVendor,
  (val) => {
    if (val) {
      fiveHourVendor.value = val;
      weeklyVendor.value = val;
    }
  },
);

const modelPools = computed(() => getLocalizedModelPools(props.locale));
const currentWeeklyTiers = computed(
  () => modelPools.value.find((m) => m.id === weeklyVendor.value)?.tiers || [],
);
const weeklyTierId = ref("");
watch(
  currentWeeklyTiers,
  (tiers) => {
    if (!tiers.some((t) => t.id === weeklyTierId.value)) {
      weeklyTierId.value = tiers[0]?.id || "";
    }
  },
  { immediate: true },
);

const fiveHourResult = computed(() =>
  calculateFiveHourWindow({
    mode: fiveHourMode.value,
    startIso: fiveHourStartInput.value ? new Date(fiveHourStartInput.value).toISOString() : "",
    remainingMinutes: Number(remHours.value || 0) * 60 + Number(remMins.value || 0),
    now: props.nowMs,
  }),
);

const currentTierCycleDays = computed(() => {
  const tier = currentWeeklyTiers.value.find((t) => t.id === weeklyTierId.value);
  return tier?.weeklyDays || 7;
});

const weeklyPlan = computed(() =>
  calculateWeeklyQuotaPlan({
    usedPct: weeklyUsedPct.value,
    nextResetIso: weeklyResetInput.value ? new Date(weeklyResetInput.value).toISOString() : "",
    cycleDays: currentTierCycleDays.value,
    now: props.nowMs,
  }),
);

const visibleCards = computed(() =>
  props.focusedVendor
    ? props.vendorCards.filter((c) => c.id === props.focusedVendor)
    : props.vendorCards,
);
const visibleVendorIds = computed(() => visibleCards.value.map((c) => c.id));
const visibleSlots = computed(() =>
  props.focusedVendor
    ? props.personalSlots.filter((s) => s.vendor === props.focusedVendor)
    : props.personalSlots,
);
const forecastDisclaimer = computed(
  () => visibleCards.value[0]?.outlook?.methodology || "",
);

const formatLocalDateTime = (iso) => {
  const ts = Date.parse(String(iso || ""));
  if (!Number.isFinite(ts)) return "--";
  return new Intl.DateTimeFormat(props.locale === "en" ? "en-US" : "zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(ts));
};

const formatClockMs = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
};

const formatRange = (range) => {
  if (!Array.isArray(range) || range.length < 2) return "--";
  return props.copy.forecastRangeTpl
    .replace("{low}", String(range[0]))
    .replace("{high}", String(range[1]));
};

const formatLocalPeakHours = (hoursUtc) => {
  const offsetHours = -new Date(props.nowMs).getTimezoneOffset() / 60;
  return hoursUtc
    .map((item) => {
      const localHour = ((Number(item.hour) + offsetHours) % 24 + 24) % 24;
      const pad = (n) => String(Math.floor(n)).padStart(2, "0");
      return `${pad(localHour)}:00`;
    })
    .join(" / ");
};

const waitFillPct = (card) => {
  const cur = Number(card.cadence.daysSinceLastReset ?? 0);
  const maxRef = Math.max(cur, Number(card.cadence.longestDroughtDays || card.cadence.avgGapDays || 10), 1);
  return Math.min(100, Math.max(6, Math.round((cur / maxRef) * 100)));
};

const barClassForVendor = (id) =>
  ({ antigravity: "ag", openai: "oai", claude: "cld", grok: "grok" }[id] || "oai");

const barHeight = (count) => `${Math.max(count > 0 ? 8 : 2, Math.round((count / (props.monthlyCharts.max || 1)) * 56))}px`;

function pinFiveHourToSlots() {
  if (!fiveHourResult.value.valid) return;
  const targetSlotPrefix =
    fiveHourVendor.value === "openai"
      ? "codex"
      : fiveHourVendor.value === "antigravity"
        ? "ag"
        : fiveHourVendor.value;
  emit("pin-window", {
    vendor: fiveHourVendor.value,
    slotKeyPrefix: targetSlotPrefix,
    startAtLocal: toLocalDatetimeInput(Date.parse(fiveHourResult.value.startAtIso)),
  });
  pinnedToast.value = true;
  setTimeout(() => {
    pinnedToast.value = false;
  }, 2400);
}

function downloadFiveHourIcs() {
  if (!fiveHourResult.value.valid || typeof document === "undefined") return;
  const vendorTitle = AI_QUOTA_MODEL_POOLS[fiveHourVendor.value]?.brandName || fiveHourVendor.value;
  const content = buildSingleWindowIcs({
    uid: `wuaihot-5h-${fiveHourVendor.value}-${Date.now()}`,
    title: `${vendorTitle} 5h Rolling Quota Reset`,
    resetAtIso: fiveHourResult.value.resetAtIso,
  });
  if (!content) return;
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${fiveHourVendor.value}-5h-reset.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
</script>

<style scoped>
.qr-tools-stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.qr-calc-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.qr-vendor-seg,
.qr-mode-toggle {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.qr-mode-btn {
  padding: 4px 11px;
  border-radius: 8px;
  border: 1px solid var(--qr-border);
  background: transparent;
  color: var(--qr-text-2);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.qr-mode-btn.is-active {
  border-color: var(--qr-primary);
  background: color-mix(in srgb, var(--qr-primary) 11%, transparent);
  color: var(--qr-primary);
}

.qr-field-row,
.qr-field-pair {
  display: grid;
  gap: 10px;
}

.qr-field-pair {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.qr-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--qr-text-2);
}

.qr-input {
  width: 100%;
  box-sizing: border-box;
  padding: 6px 9px;
  border-radius: 8px;
  border: 1px solid var(--qr-border);
  background: var(--qr-bg);
  color: var(--qr-text);
  font-size: 12.5px;
}

.qr-range {
  width: 100%;
  accent-color: var(--qr-primary);
}

.qr-calc-output {
  padding: 11px 12px;
  border-radius: 11px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.04);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.qr-calc-output__main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.qr-calc-output__main small {
  display: block;
  font-size: 11px;
  color: var(--qr-text-3);
}

.qr-calc-output__main strong {
  font-size: 15px;
  font-weight: 800;
}

.qr-calc-countdown {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 16px;
  font-weight: 800;
  color: var(--qr-primary);
}

.qr-progress-track {
  height: 7px;
  border-radius: 999px;
  background: rgba(128, 128, 128, 0.14);
  overflow: hidden;
}

.qr-progress-fill {
  height: 100%;
  border-radius: inherit;
  transition: width 0.25s ease;
}

.qr-progress-fill.is-antigravity { background: var(--ai-vendor-antigravity-gradient); }
.qr-progress-fill.is-openai { background: #10a37f; }
.qr-progress-fill.is-claude { background: #d97757; }
.qr-progress-fill.is-grok { background: var(--ai-vendor-grok-gradient); }

.qr-calc-output__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 11.5px;
  color: var(--qr-text-3);
}

.qr-calc-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.qr-mini-btn.is-primary {
  border-color: var(--qr-primary);
  color: var(--qr-primary);
  font-weight: 700;
}

.qr-weekly-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.qr-weekly-stat {
  padding: 9px 10px;
  border-radius: 10px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.03);
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.qr-weekly-stat small {
  font-size: 11px;
  color: var(--qr-text-3);
}

.qr-weekly-stat strong {
  font-size: 14.5px;
  font-weight: 800;
}

.qr-weekly-stat > span {
  font-size: 10.5px;
  color: var(--qr-text-3);
}

.qr-pace-row {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.qr-pace-pill {
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
}

.qr-pace-pill.is-surplus { background: rgba(16, 163, 127, 0.14); color: #0e8a6b; }
.qr-pace-pill.is-on-track { background: rgba(59, 130, 246, 0.14); color: #2563eb; }
.qr-pace-pill.is-fast-burn { background: rgba(245, 158, 11, 0.16); color: #b45309; }
.qr-tools-stack.is-dark .qr-pace-pill.is-surplus { color: #34d399; }
.qr-tools-stack.is-dark .qr-pace-pill.is-on-track { color: #7cacf8; }
.qr-tools-stack.is-dark .qr-pace-pill.is-fast-burn { color: #fbbf24; }

.qr-forecast-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 10px;
}

.qr-forecast-card {
  padding: 12px;
  border-radius: 12px;
  border: 1px solid var(--qr-border);
  background: rgba(128, 128, 128, 0.025);
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.qr-forecast-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.qr-forecast-brand {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13.5px;
  font-weight: 800;
}

.qr-prob-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.qr-prob-box {
  padding: 7px 9px;
  border-radius: 9px;
  border: 1px solid var(--qr-border);
  background: var(--qr-card-bg);
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.qr-prob-box small {
  font-size: 10.5px;
  color: var(--qr-text-3);
}

.qr-prob-box strong {
  font-size: 17px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}

.qr-prob-box span {
  font-size: 10.5px;
  color: var(--qr-text-3);
}

.qr-peak-hours {
  font-size: 11.5px;
  color: var(--qr-text-2);
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.qr-peak-hours small { color: var(--qr-text-3); }

.qr-cadence-split {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  padding-top: 8px;
  border-top: 1px dashed var(--qr-border);
}

.qr-cadence-block h3 {
  margin: 0 0 8px;
  font-size: 12.5px;
  font-weight: 750;
  color: var(--qr-text-2);
}

@media (max-width: 900px) {
  .qr-calc-grid,
  .qr-cadence-split,
  .qr-weekly-metrics {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
