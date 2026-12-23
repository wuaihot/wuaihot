<template>
  <n-modal
    :show="controller.show.value"
    :mask-closable="true"
    :close-on-esc="false"
    :auto-focus="true"
    :trap-focus="true"
    :z-index="4000"
    @update:show="(value) => { if (!value) controller.close(); }"
    @after-leave="controller.finishClose"
  >
    <div
      v-if="payload"
      class="source-mockup-stage"
      :class="{ 'is-widescreen': isWidescreen }"
      :style="shellStyle"
      role="dialog"
      aria-modal="true"
      aria-labelledby="source-mockup-title"
      @wheel="handleStageWheel"
    >
      <n-tooltip
        v-if="showSideNav"
        placement="left"
        :delay="160"
        :z-index="4100"
      >
        <template #trigger>
          <span class="mockup-tip-anchor">
            <button
              type="button"
              class="mockup-side-nav is-prev"
              :disabled="!controller.hasPrev.value"
              :aria-label="copy.prev"
              @click="goPrev"
            >
              ‹
            </button>
          </span>
        </template>
        <div class="mockup-nav-tooltip">
          <div class="mockup-nav-tooltip__title">
            {{ prevItemTitle || copy.atFirst }}
          </div>
          <div class="mockup-nav-tooltip__keys">
            <kbd>↑</kbd><kbd>←</kbd>
            <span>{{ copy.wheelPrevHint }}</span>
            <span class="mockup-nav-tooltip__sep">·</span>
            <kbd>Esc</kbd>
            <span>{{ copy.escCloseHint }}</span>
          </div>
        </div>
      </n-tooltip>

      <div
        class="source-mockup-bezel"
        :class="{ 'is-resizing': isResizing }"
        :style="bezelStyle"
      >
        <div class="device-screen">
          <header class="device-header">
            <div class="device-header__controls">
              <div class="device-header__left">
                <span class="device-source-pill">
                  {{ payload.sourceLabel }}
                  <template v-if="payload.rank"> #{{ payload.rank }}</template>
                </span>
                <div
                  v-if="payload.hasDistinctVariants"
                  class="device-view-switch"
                  role="group"
                  :aria-label="copy.viewModeGroup"
                >
                  <button
                    type="button"
                    class="device-view-btn"
                    :class="{ 'is-active': viewMode === 'mobile' }"
                    :aria-pressed="viewMode === 'mobile' ? 'true' : 'false'"
                    @click="selectViewMode('mobile')"
                  >
                    {{ copy.viewMobile }}
                  </button>
                  <button
                    type="button"
                    class="device-view-btn"
                    :class="{ 'is-active': viewMode === 'desktop' }"
                    :aria-pressed="viewMode === 'desktop' ? 'true' : 'false'"
                    @click="selectViewMode('desktop')"
                  >
                    {{ copy.viewDesktop }}
                  </button>
                </div>
              </div>

              <div class="device-header__right">
                <div
                  class="device-step-group"
                  role="group"
                  :aria-label="copy.stepNav"
                >
                  <n-tooltip placement="bottom" :delay="160" :z-index="4100">
                    <template #trigger>
                      <span class="mockup-tip-anchor">
                        <button
                          type="button"
                          class="device-step-btn is-prev"
                          :disabled="!controller.hasPrev.value"
                          :aria-label="copy.prev"
                          @click="goPrev"
                        >
                          ‹
                        </button>
                      </span>
                    </template>
                    <div class="mockup-nav-tooltip">
                      <div class="mockup-nav-tooltip__title">
                        {{ prevItemTitle || copy.atFirst }}
                      </div>
                      <div class="mockup-nav-tooltip__keys">
                        <kbd>↑</kbd><kbd>←</kbd>
                        <span>{{ copy.wheelPrevHint }}</span>
                        <span class="mockup-nav-tooltip__sep">·</span>
                        <kbd>Esc</kbd>
                        <span>{{ copy.escCloseHint }}</span>
                      </div>
                    </div>
                  </n-tooltip>
                  <span class="device-step-counter">
                    {{ controller.activeIndex.value + 1 }}/{{ Math.max(1, controller.total.value) }}
                  </span>
                  <n-tooltip placement="bottom" :delay="160" :z-index="4100">
                    <template #trigger>
                      <span class="mockup-tip-anchor">
                        <button
                          type="button"
                          class="device-step-btn is-next"
                          :disabled="!controller.hasNext.value"
                          :aria-label="copy.next"
                          @click="goNext"
                        >
                          ›
                        </button>
                      </span>
                    </template>
                    <div class="mockup-nav-tooltip">
                      <div class="mockup-nav-tooltip__title">
                        {{ nextItemTitle || copy.atLast }}
                      </div>
                      <div class="mockup-nav-tooltip__keys">
                        <kbd>↓</kbd><kbd>→</kbd>
                        <span>{{ copy.wheelNextHint }}</span>
                        <span class="mockup-nav-tooltip__sep">·</span>
                        <kbd>Esc</kbd>
                        <span>{{ copy.escCloseHint }}</span>
                      </div>
                    </div>
                  </n-tooltip>
                </div>

                <button
                  v-if="!showBlockedCard && currentProbeHost"
                  type="button"
                  class="device-icon-btn"
                  :class="{ 'is-popout-active': Boolean(hostLayoutOverride) }"
                  :title="layoutToggleTitle"
                  :aria-label="layoutToggleTitle"
                  @click="toggleLayoutMode"
                >
                  <svg v-if="activeLayout === 'widescreen'" viewBox="0 0 18 18" aria-hidden="true">
                    <rect x="5" y="2.5" width="8" height="13" rx="1.6" />
                    <path d="M8.5 13.5h1" />
                  </svg>
                  <svg v-else viewBox="0 0 18 18" aria-hidden="true">
                    <rect x="2.5" y="4.5" width="13" height="9" rx="1.6" />
                    <path d="M7.5 11.5h3" />
                  </svg>
                </button>

                <button
                  v-if="!showBlockedCard"
                  type="button"
                  class="device-icon-btn"
                  :title="copy.refresh"
                  :aria-label="copy.refresh"
                  @click="reloadIframe"
                >
                  <svg viewBox="0 0 18 18" aria-hidden="true">
                    <path d="M14.5 9a5.5 5.5 0 1 1-1.4-3.7M14.5 3.5v2.8h-2.8" />
                  </svg>
                </button>

                <button
                  type="button"
                  class="device-icon-btn"
                  :class="{ 'is-popout-active': controller.popoutActive.value }"
                  :title="popoutTooltip"
                  :aria-label="copy.popoutLabel"
                  @click="openSidePopout"
                >
                  <svg viewBox="0 0 18 18" aria-hidden="true">
                    <rect x="2.5" y="3.5" width="13" height="11" rx="2" />
                    <path d="M9.5 3.5v11" />
                  </svg>
                </button>

                <a
                  v-if="payload.externalUrl"
                  class="device-icon-btn device-external-icon"
                  :href="payload.externalUrl"
                  :title="copy.openExternalTitle"
                  :aria-label="copy.openExternalTitle"
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                >
                  <svg viewBox="0 0 18 18" aria-hidden="true">
                    <path d="M10.5 3.5h4v4M14.5 3.5l-6.5 6.5M8.5 4.5h-3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-3" />
                  </svg>
                </a>

                <button
                  type="button"
                  class="device-icon-btn device-close-btn"
                  :title="copy.close"
                  :aria-label="copy.close"
                  @click="controller.close()"
                >
                  <svg viewBox="0 0 18 18" aria-hidden="true">
                    <path d="M4.5 4.5l9 9M13.5 4.5l-9 9" />
                  </svg>
                </button>
              </div>
            </div>

            <div
              v-if="!showBlockedCard || controller.popoutBlocked.value"
              class="device-header__topic"
            >
              <template v-if="!showBlockedCard">
                <div class="device-topic-row">
                  <strong id="source-mockup-title" class="device-topic-title">
                    {{ payload.title || payload.sourceLabel }}
                  </strong>
                  <span v-if="formattedHeat" class="device-topic-heat">
                    {{ formattedHeat }}
                  </span>
                  <button
                    v-if="payload.desc"
                    type="button"
                    class="device-summary-toggle"
                    :aria-expanded="summaryExpanded ? 'true' : 'false'"
                    @click="toggleSummary"
                  >
                    {{ summaryExpanded ? copy.hideSummary : copy.showSummary }}
                  </button>
                </div>
                <p
                  v-if="payload.desc && summaryExpanded"
                  class="device-context-desc"
                  :class="{ 'is-wide': dimensions.width >= 480 }"
                >
                  {{ payload.desc }}
                </p>
              </template>

              <div v-if="controller.popoutBlocked.value" class="device-fallback-inline">
                <span>{{ copy.popoutBlockedNotice }}</span>
              </div>
              <div
                v-else-if="(iframeSlowHint || iframeError) && !showBlockedCard"
                class="device-fallback-inline"
              >
                <span>{{ copy.fallbackNotice }}</span>
                <div class="device-fallback-actions">
                  <button
                    type="button"
                    class="device-fallback-popout"
                    @click="openSidePopout"
                  >
                    {{ copy.popoutLabel }}
                  </button>
                  <a
                    v-if="payload.externalUrl"
                    :href="payload.externalUrl"
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                  >
                    {{ copy.openExternal }}
                  </a>
                </div>
              </div>
            </div>
          </header>

          <div class="device-screen-body">
            <div v-if="showBlockedCard" class="device-blocked-card">
              <img
                v-if="effectiveCover && !coverError"
                class="device-blocked-cover"
                :src="effectiveCover"
                :alt="payload.title || payload.sourceLabel"
                loading="lazy"
                referrerpolicy="no-referrer"
                @error="coverError = true"
              />
              <div class="device-blocked-head">
                <h3 id="source-mockup-title" class="device-blocked-title">
                  {{ payload.title || payload.sourceLabel }}
                </h3>
                <span v-if="formattedHeat" class="device-blocked-heat">
                  {{ formattedHeat }}
                </span>
              </div>
              <p v-if="effectiveDesc" class="device-blocked-desc">
                {{ effectiveDesc }}
              </p>
              <div class="device-blocked-footer">
                <div class="device-blocked-badge">
                  {{ blockedNoticeText }}
                </div>
                <div class="device-blocked-actions">
                  <button
                    type="button"
                    class="device-blocked-primary-btn"
                    @click="openSidePopout"
                  >
                    {{ copy.openPopoutCta }}
                  </button>
                  <a
                    v-if="payload.externalUrl"
                    class="device-blocked-secondary-btn"
                    :href="payload.externalUrl"
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                  >
                    {{ copy.openExternal }}
                  </a>
                </div>
              </div>
            </div>

            <div v-else-if="probePending" class="device-loading-overlay">
              <span class="device-loading-spinner" aria-hidden="true" />
              <span>{{ copy.loading }}</span>
            </div>

            <template v-else-if="activeEmbedUrl">
              <div v-if="iframeLoading" class="device-loading-overlay">
                <span class="device-loading-spinner" aria-hidden="true" />
                <span>{{ copy.loading }}</span>
              </div>
              <iframe
                ref="previewIframeRef"
                :key="iframeKey"
                class="device-iframe"
                :class="{ 'is-resizing': isResizing }"
                :src="activeEmbedUrl"
                :title="payload.title || payload.sourceLabel"
                referrerpolicy="no-referrer"
                allow="fullscreen; autoplay"
                @load="handleIframeLoad"
                @error="handleIframeError"
              />
            </template>

            <div v-else class="device-empty-state">
              <p>{{ copy.unavailable }}</p>
              <a
                v-if="payload.externalUrl"
                class="device-empty-external-btn"
                :href="payload.externalUrl"
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                {{ copy.openExternal }}
              </a>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="device-resize-handle"
          :title="copy.dragResize"
          :aria-label="copy.dragResize"
          @pointerdown="startResize"
          @dblclick="resetToDefaultSize"
        />
      </div>

      <n-tooltip
        v-if="showSideNav"
        placement="right"
        :delay="160"
        :z-index="4100"
      >
        <template #trigger>
          <span class="mockup-tip-anchor">
            <button
              type="button"
              class="mockup-side-nav is-next"
              :disabled="!controller.hasNext.value"
              :aria-label="copy.next"
              @click="goNext"
            >
              ›
            </button>
          </span>
        </template>
        <div class="mockup-nav-tooltip">
          <div class="mockup-nav-tooltip__title">
            {{ nextItemTitle || copy.atLast }}
          </div>
          <div class="mockup-nav-tooltip__keys">
            <kbd>↓</kbd><kbd>→</kbd>
            <span>{{ copy.wheelNextHint }}</span>
            <span class="mockup-nav-tooltip__sep">·</span>
            <kbd>Esc</kbd>
            <span>{{ copy.escCloseHint }}</span>
          </div>
        </div>
      </n-tooltip>

      <div
        v-if="isWidescreen && controller.total.value > 1"
        class="mockup-bottom-nav"
        role="group"
        :aria-label="copy.stepNav"
      >
        <n-tooltip placement="top" :delay="160" :z-index="4100">
          <template #trigger>
            <span class="mockup-tip-anchor">
              <button
                type="button"
                class="mockup-bottom-nav__btn is-prev"
                :disabled="!controller.hasPrev.value"
                :aria-label="copy.prev"
                @click="goPrev"
              >
                <span aria-hidden="true">‹</span>
                <span>{{ copy.prev }}</span>
              </button>
            </span>
          </template>
          <div class="mockup-nav-tooltip">
            <div class="mockup-nav-tooltip__title">
              {{ prevItemTitle || copy.atFirst }}
            </div>
            <div class="mockup-nav-tooltip__keys">
              <kbd>↑</kbd><kbd>←</kbd>
              <span>{{ copy.wheelPrevHint }}</span>
              <span class="mockup-nav-tooltip__sep">·</span>
              <kbd>Esc</kbd>
              <span>{{ copy.escCloseHint }}</span>
            </div>
          </div>
        </n-tooltip>
        <span class="mockup-bottom-nav__counter">
          {{ controller.activeIndex.value + 1 }} / {{ Math.max(1, controller.total.value) }}
        </span>
        <n-tooltip placement="top" :delay="160" :z-index="4100">
          <template #trigger>
            <span class="mockup-tip-anchor">
              <button
                type="button"
                class="mockup-bottom-nav__btn is-next"
                :disabled="!controller.hasNext.value"
                :aria-label="copy.next"
                @click="goNext"
              >
                <span>{{ copy.next }}</span>
                <span aria-hidden="true">›</span>
              </button>
            </span>
          </template>
          <div class="mockup-nav-tooltip">
            <div class="mockup-nav-tooltip__title">
              {{ nextItemTitle || copy.atLast }}
            </div>
            <div class="mockup-nav-tooltip__keys">
              <kbd>↓</kbd><kbd>→</kbd>
              <span>{{ copy.wheelNextHint }}</span>
              <span class="mockup-nav-tooltip__sep">·</span>
              <kbd>Esc</kbd>
              <span>{{ copy.escCloseHint }}</span>
            </div>
          </div>
        </n-tooltip>
      </div>
    </div>
  </n-modal>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { mainStore } from "@/store";
