<template>
  <div
    class="floating-refresh-wrap"
    :class="{
      'is-active': autoActive,
      'is-route-paused': isRoutePaused,
      'is-warning': isWarning,
      'is-imminent': isImminent,
      'is-spinning': isSpinning,
      'is-no-transition': skipTransition,
      'is-dark': isDark,
    }"
  >
    <n-float-button
      class="floating-refresh-btn"
      position="relative"
      :width="44"
      :height="44"
      :aria-pressed="autoActive"
      :aria-label="tooltipText"
      @click="handleClick"
    >
      <span
        v-if="autoActive"
        class="floating-refresh-dial"
        aria-hidden="true"
      >
        <svg class="floating-refresh-dial__svg" viewBox="0 0 44 44">
          <line
            v-for="tick in dialTicks"
            :key="tick.index"
            class="floating-refresh-dial__tick"
            :class="[
              `is-${tick.state}`,
              { 'is-major': tick.isMajor },
            ]"
            :x1="tick.x1"
            :y1="tick.y1"
            :x2="tick.x2"
            :y2="tick.y2"
            :style="tick.style"
          />
        </svg>
      </span>
      <span
        ref="iconSpinRef"
        class="floating-refresh-icon-wrap"
        @animationstart="applySpinPlaybackRate"
      >
        <svg
          class="floating-refresh-icon"
          width="16"
          height="16"
          viewBox="0 0 14 14"
          fill="none"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M-0.00143391 7.05484C-0.00755652 6.21013 0.896506 5.73034 1.58452 6.11726L1.66002 6.16384L3.44525 7.36671C4.39463 8.00634 3.80392 9.46371 2.71269 9.30978L2.62062 9.29317L2.5483 9.27731C3.1705 10.4926 4.28482 11.449 5.70586 11.8298C7.93973 12.4284 10.2282 11.4152 11.3315 9.50077C11.6072 9.02224 12.2187 8.85791 12.6972 9.13364C13.1757 9.40944 13.3401 10.0208 13.0643 10.4994C11.5202 13.1788 8.31886 14.6005 5.1882 13.7617C2.38506 13.0106 0.439516 10.6612 0.0645356 7.96044C0.0231556 7.66237 0.000862228 7.35997 -0.00143391 7.05484ZM0.935896 3.50077C2.48006 0.821487 5.68126 -0.600118 8.81186 0.238713C11.615 0.989813 13.5605 3.33913 13.9355 6.03997C13.9769 6.33804 13.9992 6.64044 14.0015 6.94551C14.0076 7.79022 13.1035 8.27 12.4156 7.88315L12.3401 7.83657L10.5547 6.63364C9.60537 5.99401 10.196 4.53671 11.2872 4.69054L11.3793 4.70714L11.4517 4.72303C10.8295 3.50777 9.7152 2.55132 8.2942 2.17057C6.0604 1.57202 3.77198 2.58517 2.6687 4.49945C2.39292 4.97795 1.78146 5.14229 1.30296 4.86651C0.824456 4.59073 0.660116 3.97927 0.935896 3.50077Z"
            fill="currentColor"
          />
        </svg>
      </span>
    </n-float-button>

    <Transition name="countdown-pill">
      <button
        v-if="isWarning"
        type="button"
        class="floating-refresh-countdown-pill"
        :class="{ 'is-imminent': isImminent }"
        :aria-label="warningPillAriaLabel"
        @click.stop="toggleAutoRefresh"
      >
        <span class="floating-refresh-countdown-pill__dot" aria-hidden="true" />
        <span class="floating-refresh-countdown-pill__lead">
          <strong class="floating-refresh-countdown-pill__num">{{ remainSeconds }}</strong>{{ warningCopy.suffix }}
        </span>
        <span class="floating-refresh-countdown-pill__sep" aria-hidden="true">·</span>
        <span class="floating-refresh-countdown-pill__cta">{{ warningCopy.pause }}</span>
      </button>
    </Transition>

    <span v-if="!isWarning" class="floating-refresh-tip" role="tooltip">
      <span class="floating-refresh-tip__title">{{ tooltipLines.title }}</span>
      <span v-if="tooltipLines.sub" class="floating-refresh-tip__sub">{{ tooltipLines.sub }}</span>
    </span>
  </div>
</template>

<script setup>
import { useOsTheme } from "naive-ui";
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";
import { mainStore } from "@/store";
import { DATA_REFRESH_EVENT, requestDataRefresh } from "@/utils/dataRefresh";

