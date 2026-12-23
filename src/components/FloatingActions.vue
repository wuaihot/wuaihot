<template>
  <div
    v-show="showRefresh || backTopVisible"
    class="floating-actions"
    role="group"
    :aria-label="t('feedback.actions')"
  >
    <FloatingRefreshButton v-if="showRefresh" />

    <div
      v-if="backTopVisible"
      class="floating-back-top-wrap"
      :class="{ 'is-near-bottom': scrollPercent >= 98 }"
    >
      <n-float-button
        class="n-back-top floating-back-top"
        position="relative"
        :width="44"
        :height="44"
        :aria-label="backTopLabel"
        @click="scrollToTop"
      >
        <n-icon class="floating-back-top__icon" size="21">
          <ArrowUp />
        </n-icon>
      </n-float-button>
      <svg
        class="floating-back-top__ring"
        viewBox="0 0 44 44"
        aria-hidden="true"
      >
        <circle
          class="floating-back-top__track"
          cx="22"
          cy="22"
          r="20.8"
        />
        <circle
          class="floating-back-top__arc"
          cx="22"
          cy="22"
          r="20.8"
          pathLength="100"
          stroke-dasharray="100 100"
          :stroke-dashoffset="backTopDashOffset"
        />
      </svg>
      <span class="floating-back-top__tip" role="tooltip">{{ backTopLabel }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRoute } from "vue-router";
import { ArrowUp } from "@icon-park/vue-next";
import FloatingRefreshButton from "@/components/FloatingRefreshButton.vue";

const emit = defineEmits(["update:back-top-show"]);
const { t } = useI18n({ useScope: "global" });
const route = useRoute();

const REFRESH_ENABLED_ROUTES = new Set([
  "home",
  "home-locale",
  "category",
  "category-locale",
  "list",
  "list-locale",
  "list-legacy",
  "wool-topic",
  "wool-topic-locale",
  "game-deals-topic",
  "game-deals-topic-locale",
  "finance-pulse-topic",
  "finance-pulse-topic-locale",
  "dev-radar-topic",
  "dev-radar-topic-locale",
  "security-radar-topic",
  "security-radar-topic-locale",
  "global-news-topic",
  "global-news-topic-locale",
  "chigua-topic",
  "chigua-topic-locale",
  "ai-topic",
  "ai-topic-locale",
  "ai-quota-radar",
  "ai-quota-radar-locale",
  "ai-quota-radar-vendor",
  "ai-quota-radar-vendor-locale",
  "gta6-radar",
  "gta6-radar-locale",
  "gta6-radar-section",
  "gta6-radar-section-locale",
  "event",
  "event-locale",
  "setting",
  "setting-locale",
]);

const showRefresh = computed(() =>
  REFRESH_ENABLED_ROUTES.has(String(route.name || "")),
);

const backTopVisible = ref(false);
const scrollProgress = ref(0);
let scrollContainer = null;
let contentObserver = null;
let rafId = null;
let routeRecheckTimer = null;

const scrollPercent = computed(() =>
  Math.min(100, Math.max(0, Math.round(scrollProgress.value * 100))),
);
const backTopDashOffset = computed(
  () => (1 - Math.min(1, Math.max(0, scrollProgress.value))) * 100,
);
const backTopLabel = computed(() =>
  scrollPercent.value > 0
    ? `${t("feedback.backToTop")} · ${scrollPercent.value}%`
    : t("feedback.backToTop"),
);

const resolveScrollContainer = () => {
  if (typeof document === "undefined") return null;

  const containers = [...document.querySelectorAll(".app-layout .n-scrollbar-container")];
  if (!containers.length) return null;

  return containers.reduce((best, current) => {
    const bestRange = best.scrollHeight - best.clientHeight;
    const currentRange = current.scrollHeight - current.clientHeight;
    return currentRange > bestRange ? current : best;
  });
};

const syncScrollMetrics = () => {
  const top = Number(scrollContainer?.scrollTop || 0);
  const maxScroll = Math.max(
    0,
    Number(scrollContainer?.scrollHeight || 0) - Number(scrollContainer?.clientHeight || 0),
  );
  const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, top / maxScroll)) : 0;
  scrollProgress.value = ratio;

  const visible = top >= 2;
  if (visible === backTopVisible.value) return;
  backTopVisible.value = visible;
  emit("update:back-top-show", visible);
};

const scheduleScrollSync = () => {
  if (typeof window === "undefined") return;
  if (rafId !== null) return;
  rafId = window.requestAnimationFrame(() => {
    rafId = null;
    syncScrollMetrics();
  });
};