import { formatCompactMetric } from "@/utils/compactMetric";
import {
  WEIBO_MOCKUP_CUSTOM_BOUNDS,
  WEIBO_MOCKUP_WIDESCREEN_BOUNDS,
  detectIframeBlockedHost,
  extractPreviewHost,
  normalizeCustomMockupSize,
  readHostMockupLayout,
  readSavedCustomMockupSize,
  readSavedMockupSummaryExpanded,
  readSavedMockupViewMode,
  resolveMockupDefaultLayout,
  resolveMockupViewportDimensions,
  saveCustomMockupSize,
  saveHostMockupLayout,
  saveMockupSummaryExpanded,
  saveMockupViewMode,
} from "@/utils/weiboMobilePreview.mjs";

const CLIENT_PROBE_CACHE_TTL_MS = 30 * 60 * 1000;
const CLIENT_PROBE_TIMEOUT_MS = 4500;
const clientProbeCache = new Map();

const getClientProbeKey = (rawUrl) => {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    let bucket = "default";
    if (host === "www.youtube.com" && parsed.pathname.toLowerCase().startsWith("/embed/")) {
      bucket = "yt-embed";
    } else if (host === "m.weibo.cn" && parsed.pathname.toLowerCase().startsWith("/search")) {
      bucket = "weibo-search";
    }
    return `${host}:${bucket}`;
  } catch {
    return "";
  }
};