const DOUBLE_CLICK_WINDOW_MS = 240;
const WARNING_WINDOW_SECONDS = 10;
const IMMINENT_WINDOW_SECONDS = 5;
const TICK_COUNT = 24;

// Precompute 24 precision radial watch-dial ticks around the 44x44 circle (0deg = 12 o'clock, clockwise).
const BASE_TICKS = Object.freeze(
  Array.from({ length: TICK_COUNT }, (_, index) => {
    const isMajor = index % 6 === 0;
    const angleRad = ((index * (360 / TICK_COUNT) - 90) * Math.PI) / 180;
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    const rOuter = isMajor ? 20.6 : 20.4;
    const rInner = isMajor ? 16.7 : 17.7;
    return {
      index,
      isMajor,
      x1: (22 + rInner * cos).toFixed(2),
      y1: (22 + rInner * sin).toFixed(2),
      x2: (22 + rOuter * cos).toFixed(2),
      y2: (22 + rOuter * sin).toFixed(2),
    };
  }),
);

const store = mainStore();
const router = useRouter();
const osTheme = useOsTheme();
const { t, locale } = useI18n({ useScope: "global" });

// Remaining ratio: 1 = all 24 ticks lit, depletes counter-clockwise back to 12 o'clock.
const remainRatio = ref(1);
const remainSeconds = ref(null);
const skipTransition = ref(false);
const isSpinning = ref(false);
const iconSpinRef = ref(null);
let tickTimer = null;
let spinTimer = null;
let clickTimer = null;
let prevRemainRatio = 1;

const isDark = computed(() =>
  store.siteThemeAuto
    ? osTheme.value === "dark"
    : store.siteTheme === "dark",
);

const autoActive = computed(
  () => store.autoRefreshEnabled && !store.autoRefreshPaused,
);
const isSettingPage = computed(() =>
  ["setting", "setting-locale"].includes(String(router.currentRoute.value?.name || "")),
);
const isRoutePaused = computed(
  () =>
    Boolean(store.autoRefreshRoutePaused) ||
    (typeof window !== "undefined" && Boolean(window.$autoRefreshPausedByRoute)),
);
const isWarning = computed(
  () =>
    autoActive.value &&
    !isRoutePaused.value &&
    remainSeconds.value !== null &&
    remainSeconds.value > 0 &&
    remainSeconds.value <= WARNING_WINDOW_SECONDS,
);
const isImminent = computed(
  () =>
    isWarning.value &&
    remainSeconds.value !== null &&
    remainSeconds.value <= IMMINENT_WINDOW_SECONDS,
);

const clampedRemain = computed(() => Math.min(1, Math.max(0, remainRatio.value)));

const dialTicks = computed(() => {
  const litExact = clampedRemain.value * TICK_COUNT;
  const fullLit = Math.floor(litExact);
  const partial = litExact - fullLit;
  // Keep at least the 12-o'clock anchor tick dimly visible while countdown > 0
  const hasRemainder = litExact > 0;
  return BASE_TICKS.map((tick) => {
    if (tick.index < fullLit) {
      const isLead = partial < 0.04 && tick.index === fullLit - 1;
      return {
        ...tick,
        state: isLead ? "head" : "lit",
        style: undefined,
      };
    }
    if (hasRemainder && tick.index === fullLit) {
      const opacity = Number((0.36 + partial * 0.64).toFixed(2));
      return {
        ...tick,
        state: "head",
        style: { opacity },
      };
    }
    return {
      ...tick,
      state: "off",
      style: undefined,
    };
  });
});