const observeScrollContent = (container) => {
  contentObserver?.disconnect();
  contentObserver = null;
  if (typeof ResizeObserver === "undefined" || !container) return;
  contentObserver = new ResizeObserver(scheduleScrollSync);
  contentObserver.observe(container);
  if (container.firstElementChild) {
    contentObserver.observe(container.firstElementChild);
  }
};

const bindScrollContainer = () => {
  const nextContainer = resolveScrollContainer();
  if (nextContainer === scrollContainer) {
    syncScrollMetrics();
    return;
  }

  scrollContainer?.removeEventListener("scroll", scheduleScrollSync);
  scrollContainer = nextContainer;
  scrollContainer?.addEventListener("scroll", scheduleScrollSync, { passive: true });
  observeScrollContent(scrollContainer);
  syncScrollMetrics();
};

const scrollToTop = () => {
  bindScrollContainer();
  scrollContainer?.scrollTo({ top: 0, behavior: "smooth" });
};

watch(
  () => route.fullPath,
  () => {
    nextTick(bindScrollContainer);
    if (typeof window !== "undefined") {
      clearTimeout(routeRecheckTimer);
      routeRecheckTimer = window.setTimeout(bindScrollContainer, 280);
    }
  },
);

onMounted(() => {
  nextTick(bindScrollContainer);
  window.addEventListener("resize", bindScrollContainer, { passive: true });
});

onBeforeUnmount(() => {
  if (rafId !== null && typeof window !== "undefined") {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  clearTimeout(routeRecheckTimer);
  contentObserver?.disconnect();
  scrollContainer?.removeEventListener("scroll", scheduleScrollSync);
  window.removeEventListener("resize", bindScrollContainer);
});
</script>

<style lang="scss" scoped>
.floating-actions {
  position: fixed;
  right: max(16px, env(safe-area-inset-right));
  bottom: max(18px, env(safe-area-inset-bottom));
  z-index: 2400;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.floating-actions :deep(.n-float-button) {
  flex: 0 0 auto;
}

.floating-back-top-wrap {
  position: relative;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1);

  &:active {
    transform: scale(0.95);
  }
}

.floating-back-top {
  cursor: pointer;
}

.floating-back-top__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}

.floating-back-top-wrap:hover .floating-back-top__icon {
  transform: translateY(-2px);
}

.floating-back-top__ring {
  position: absolute;
  inset: 0;
  width: 44px;
  height: 44px;
  overflow: visible;
  pointer-events: none;
  z-index: 2;
}

.floating-back-top__track,
.floating-back-top__arc {
  fill: none;
  stroke-width: 2;
  transform: rotate(-90deg);
  transform-origin: 22px 22px;
}

.floating-back-top__track {
  stroke: rgba(128, 128, 128, 0.18);
}

.floating-back-top__arc {
  stroke: rgba(234, 68, 77, 0.82);
  stroke-linecap: round;
  transition: stroke-dashoffset 60ms linear;
}

.floating-back-top-wrap.is-near-bottom .floating-back-top__arc {
  stroke: #ea444d;
}

.floating-back-top__tip {
  position: absolute;
  top: 50%;
  right: calc(100% + 10px);
  transform: translateY(-50%) translateX(4px);
  z-index: 2500;
  padding: 5px 10px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  background: #1f2328;
  color: #ffffff;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.18);
  pointer-events: none;
  opacity: 0;
  transition:
    opacity 0.16s ease,
    transform 0.18s cubic-bezier(0.22, 1, 0.36, 1);
}

.floating-back-top-wrap:hover .floating-back-top__tip,
.floating-back-top-wrap:focus-within .floating-back-top__tip {
  opacity: 1;
  transform: translateY(-50%) translateX(0);
  transition-delay: 0.18s;
}

@media (max-width: 768px) {
  .floating-actions {
    right: max(12px, env(safe-area-inset-right)) !important;
    bottom: calc(68px + env(safe-area-inset-bottom, 0px)) !important;
  }
}

@media (hover: none) {
  .floating-back-top__tip {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .floating-actions :deep(.n-float-button),
  .floating-back-top-wrap,
  .floating-back-top__icon,
  .floating-back-top__arc,
  .floating-back-top__tip {
    transition: none;
  }

  .floating-back-top-wrap:active,
  .floating-back-top-wrap:hover .floating-back-top__icon {
    transform: none;
  }
}
</style>