const props = defineProps({
  controller: { type: Object, required: true },
  viewportWidth: { type: Number, default: 1440 },
  viewportHeight: { type: Number, default: 900 },
});

const store = mainStore();
const { locale } = useI18n({ useScope: "global" });
const isDarkTheme = computed(() => store.siteTheme === "dark");
const viewMode = ref(readSavedMockupViewMode());
const portraitCustomSize = ref(readSavedCustomMockupSize("portrait"));
const widescreenCustomSize = ref(readSavedCustomMockupSize("widescreen"));
const isResizing = ref(false);
const reloadSeed = ref(0);
const iframeLoading = ref(true);
const iframeError = ref(false);
const iframeSlowHint = ref(false);
const coverError = ref(false);
const probePending = ref(false);
const probeResult = ref(null);
const previewIframeRef = ref(null);
const hostLayoutVersion = ref(0);
const summaryExpanded = ref(readSavedMockupSummaryExpanded());
let slowTimer = null;
let dragCleanup = null;
let probeAbortController = null;
let probeRequestSeq = 0;

const payload = computed(() => props.controller.payload.value);

const activeEmbedUrl = computed(() => {
  const item = payload.value;
  if (!item) return "";
  if (viewMode.value === "desktop" && item.desktopEmbedUrl) {
    return item.desktopEmbedUrl;
  }
  return item.mobileEmbedUrl || item.desktopEmbedUrl || item.externalUrl || "";
});

const blockedHostInfo = computed(() =>
  detectIframeBlockedHost(activeEmbedUrl.value),
);

const showBlockedCard = computed(() =>
  Boolean(
    blockedHostInfo.value.blocked ||
    probeResult.value?.embeddable === false ||
    probeResult.value?.inconclusive === true,
  ),
);

const blockedNoticeText = computed(() => {
  if (
    probeResult.value?.inconclusive ||
    probeResult.value?.reason === "probe-timeout" ||
    probeResult.value?.reason === "webkit-blank-frame"
  ) {
    return copy.value.blockedTimeoutNotice || copy.value.blockedNotice;
  }
  return copy.value.blockedNotice;
});

const effectiveCover = computed(
  () => payload.value?.cover || probeResult.value?.metaImage || "",
);

const effectiveDesc = computed(
  () => payload.value?.desc || probeResult.value?.metaDescription || "",
);

const currentProbeHost = computed(() =>
  extractPreviewHost(activeEmbedUrl.value || payload.value?.externalUrl || ""),
);

const hostLayoutOverride = computed(() => {
  void hostLayoutVersion.value;
  return readHostMockupLayout(currentProbeHost.value);
});