// Base CSS rotation is 4s/rev (playbackRate = 1.0).
// Smoothly accelerates as remaining countdown shrinks without frame jumps:
//   - Full cycle (> 30s): ~4.2s -> ~1.9s/rev (0.95x -> 2.1x) — immediately readable as active
//   - 30s -> 11s: ~1.9s -> ~1.38s/rev (2.1x -> 2.9x)
//   - 10s -> 6s (warning pill slides out): ~1.33s -> ~1.0s/rev (3.0x -> 4.0x)
//   - 5s -> 1s (imminent alert): ~0.95s -> ~0.62s/rev (4.2x -> 6.4x)
//   - Active refresh burst: ~0.50s/rev (8.0x) for 750ms
const spinPlaybackRate = computed(() => {
  if (isSpinning.value) return 8;
  if (!autoActive.value || isRoutePaused.value) return 1;
  const sec = remainSeconds.value;
  const r = clampedRemain.value;
  if (sec !== null && sec <= IMMINENT_WINDOW_SECONDS) {
    const urgency = (IMMINENT_WINDOW_SECONDS - Math.max(0, sec)) / IMMINENT_WINDOW_SECONDS;
    return Number((4.2 + urgency * 2.2).toFixed(2));
  }
  if (sec !== null && sec <= WARNING_WINDOW_SECONDS) {
    const warnStep = (WARNING_WINDOW_SECONDS - sec) / (WARNING_WINDOW_SECONDS - IMMINENT_WINDOW_SECONDS);
    return Number((3.0 + warnStep * 1.0).toFixed(2));
  }
  const ratioSpeed = 0.95 + Math.pow(1 - r, 1.5) * 1.15;
  if (sec !== null && sec <= 30) {
    const nearBoost = ((30 - sec) / 20) * 0.8;
    return Number(Math.max(ratioSpeed, 2.1 + nearBoost).toFixed(2));
  }
  return Number(ratioSpeed.toFixed(2));
});

const applySpinPlaybackRate = () => {
  const el = iconSpinRef.value;
  if (!el || typeof el.getAnimations !== "function") return;
  const rate = spinPlaybackRate.value;
  for (const anim of el.getAnimations()) {
    if (anim.animationName && !anim.animationName.includes("floating-refresh-spin")) continue;
    try {
      if (typeof anim.updatePlaybackRate === "function") {
        anim.updatePlaybackRate(rate);
      } else {
        anim.playbackRate = rate;
      }
    } catch {
      // Ignore if browser rejects playbackRate mutation on finished animations.
    }
  }
};