const popoutTargetUrl = computed(() => {
  const item = payload.value;
  if (!item) return "";
  if (viewMode.value === "desktop") {
    return item.desktopEmbedUrl || item.externalUrl || activeEmbedUrl.value;
  }
  return item.externalUrl && showBlockedCard.value
    ? item.externalUrl
    : activeEmbedUrl.value || item.externalUrl || "";
});

const COPY_BY_LOCALE = {
  "zh-CN": {
    viewModeGroup: "视图版本",
    viewMobile: "移动",
    viewDesktop: "桌面",
    popoutLabel: "并排小窗",
    popoutTitle: "在浏览器右侧并排小窗打开（切换条目时自动跟随）",
    popoutSyncedTitle: "并排小窗联动中，点击重新聚焦",
    popoutBlockedNotice:
      "若旁侧小窗未弹出，请允许本站弹出式窗口；部分内置浏览器会自动改为独立标签打开。",
    blockedNotice: "受原站限制，请用小窗或新标签查看",
    blockedTimeoutNotice: "受原站安全策略或网络探测限制，请用并排小窗或新标签查看",
    openPopoutCta: "并排小窗打开",
    dragResize: "拖拽调整窗口尺寸，自动记住大小（双击恢复默认比例）",
    stepNav: "连续切换条目",
    switchToPortrait: "切换为手机竖屏比例（为当前域名记住）",
    switchToWidescreen: "切换为 16:9 宽屏比例（为当前域名记住）",
    refresh: "刷新",
    openExternal: "独立标签页打开 ↗",
    openExternalTitle: "在独立标签页打开原站",
    close: "关闭",
    showSummary: "摘要 ▾",
    hideSummary: "摘要 ▴",
    prev: "上一条",
    next: "下一条",
    atFirst: "已是第一条",
    atLast: "已是最后一条",
    wheelPrevHint: "滚轮上滑",
    wheelNextHint: "滚轮下滑",
    escCloseHint: "关闭",
    loading: "正在加载视图...",
    unavailable: "暂无可用的预览链接",
    fallbackNotice: "若受目标站点限制未能直载？",
  },
  "zh-TW": {
    viewModeGroup: "檢視版本",
    viewMobile: "行動",
    viewDesktop: "桌面",
    popoutLabel: "並排小窗",
    popoutTitle: "於瀏覽器右側並排小窗開啟（切換條目時自動跟隨）",
    popoutSyncedTitle: "並排小窗連動中，點擊重新聚焦",
    popoutBlockedNotice:
      "若旁側小窗未彈出，請允許本站彈出式視窗；部分內置瀏覽器會自動改為獨立分頁開啟。",
    blockedNotice: "受原站限制，請用小窗或新分頁查看",
    blockedTimeoutNotice: "受原站安全策略或網路探測限制，請用並排小窗或新分頁查看",
    openPopoutCta: "並排小窗開啟",
    dragResize: "拖曳調整視窗尺寸，自動記住大小（雙擊恢復預設比例）",
    stepNav: "連續切換條目",
    switchToPortrait: "切換為手機豎屏比例（為目前網域記住）",
    switchToWidescreen: "切換為 16:9 寬螢幕比例（為目前網域記住）",
    refresh: "重新整理",
    openExternal: "獨立分頁開啟 ↗",
    openExternalTitle: "在獨立分頁開啟原站",
    close: "關閉",
    showSummary: "摘要 ▾",
    hideSummary: "摘要 ▴",
    prev: "上一條",
    next: "下一條",
    atFirst: "已是第一條",
    atLast: "已是最後一條",
    wheelPrevHint: "滾輪上滑",
    wheelNextHint: "滾輪下滑",
    escCloseHint: "關閉",
    loading: "正在載入視圖...",
    unavailable: "暫無可用的預覽連結",
    fallbackNotice: "若受目標站點限制未能直載？",
  },
  en: {
    viewModeGroup: "Page variant",
    viewMobile: "Mobile",
    viewDesktop: "Desktop",
    popoutLabel: "Side Window",
    popoutTitle: "Open in a side-by-side window that follows prev/next stepping",
    popoutSyncedTitle: "Side window synced; click to refocus",
    popoutBlockedNotice:
      "If no side window appeared, allow popups for this site; some embedded browsers open a new tab instead.",
    blockedNotice: "Open below in Side Window or New Tab",
    blockedTimeoutNotice: "Target site could not be safely framed; open in Side Window or New Tab",
    openPopoutCta: "Open Side Window",
    dragResize: "Drag corner to resize and remember (double-click resets default size)",
    stepNav: "Switch item",
    switchToPortrait: "Switch to portrait mobile layout (remembered per site)",
    switchToWidescreen: "Switch to 16:9 widescreen layout (remembered per site)",
    refresh: "Refresh",
    openExternal: "Open in New Tab ↗",
    openExternalTitle: "Open source in a new tab",
    close: "Close",
    showSummary: "Summary ▾",
    hideSummary: "Summary ▴",
    prev: "Prev",
    next: "Next",
    atFirst: "First item",
    atLast: "Last item",
    wheelPrevHint: "Scroll up",
    wheelNextHint: "Scroll down",
    escCloseHint: "Close",
    loading: "Loading preview...",
    unavailable: "No preview URL available",
    fallbackNotice: "Blocked from framing by source site?",
  },
};

const copy = computed(
  () => COPY_BY_LOCALE[locale.value] || COPY_BY_LOCALE.en,
);

const popoutTooltip = computed(() =>
  props.controller.popoutActive.value
    ? copy.value.popoutSyncedTitle
    : copy.value.popoutTitle,
);

const activeLayout = computed(() =>
  resolveMockupDefaultLayout({
    sourceName: payload.value?.sourceName || "",
    targetUrl: activeEmbedUrl.value || payload.value?.externalUrl || "",
    viewMode: viewMode.value,
    probeLayout: probeResult.value?.layout || "",
    blocked: showBlockedCard.value,
    hostOverride: hostLayoutOverride.value,
  }),
);

const layoutToggleTitle = computed(() =>
  activeLayout.value === "widescreen"
    ? copy.value.switchToPortrait
    : copy.value.switchToWidescreen,
);

const activeCustomSize = computed(() =>
  activeLayout.value === "widescreen"
    ? widescreenCustomSize.value
    : portraitCustomSize.value,
);

const dimensions = computed(() =>
  resolveMockupViewportDimensions({
    presetId: "custom",
    layout: activeLayout.value,
    customSize: activeCustomSize.value,
    viewportWidth: props.viewportWidth,
    viewportHeight: props.viewportHeight,
  }),
);

const isWidescreen = computed(() => activeLayout.value === "widescreen");

const bezelFrameWidth = computed(() => dimensions.value.width + 12);
const showSideNav = computed(
  () => !isWidescreen.value && props.viewportWidth >= bezelFrameWidth.value + 120,
);

const themeVars = computed(() =>
  isDarkTheme.value
    ? {
        "--mockup-surface": "#1a1b21",
        "--mockup-surface-elevated": "#22242d",
        "--mockup-screen-bg": "#131419",
        "--mockup-text": "rgba(255, 255, 255, 0.93)",
        "--mockup-text-muted": "rgba(255, 255, 255, 0.66)",
        "--mockup-border": "rgba(255, 255, 255, 0.12)",
        "--mockup-pill-bg": "rgba(255, 255, 255, 0.08)",
        "--mockup-active-bg": "#323544",
        "--mockup-active-text": "#ffffff",
        "--mockup-side-bg": "rgba(26, 27, 33, 0.88)",
      }
    : {
        "--mockup-surface": "#f7f8fa",
        "--mockup-surface-elevated": "#eef0f5",
        "--mockup-screen-bg": "#ffffff",
        "--mockup-text": "#1f2225",
        "--mockup-text-muted": "rgba(31, 34, 37, 0.66)",
        "--mockup-border": "rgba(31, 34, 37, 0.1)",
        "--mockup-pill-bg": "rgba(31, 34, 37, 0.06)",
        "--mockup-active-bg": "#ffffff",
        "--mockup-active-text": "#1f2225",
        "--mockup-side-bg": "rgba(255, 255, 255, 0.92)",
      },
);

const shellStyle = computed(() => ({
  width: "auto",
  maxWidth: "calc(100vw - 24px)",
  ...themeVars.value,
}));

const bezelStyle = computed(() => ({
  width: `${bezelFrameWidth.value}px`,
  borderRadius: "20px",
  "--mockup-screen-height": `${dimensions.value.height}px`,
  "--mockup-screen-radius": "14px",
}));

const formattedHeat = computed(() => {
  const value = payload.value?.hot;
  if (value === null || value === undefined || value === "") return "";
  return formatCompactMetric(value, locale.value);
});

const prevItemTitle = computed(() => {
  const item = props.controller.prevItem.value;
  return item?.title ? `${copy.value.prev}：${item.title}` : "";
});

const nextItemTitle = computed(() => {
  const item = props.controller.nextItem.value;
  return item?.title ? `${copy.value.next}：${item.title}` : "";
});

let wheelDeltaAccum = 0;
let lastWheelAt = 0;
let wheelCooldownUntil = 0;

const resetWheelState = () => {
  wheelDeltaAccum = 0;
  lastWheelAt = 0;
  wheelCooldownUntil = 0;
};

const handleStageWheel = (event) => {
  if (!props.controller.show.value || props.controller.total.value <= 1 || isResizing.value) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY) || event.deltaY === 0) return;
  const scrollHost =
    event.target instanceof Element
      ? event.target.closest(".device-blocked-card")
      : null;
  if (scrollHost && scrollHost.scrollHeight > scrollHost.clientHeight + 2) {
    const atTop = scrollHost.scrollTop <= 2;
    const atBottom =
      scrollHost.scrollTop + scrollHost.clientHeight >= scrollHost.scrollHeight - 2;
    if ((event.deltaY < 0 && !atTop) || (event.deltaY > 0 && !atBottom)) {
      wheelDeltaAccum = 0;
      return;
    }
  }
  event.preventDefault();
  const now = Date.now();
  if (now < wheelCooldownUntil) return;
  if (now - lastWheelAt > 240) wheelDeltaAccum = 0;
  lastWheelAt = now;
  wheelDeltaAccum += event.deltaY;
  if (Math.abs(wheelDeltaAccum) < 42) return;
  const direction = wheelDeltaAccum > 0 ? 1 : -1;
  wheelDeltaAccum = 0;
  wheelCooldownUntil = now + 320;
  if (direction > 0) {
    if (props.controller.hasNext.value) goNext();
  } else if (props.controller.hasPrev.value) {
    goPrev();
  }
};

const iframeKey = computed(
  () => `${props.controller.generation.value}:${viewMode.value}:${reloadSeed.value}`,
);

const applyCustomSize = (nextSize, persist = true, targetLayout = activeLayout.value) => {
  const layoutKey = targetLayout === "widescreen" ? "widescreen" : "portrait";
  const normalized = persist
    ? saveCustomMockupSize(nextSize, layoutKey)
    : normalizeCustomMockupSize(nextSize, layoutKey);
  if (layoutKey === "widescreen") {
    widescreenCustomSize.value = normalized;
  } else {
    portraitCustomSize.value = normalized;
  }
  return normalized;
};

const resetToDefaultSize = () => {
  const layoutKey = activeLayout.value;
  const defaults =
    layoutKey === "widescreen"
      ? WEIBO_MOCKUP_WIDESCREEN_BOUNDS
      : WEIBO_MOCKUP_CUSTOM_BOUNDS;
  applyCustomSize(
    {
      width: defaults.defaultWidth,
      height: defaults.defaultHeight,
    },
    true,
    layoutKey,
  );
};

const stopResize = () => {
  isResizing.value = false;
  if (dragCleanup) {
    dragCleanup();
    dragCleanup = null;
  }
};

const startResize = (event) => {
  if (event.button !== 0 || typeof window === "undefined") return;
  event.preventDefault();
  stopResize();
  const startX = event.clientX;
  const startY = event.clientY;
  const baseWidth = dimensions.value.width;
  const baseHeight = dimensions.value.height;
  const resizeLayout = activeLayout.value;
  isResizing.value = true;

  const onMove = (moveEvent) => {
    const dx = (moveEvent.clientX - startX) * 2;
    const dy = (moveEvent.clientY - startY) * 2;
    applyCustomSize(
      {
        width: baseWidth + dx,
        height: baseHeight + dy,
      },
      false,
      resizeLayout,
    );
  };

  const onUp = () => {
    saveCustomMockupSize(
      resizeLayout === "widescreen"
        ? widescreenCustomSize.value
        : portraitCustomSize.value,
      resizeLayout,
    );
    stopResize();
  };

  window.addEventListener("pointermove", onMove, true);
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onUp, true);
  dragCleanup = () => {
    window.removeEventListener("pointermove", onMove, true);
    window.removeEventListener("pointerup", onUp, true);
    window.removeEventListener("pointercancel", onUp, true);
  };
};