const normalizeRemainingMs = (value) => {
  if (value === null || typeof value === "undefined" || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : null;
};

const formatCompactCountdown = (sec) => {
  const totalSec = Math.max(0, Math.floor(sec));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const sep = locale.value === "en" ? " " : "";
  const parts = [];
  if (h > 0) parts.push(`${h}${t("header.hour")}`);
  if (m > 0 || h > 0) {
    parts.push(`${h > 0 ? String(m).padStart(2, "0") : m}${t("header.minute")}`);
    parts.push(`${String(s).padStart(2, "0")}${t("header.second")}`);
  } else {
    parts.push(`${s}${t("header.second")}`);
  }
  return parts.join(sep);
};

const warningCopy = computed(() => {
  const loc = locale.value;
  return (
    {
      "zh-CN": { suffix: "秒后刷新", pause: "点击暂停" },
      "zh-TW": { suffix: "秒後重新整理", pause: "點擊暫停" },
      en: { suffix: "s to refresh", pause: "Pause" },
      ja: { suffix: "秒後に更新", pause: "一時停止" },
      ko: { suffix: "초 후 새로고침", pause: "일시정지" },
    }[loc] || { suffix: "s to refresh", pause: "Pause" }
  );
});

const warningPillAriaLabel = computed(() =>
  `${remainSeconds.value ?? 0}${warningCopy.value.suffix}，${warningCopy.value.pause}`,
);

const tooltipLines = computed(() => {
  const loc = locale.value;
  if (!autoActive.value) {
    return (
      {
        "zh-CN": { title: "自动刷新已关闭", sub: "单击开启 · 双击立即刷新" },
        "zh-TW": { title: "自動重新整理已關閉", sub: "單擊開啟 · 雙擊立即重新整理" },
        en: { title: "Auto refresh off", sub: "Click enable · Double-click refresh" },
        ja: { title: "自動更新オフ", sub: "クリック開始 · ダブルクリック更新" },
        ko: { title: "자동 새로고침 꺼짐", sub: "클릭 켜기 · 더블클릭 즉시 새로고침" },
      }[loc] || { title: "Auto refresh off", sub: "Click enable · Double-click refresh" }
    );
  }
  if (isRoutePaused.value) {
    return (
      {
        "zh-CN": { title: "当前页面已暂挂", sub: "单击关闭自动刷新" },
        "zh-TW": { title: "目前頁面已暫掛", sub: "單擊關閉自動重新整理" },
        en: { title: "Paused on this page", sub: "Click to turn off" },
        ja: { title: "この画面では一時停止中", sub: "クリックでオフ" },
        ko: { title: "이 페이지에서 일시정지", sub: "클릭하여 끄기" },
      }[loc] || { title: "Paused on this page", sub: "Click to turn off" }
    );
  }
  if (remainSeconds.value === null || remainSeconds.value <= 0) {
    return (
      {
        "zh-CN": { title: "即将刷新", sub: "单击暂停 · 双击立即刷新" },
        "zh-TW": { title: "即將重新整理", sub: "單擊暫停 · 雙擊立即重新整理" },
        en: { title: "Refreshing soon", sub: "Click pause · Double-click refresh" },
        ja: { title: "まもなく更新", sub: "クリック停止 · ダブルクリック更新" },
        ko: { title: "곧 새로고침", sub: "클릭 정지 · 더블클릭 즉시 새로고침" },
      }[loc] || { title: "Refreshing soon", sub: "Click pause · Double-click refresh" }
    );
  }
  const timeStr = formatCompactCountdown(remainSeconds.value);
  return (
    {
      "zh-CN": { title: `${timeStr} 后刷新`, sub: "单击暂停 · 双击立即刷新" },
      "zh-TW": { title: `${timeStr} 後重新整理`, sub: "單擊暫停 · 雙擊立即重新整理" },
      en: { title: `Refreshes in ${timeStr}`, sub: "Click pause · Double-click refresh" },
      ja: { title: `${timeStr}後に更新`, sub: "クリック停止 · ダブルクリック更新" },
      ko: { title: `${timeStr} 후 새로고침`, sub: "클릭 정지 · 더블클릭 즉시 새로고침" },
    }[loc] || { title: `Refreshes in ${timeStr}`, sub: "Click pause · Double-click refresh" }
  );
});

const tooltipText = computed(() =>
  tooltipLines.value.sub
    ? `${tooltipLines.value.title}，${tooltipLines.value.sub}`
    : tooltipLines.value.title,
);

const triggerSpinFeedback = () => {
  clearTimeout(spinTimer);
  isSpinning.value = true;
  nextTick(applySpinPlaybackRate);
  spinTimer = setTimeout(() => {
    isSpinning.value = false;
    nextTick(applySpinPlaybackRate);
  }, 750);
};

const syncProgress = () => {
  if (typeof window === "undefined" || !autoActive.value) {
    skipTransition.value = true;
    remainRatio.value = 1;
    remainSeconds.value = null;
    prevRemainRatio = 1;
    return;
  }
  const totalSec = Math.max(1, Math.round(Number(store.autoRefreshInterval) || 0));
  if (!Number(store.autoRefreshInterval)) {
    remainRatio.value = 1;
    remainSeconds.value = null;
    prevRemainRatio = 1;
    return;
  }
  const syncedMs =
    normalizeRemainingMs(store.autoRefreshRemainingMs) ??
    normalizeRemainingMs(window.$autoRefreshRemainingMs);
  const remainMs =
    isRoutePaused.value || syncedMs !== null
      ? syncedMs
      : window.$nextAutoRefreshAt
        ? Math.max(0, window.$nextAutoRefreshAt - Date.now())
        : totalSec * 1000;
  if (remainMs === null) {
    remainSeconds.value = totalSec;
    nextTick(applySpinPlaybackRate);
    return;
  }
  const sec = Math.min(totalSec, Math.max(0, Math.ceil(remainMs / 1000)));
  const nextRemain = Math.min(1, Math.max(0, sec / totalSec));
  // Snap cleanly back to all 24 ticks when a new cycle begins (0 -> 1).
  if (nextRemain > prevRemainRatio + 0.05) {
    skipTransition.value = true;
    remainRatio.value = nextRemain;
    remainSeconds.value = sec;
    prevRemainRatio = nextRemain;
    requestAnimationFrame(() => {
      skipTransition.value = false;
      applySpinPlaybackRate();
    });
    return;
  }
  skipTransition.value = false;
  remainRatio.value = nextRemain;
  remainSeconds.value = sec;
  prevRemainRatio = nextRemain;
  nextTick(applySpinPlaybackRate);
};

const toggleAutoRefresh = () => {
  if (clickTimer) {
    clearTimeout(clickTimer);
    clickTimer = null;
  }
  if (autoActive.value) {
    store.autoRefreshEnabled = false;
    store.autoRefreshPaused = false;
  } else {
    store.autoRefreshPaused = false;
    store.autoRefreshEnabled = true;
  }
  nextTick(() => {
    syncProgress();
    requestAnimationFrame(applySpinPlaybackRate);
  });
};

const triggerManualRefresh = () => {
  if (isSettingPage.value) return;
  requestDataRefresh({ reason: "manual", force: true });
};

const handleClick = () => {
  if (clickTimer) {
    clearTimeout(clickTimer);
    clickTimer = null;
    triggerManualRefresh();
    return;
  }
  clickTimer = setTimeout(() => {
    clickTimer = null;
    toggleAutoRefresh();
  }, DOUBLE_CLICK_WINDOW_MS);
};

const handleDataRefresh = () => {
  triggerSpinFeedback();
  nextTick(syncProgress);
};

const restartTimer = () => {
  clearInterval(tickTimer);
  if (typeof window === "undefined") return;
  syncProgress();
  if (autoActive.value) {
    tickTimer = setInterval(syncProgress, 1000);
  }
  requestAnimationFrame(applySpinPlaybackRate);
};

watch(spinPlaybackRate, () => {
  nextTick(applySpinPlaybackRate);
});

watch(
  () => [
    store.autoRefreshEnabled,
    store.autoRefreshPaused,
    store.autoRefreshRoutePaused,
    store.autoRefreshRemainingMs,
    store.autoRefreshInterval,
    router.currentRoute.value?.name,
  ],
  restartTimer,
  { immediate: true },
);

onMounted(() => {
  if (typeof window !== "undefined") {
    window.addEventListener(DATA_REFRESH_EVENT, handleDataRefresh);
  }
  restartTimer();
});

onBeforeUnmount(() => {
  clearInterval(tickTimer);
  clearTimeout(spinTimer);
  clearTimeout(clickTimer);
  if (typeof window !== "undefined") {
    window.removeEventListener(DATA_REFRESH_EVENT, handleDataRefresh);
  }
});
</script>

<style lang="scss" scoped>
.floating-refresh-wrap {
  --refresh-accent: #ea444d;
  --refresh-tick-lit: rgba(234, 68, 77, 0.86);
  --refresh-tick-head: #ea444d;
  --refresh-tick-off: rgba(128, 128, 128, 0.22);
  position: relative;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);

  &.is-warning {
    --refresh-tick-lit: #ea444d;
    --refresh-tick-head: #dc2626;
  }

  &.is-dark {
    --refresh-tick-lit: rgba(248, 113, 113, 0.88);
    --refresh-tick-head: #ff6b72;
    --refresh-tick-off: rgba(255, 255, 255, 0.16);

    &.is-warning {
      --refresh-tick-lit: #ff6b72;
      --refresh-tick-head: #ff858b;
    }
  }

  &:active {
    transform: scale(0.95);
  }
}