const clearSlowTimer = () => {
  if (slowTimer) {
    window.clearTimeout(slowTimer);
    slowTimer = null;
  }
};

const abortPreviewProbe = () => {
  probeRequestSeq += 1;
  if (probeAbortController) {
    probeAbortController.abort();
    probeAbortController = null;
  }
};

const runPreviewProbe = async (targetUrl) => {
  abortPreviewProbe();
  if (!targetUrl || blockedHostInfo.value.blocked || typeof fetch !== "function") {
    probePending.value = false;
    probeResult.value = null;
    resetLoadState();
    return;
  }
  const cacheKey = getClientProbeKey(targetUrl);
  const cached = cacheKey ? clientProbeCache.get(cacheKey) : null;
  if (cached && Date.now() - cached.at < CLIENT_PROBE_CACHE_TTL_MS) {
    probePending.value = false;
    probeResult.value = cached.data;
    resetLoadState();
    return;
  }

  const seq = probeRequestSeq;
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  probeAbortController = controller;
  probePending.value = true;
  probeResult.value = null;
  clearSlowTimer();
  iframeLoading.value = false;

  const timer =
    typeof window !== "undefined" && controller
      ? window.setTimeout(() => controller.abort(), CLIENT_PROBE_TIMEOUT_MS)
      : null;
  try {
    const response = await fetch(
      `/api/preview-probe?url=${encodeURIComponent(targetUrl)}`,
      {
        method: "GET",
        headers: { Accept: "application/json" },
        ...(controller ? { signal: controller.signal } : {}),
      },
    );
    if (seq !== probeRequestSeq) return;
    const data = response.ok ? await response.json().catch(() => null) : null;
    if (seq !== probeRequestSeq) return;
    if (data && data.ok === true && !data.inconclusive) {
      if (cacheKey) {
        if (clientProbeCache.size >= 200) {
          const oldest = clientProbeCache.keys().next().value;
          if (oldest) clientProbeCache.delete(oldest);
        }
        clientProbeCache.set(cacheKey, { at: Date.now(), data });
      }
      probeResult.value = data;
    } else {
      // Never dump users blindly into an unverified iframe on timeout/probe failure (causes blank white frames on iPad Safari).
      probeResult.value = {
        embeddable: false,
        inconclusive: true,
        reason: data?.reason || "probe-timeout",
        layout: "widescreen",
      };
    }
  } catch {
    if (seq !== probeRequestSeq) return;
    probeResult.value = {
      embeddable: false,
      inconclusive: true,
      reason: "probe-timeout",
      layout: "widescreen",
    };
  } finally {
    if (timer) window.clearTimeout(timer);
    if (seq === probeRequestSeq) {
      probePending.value = false;
      probeAbortController = null;
      resetLoadState();
    }
  }
};

const resetLoadState = () => {
  clearSlowTimer();
  const willRenderIframe = Boolean(
    activeEmbedUrl.value && !showBlockedCard.value && !probePending.value,
  );
  iframeLoading.value = willRenderIframe;
  iframeError.value = false;
  iframeSlowHint.value = false;
  if (willRenderIframe && typeof window !== "undefined") {
    slowTimer = window.setTimeout(() => {
      if (props.controller.show.value && iframeLoading.value) {
        iframeSlowHint.value = true;
      }
    }, 7000);
  }
};

watch(
  () => [props.controller.generation.value, viewMode.value],
  () => {
    coverError.value = false;
  },
);

watch(
  () => [props.controller.generation.value, props.controller.show.value, activeEmbedUrl.value],
  ([, isOpen, embedUrl]) => {
    if (isOpen) {
      summaryExpanded.value = readSavedMockupSummaryExpanded();
      runPreviewProbe(embedUrl);
      if (popoutTargetUrl.value) {
        props.controller.syncPopoutIfOpen(popoutTargetUrl.value, {
          sourceName: payload.value?.sourceName || "",
          viewMode: viewMode.value,
        });
      }
    } else {
      abortPreviewProbe();
      probePending.value = false;
      probeResult.value = null;
      stopResize();
      clearSlowTimer();
      resetWheelState();
    }
  },
  { immediate: true },
);

const toggleLayoutMode = () => {
  const host = currentProbeHost.value;
  if (!host) return;
  const next = activeLayout.value === "widescreen" ? "portrait" : "widescreen";
  saveHostMockupLayout(host, next);
  hostLayoutVersion.value += 1;
};

const selectViewMode = (mode) => {
  if (mode !== "mobile" && mode !== "desktop") return;
  viewMode.value = mode;
  saveMockupViewMode(mode);
  resetLoadState();
};

const openSidePopout = () => {
  if (!popoutTargetUrl.value) return;
  props.controller.openPopout(popoutTargetUrl.value, {
    sourceName: payload.value?.sourceName || "",
    viewMode: viewMode.value,
    focus: true,
  });
};

const toggleSummary = () => {
  summaryExpanded.value = !summaryExpanded.value;
  saveMockupSummaryExpanded(summaryExpanded.value);
};

const reloadIframe = () => {
  reloadSeed.value += 1;
  resetLoadState();
};

const goPrev = () => {
  props.controller.prev();
};

const goNext = () => {
  props.controller.next();
};

const detectWebkitSilentBlockedFrame = () => {
  if (typeof window === "undefined") return false;
  const iframeEl = previewIframeRef.value;
  if (!iframeEl || !activeEmbedUrl.value) return false;
  let targetOrigin = "";
  try {
    targetOrigin = new URL(activeEmbedUrl.value).origin;
  } catch {
    return false;
  }
  if (!targetOrigin || targetOrigin === window.location.origin) return false;
  try {
    // Valid cross-origin iframes throw SecurityError when accessing contentDocument.
    // Safari / iPadOS WebKit leaves XFO/CSP-blocked iframes on same-origin about:blank instead.
    const doc = iframeEl.contentDocument;
    if (!doc) return false;
    const docUrl = String(doc.URL || doc.location?.href || "");
    const emptyBody =
      !doc.body ||
      (!doc.body.children.length && !String(doc.body.textContent || "").trim());
    return !docUrl || docUrl === "about:blank" || emptyBody;
  } catch {
    return false;
  }
};

const handleIframeLoad = () => {
  iframeLoading.value = false;
  iframeError.value = false;
  iframeSlowHint.value = false;
  clearSlowTimer();
  if (detectWebkitSilentBlockedFrame()) {
    probeResult.value = {
      ok: true,
      embeddable: false,
      reason: "webkit-blank-frame",
      layout: activeLayout.value,
    };
  }
};

const handleIframeError = () => {
  iframeLoading.value = false;
  iframeError.value = true;
  clearSlowTimer();
  probeResult.value = {
    ok: true,
    embeddable: false,
    reason: "iframe-error",
    layout: activeLayout.value,
  };
};

const isEditableTarget = (target) => {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
};

const handleKeydown = (event) => {
  if (event.isComposing || !props.controller.show.value) return;
  if (document.querySelector(".n-image-preview-container")) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopImmediatePropagation?.();
    event.stopPropagation();
    props.controller.close();
    return;
  }
  if (
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    isEditableTarget(event.target)
  ) {
    return;
  }
  if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
    event.preventDefault();
    goPrev();
  } else if (event.key === "ArrowDown" || event.key === "ArrowRight") {
    event.preventDefault();
    goNext();
  }
};

onMounted(() => window.addEventListener("keydown", handleKeydown, true));
onBeforeUnmount(() => {
  abortPreviewProbe();
  stopResize();
  clearSlowTimer();
  window.removeEventListener("keydown", handleKeydown, true);
});
</script>

<style scoped>
.source-mockup-stage,
.source-mockup-stage.n-modal {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  outline: none;
  margin: 0 auto;
  background: transparent;
  box-shadow: none;
  border: 0;
  border-radius: 0;
  padding: 0;
}

.source-mockup-stage.is-widescreen {
  flex-direction: column;
  gap: 10px;
}

.mockup-tip-anchor {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.mockup-side-nav {
  width: 44px;
  height: 44px;
  border-radius: 999px;
  border: 1px solid var(--mockup-border);
  background: var(--mockup-side-bg);
  color: var(--mockup-text);
  font-size: 24px;
  font-weight: 600;
  line-height: 1;
  display: grid;
  place-items: center;
  cursor: pointer;
  flex-shrink: 0;
  backdrop-filter: blur(10px);
  transition: transform 140ms ease, opacity 140ms ease, background-color 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease;
}

.mockup-side-nav:hover:not(:disabled) {
  transform: scale(1.07);
  background: rgba(234, 68, 77, 0.16);
  border-color: rgba(234, 68, 77, 0.46);
  color: #ff4d5e;
  box-shadow: 0 8px 22px rgba(234, 68, 77, 0.26);
}

.mockup-side-nav:disabled {
  opacity: 0.34;
  cursor: not-allowed;
  background: var(--mockup-side-bg);
  color: var(--mockup-text-muted);
  border-color: var(--mockup-border);
  box-shadow: none;
}

.mockup-bottom-nav {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 6px 8px;
  border-radius: 999px;
  background: var(--mockup-side-bg);
  border: 1px solid var(--mockup-border);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(10px);
}

.mockup-bottom-nav__btn {
  height: 34px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid rgba(234, 68, 77, 0.34);
  background: rgba(234, 68, 77, 0.12);
  color: #ea444d;
  font-size: 13px;
  font-weight: 650;
  line-height: 1;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: transform 140ms ease, background-color 140ms ease, border-color 140ms ease, color 140ms ease, box-shadow 140ms ease, opacity 140ms ease;
}

.mockup-bottom-nav__btn:hover:not(:disabled) {
  transform: translateY(-1px);
  background: rgba(234, 68, 77, 0.2);
  border-color: rgba(234, 68, 77, 0.5);
  color: #ff4d5e;
  box-shadow: 0 4px 14px rgba(234, 68, 77, 0.24);
}

.mockup-bottom-nav__btn:disabled {
  opacity: 0.36;
  cursor: not-allowed;
  background: var(--mockup-pill-bg);
  color: var(--mockup-text-muted);
  border-color: var(--mockup-border);
  box-shadow: none;
}

.mockup-bottom-nav__counter {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--mockup-text);
  font-variant-numeric: tabular-nums;
  min-width: 48px;
  text-align: center;
}

.source-mockup-bezel {
  position: relative;
  box-sizing: border-box;
  padding: 6px;
  background: linear-gradient(160deg, #2b2d36 0%, #15161b 100%);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow:
    0 24px 60px rgba(0, 0, 0, 0.48),
    inset 0 0 0 1px rgba(255, 255, 255, 0.05);
  transition: width 200ms ease;
}

.source-mockup-bezel.is-resizing {
  transition: none;
}

.device-screen {
  display: flex;
  flex-direction: column;
  height: var(--mockup-screen-height, 670px);
  border-radius: var(--mockup-screen-radius, 14px);
  overflow: hidden;
  background: var(--mockup-screen-bg);
  color: var(--mockup-text);
  border: 1px solid var(--mockup-border);
}

.device-header {
  position: relative;
  z-index: 10;
  transform: translateZ(0);
  display: flex;
  flex-direction: column;
  background: var(--mockup-surface);
  color: var(--mockup-text);
  border-bottom: 1px solid var(--mockup-border);
  flex-shrink: 0;
}

.device-header__controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  min-height: 36px;
  box-sizing: border-box;
}

.device-header__left,
.device-header__right {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  flex-wrap: nowrap;
}

.device-source-pill {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(230, 22, 45, 0.16);
  color: #ff4d5e;
  white-space: nowrap;
  max-width: 96px;
  overflow: hidden;
  text-overflow: ellipsis;
}

.device-view-switch,
.device-step-group {
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 6px;
  background: var(--mockup-pill-bg);
  white-space: nowrap;
}

.device-view-btn,
.device-step-btn,
.device-icon-btn,
.device-summary-toggle,
.device-fallback-popout,
.device-blocked-primary-btn {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}

.device-view-btn {
  font-size: 10.5px;
  padding: 1px 6px;
  border-radius: 4px;
  color: var(--mockup-text-muted);
  white-space: nowrap;
}

.device-view-btn.is-active {
  background: var(--mockup-active-bg);
  color: var(--mockup-active-text);
  font-weight: 600;
}

.device-step-btn {
  width: 18px;
  height: 20px;
  border-radius: 5px;
  display: grid;
  place-items: center;
  font-size: 13px;
  line-height: 1;
  color: var(--mockup-text);
}

.device-step-btn:hover:not(:disabled) {
  background: var(--mockup-active-bg);
}

.device-step-btn:disabled {
  opacity: 0.34;
  cursor: not-allowed;
}

.device-step-counter {
  font-size: 11px;
  font-weight: 600;
  padding: 0 3px;
  color: var(--mockup-text-muted);
  font-variant-numeric: tabular-nums;
}