.floating-refresh-btn {
  cursor: pointer;
}

.floating-refresh-wrap.is-imminent :deep(.floating-refresh-btn) {
  animation: floating-refresh-halo 1.15s ease-in-out infinite;
}

.floating-refresh-dial {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.floating-refresh-dial__svg {
  display: block;
  width: 44px;
  height: 44px;
}

.floating-refresh-dial__tick {
  stroke: var(--refresh-tick-off);
  stroke-width: 1.15;
  stroke-linecap: round;
  transition:
    stroke 0.28s ease,
    opacity 0.28s ease;

  &.is-major {
    stroke-width: 1.5;
  }

  &.is-lit {
    stroke: var(--refresh-tick-lit);
  }

  &.is-head {
    stroke: var(--refresh-tick-head);
    stroke-width: 1.55;
  }
}

.floating-refresh-wrap.is-no-transition .floating-refresh-dial__tick {
  transition: none;
}

.floating-refresh-wrap.is-imminent .floating-refresh-dial__tick.is-lit,
.floating-refresh-wrap.is-imminent .floating-refresh-dial__tick.is-head {
  animation: floating-refresh-breathe 1.05s ease-in-out infinite;
}

.floating-refresh-icon-wrap {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: inherit;
  will-change: transform;
}

.floating-refresh-icon {
  display: block;
  width: 16px;
  height: 16px;
  color: inherit;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.floating-refresh-wrap:not(.is-active):not(.is-spinning):hover .floating-refresh-icon {
  transform: rotate(36deg);
}

.floating-refresh-wrap.is-active .floating-refresh-icon-wrap,
.floating-refresh-wrap.is-spinning .floating-refresh-icon-wrap {
  animation: floating-refresh-spin 4s linear infinite;
}

.floating-refresh-wrap.is-route-paused:not(.is-spinning) .floating-refresh-icon-wrap {
  animation-play-state: paused;
}

.floating-refresh-countdown-pill {
  position: absolute;
  top: 50%;
  right: calc(100% + 10px);
  transform: translateY(-50%);
  z-index: 2500;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: calc(100vw - 84px);
  padding: 6px 12px;
  border: 1px solid rgba(234, 68, 77, 0.38);
  border-radius: 999px;
  background: rgba(24, 27, 32, 0.94);
  color: #ffffff;
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.35;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(8px);
  cursor: pointer;
  pointer-events: auto;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    box-shadow 0.2s ease;

  &:hover {
    background: rgba(34, 38, 45, 0.98);
    border-color: rgba(234, 68, 77, 0.72);
  }

  &:focus-visible {
    outline: 2px solid var(--refresh-accent);
    outline-offset: 2px;
  }

  &.is-imminent {
    border-color: rgba(234, 68, 77, 0.72);
    box-shadow:
      0 8px 24px rgba(0, 0, 0, 0.22),
      0 0 0 2px rgba(234, 68, 77, 0.16);
  }
}

.floating-refresh-countdown-pill__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ea444d;
  flex: 0 0 auto;
  animation: floating-refresh-dot-pulse 1.4s ease-in-out infinite;
}

.floating-refresh-countdown-pill.is-imminent .floating-refresh-countdown-pill__dot {
  background: #ff5c66;
  animation-duration: 0.75s;
}

.floating-refresh-countdown-pill__num {
  font-weight: 700;
  color: #ffffff;
  transition: color 0.2s ease;
}

.floating-refresh-countdown-pill.is-imminent .floating-refresh-countdown-pill__num {
  color: #ff7b82;
}

.floating-refresh-countdown-pill__sep {
  opacity: 0.45;
}

.floating-refresh-countdown-pill__cta {
  color: rgba(255, 255, 255, 0.86);
}

.countdown-pill-enter-active,
.countdown-pill-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.countdown-pill-enter-from,
.countdown-pill-leave-to {
  opacity: 0;
  transform: translateY(-50%) translateX(8px);
}

.floating-refresh-tip {
  position: absolute;
  top: 50%;
  right: calc(100% + 10px);
  transform: translateY(-50%) translateX(4px);
  z-index: 2500;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 6px 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 10px;
  background: rgba(24, 27, 32, 0.94);
  color: #ffffff;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 8px 22px rgba(0, 0, 0, 0.2);
  backdrop-filter: blur(8px);
  pointer-events: none;
  opacity: 0;
  transition:
    opacity 0.16s ease,
    transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}

.floating-refresh-tip__title {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.35;
  color: #ffffff;
}

.floating-refresh-tip__sub {
  font-size: 11px;
  font-weight: 400;
  line-height: 1.3;
  color: rgba(255, 255, 255, 0.68);
}

.floating-refresh-wrap:hover .floating-refresh-tip,
.floating-refresh-wrap:focus-within .floating-refresh-tip {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
  transition-delay: 0.18s;
}

@keyframes floating-refresh-spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes floating-refresh-breathe {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

@keyframes floating-refresh-dot-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.45;
    transform: scale(0.8);
  }
}

@keyframes floating-refresh-halo {
  0%,
  100% {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12), 0 0 0 0 rgba(234, 68, 77, 0.28);
  }
  50% {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12), 0 0 0 5px rgba(234, 68, 77, 0);
  }
}

@media (hover: none) {
  .floating-refresh-tip {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .floating-refresh-wrap,
  .floating-refresh-icon,
  .floating-refresh-dial__tick,
  .floating-refresh-tip,
  .floating-refresh-countdown-pill,
  .countdown-pill-enter-active,
  .countdown-pill-leave-active {
    transition: none;
  }

  .floating-refresh-wrap:active,
  .floating-refresh-wrap:hover .floating-refresh-icon {
    transform: none;
  }

  .floating-refresh-wrap.is-active .floating-refresh-icon-wrap,
  .floating-refresh-wrap.is-spinning .floating-refresh-icon-wrap,
  .floating-refresh-wrap.is-imminent .floating-refresh-dial__tick.is-lit,
  .floating-refresh-wrap.is-imminent .floating-refresh-dial__tick.is-head,
  .floating-refresh-wrap.is-imminent :deep(.floating-refresh-btn),
  .floating-refresh-countdown-pill__dot {
    animation: none;
  }
}
</style>