.device-icon-btn {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  display: inline-grid;
  place-items: center;
  background: var(--mockup-pill-bg);
  color: var(--mockup-text);
  text-decoration: none;
  flex-shrink: 0;
  transition: background-color 140ms ease, color 140ms ease;
}

.device-icon-btn svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.device-icon-btn:hover {
  background: var(--mockup-active-bg);
}

.device-icon-btn.is-popout-active {
  background: rgba(16, 185, 129, 0.16);
  color: #10b981;
}

.device-external-icon {
  color: #ff4d5e;
}

.device-header__topic {
  padding: 6px 10px 8px;
  border-top: 1px solid var(--mockup-border);
  background: var(--mockup-surface-elevated);
}

.device-topic-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.device-topic-title {
  flex: 1;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--mockup-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.device-topic-heat {
  font-size: 11px;
  font-weight: 600;
  color: #ff6b6b;
  white-space: nowrap;
  flex-shrink: 0;
}

.device-summary-toggle {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 5px;
  border: 1px solid var(--mockup-border);
  background: var(--mockup-pill-bg);
  color: var(--mockup-text-muted);
  white-space: nowrap;
  flex-shrink: 0;
}

.device-context-desc {
  margin: 5px 0 0;
  font-size: 11.5px;
  line-height: 1.45;
  min-height: calc(2 * 1.45em);
  color: var(--mockup-text-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.device-context-desc.is-wide {
  min-height: calc(3 * 1.45em);
  -webkit-line-clamp: 3;
}

.device-fallback-inline {
  margin-top: 5px;
  padding-top: 5px;
  border-top: 1px dashed var(--mockup-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 11px;
  color: var(--mockup-text-muted);
}

.device-fallback-inline a {
  color: #ff4d5e;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
}

.device-fallback-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.device-fallback-popout {
  font-size: 11px;
  font-weight: 600;
  padding: 2px 7px;
  border-radius: 5px;
  background: var(--mockup-pill-bg);
  color: var(--mockup-text);
  white-space: nowrap;
}

.device-screen-body {
  position: relative;
  z-index: 1;
  isolation: isolate;
  contain: layout size paint;
  clip-path: inset(0);
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: var(--mockup-screen-bg);
}

.device-blocked-card {
  height: 100%;
  width: 100%;
  max-width: 100%;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 14px 16px 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 12px;
  background: var(--mockup-screen-bg);
  color: var(--mockup-text);
}

.device-blocked-footer {
  margin-top: auto;
  padding-top: 6px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}

.device-blocked-badge {
  width: 100%;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.12);
  color: #f59e0b;
  font-size: 11.5px;
  line-height: 1.45;
  font-weight: 500;
  text-align: center;
  box-sizing: border-box;
}

.device-blocked-cover {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: min(400px, 56vh);
  margin: 0 auto;
  border-radius: 10px;
  object-fit: contain;
}

.device-blocked-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  min-width: 0;
}

.device-blocked-title {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-size: 15.5px;
  line-height: 1.45;
  font-weight: 700;
  color: var(--mockup-text);
  overflow-wrap: anywhere;
}

.device-blocked-heat {
  font-size: 12px;
  font-weight: 600;
  color: #ff6b6b;
  white-space: nowrap;
  padding-top: 2px;
  flex-shrink: 0;
}

.device-blocked-desc {
  margin: 0;
  font-size: 13px;
  line-height: 1.65;
  color: var(--mockup-text-muted);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.device-blocked-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  width: 100%;
}

.device-blocked-primary-btn,
.device-blocked-secondary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex: 1 1 0;
  min-width: 0;
  padding: 9px 10px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  box-sizing: border-box;
}

.device-blocked-primary-btn {
  background: #e6162d;
  color: #fff;
}

.device-blocked-primary-btn:hover {
  filter: brightness(1.06);
}

.device-blocked-secondary-btn,
.device-empty-external-btn {
  background: var(--mockup-pill-bg);
  color: var(--mockup-text);
  border: 1px solid var(--mockup-border);
}

.device-blocked-secondary-btn:hover,
.device-empty-external-btn:hover {
  background: var(--mockup-active-bg);
}

.device-empty-external-btn {
  display: inline-flex;
  align-items: center;
  padding: 7px 12px;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
}

.device-loading-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: var(--mockup-screen-bg);
  color: var(--mockup-text-muted);
  font-size: 12.5px;
  pointer-events: none;
}

.device-loading-spinner {
  width: 22px;
  height: 22px;
  border-radius: 999px;
  border: 2.5px solid rgba(230, 22, 45, 0.22);
  border-top-color: #e6162d;
  animation: mockup-spin 0.8s linear infinite;
}

@keyframes mockup-spin {
  to {
    transform: rotate(360deg);
  }
}

.device-iframe {
  position: absolute;
  inset: 0;
  z-index: 1;
  clip-path: inset(0);
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
  background: var(--mockup-screen-bg);
}

.device-iframe.is-resizing {
  pointer-events: none;
}

.device-empty-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 20px;
  text-align: center;
  color: var(--mockup-text);
}

.device-resize-handle {
  position: absolute;
  right: 2px;
  bottom: 2px;
  z-index: 20;
  width: 18px;
  height: 18px;
  padding: 0;
  border: 0;
  border-radius: 4px 0 12px 0;
  background: transparent;
  cursor: nwse-resize;
}

.device-resize-handle::after {
  content: "";
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 8px;
  height: 8px;
  border-right: 2px solid rgba(255, 255, 255, 0.36);
  border-bottom: 2px solid rgba(255, 255, 255, 0.36);
  border-bottom-right-radius: 3px;
  transition: border-color 140ms ease;
}

.device-resize-handle:hover::after {
  border-right-color: #ff4d5e;
  border-bottom-color: #ff4d5e;
}
</style>

<style>
.mockup-nav-tooltip {
  display: flex;
  flex-direction: column;
  gap: 5px;
  max-width: 240px;
  padding: 2px 1px;
}

.mockup-nav-tooltip__title {
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.mockup-nav-tooltip__keys {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 11px;
  opacity: 0.86;
  line-height: 1.3;
}

.mockup-nav-tooltip__keys kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 17px;
  padding: 0 4px;
  border-radius: 4px;
  border: 1px solid rgba(255, 255, 255, 0.26);
  background: rgba(255, 255, 255, 0.12);
  font-family: inherit;
  font-size: 10.5px;
  font-weight: 600;
  line-height: 1;
}

.mockup-nav-tooltip__sep {
  opacity: 0.5;
}
</style>
