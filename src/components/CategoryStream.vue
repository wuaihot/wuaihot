<template>
  <section
    ref="streamRoot"
    class="category-stream"
    :class="{
      'is-compact': store.compactMode,
      'shows-images': showImages,
      'shows-descriptions': showDescriptions,
      'is-minimal': minimalMode,
      'is-source-page': sourcePageMode, 'uses-global-navigation': !showSourceNavigation,
      'is-quick-preview': isQuickPreview,
      'is-xiaohongshu-source-page': isXiaohongshuSourcePage,
    }"
    :data-cover-presentation="sourcePageMode ? currentCoverPresentationMode : undefined"
    :style="streamStyle"
  >
    <div v-if="!props.sources.length" class="category-stream__empty">
      {{ copy.noSources }}
    </div>

    <div v-else class="category-stream__body">
      <aside v-if="showSourceNavigation" class="category-stream__rail category-stream__source-rail" :aria-label="copy.sourceNavigation">
        <div class="category-stream__rail-card">
          <div class="category-stream__rail-title">
            <strong>{{ copy.sourceNavigation }}</strong>
            <span>{{ props.sources.length }}</span>
          </div>
          <nav class="category-stream__toc" :aria-label="copy.sourceNavigation">
            <router-link
              v-for="source in props.sources"
              :key="source.name"
              class="category-stream__toc-source-link"
              :ref="(el) => setTocSourceRef(source.name, el)"
              :class="{ active: isActiveTocSource(source.name) }"
              :to="sourceNavigationPathFor(source)"
              :aria-current="isActiveTocSource(source.name) ? 'page' : undefined"
            >
              <img :src="getSourceLogo(source.name)" :alt="sourceLabelFor(source)" @error="handleLogoError" />
              <span>{{ sourceLabelFor(source) }}</span>
            </router-link>
          </nav>
        </div>
      </aside>

      <section class="category-stream__main">
        <header v-if="sourcePageMode && currentPageSource" class="category-stream__context">
          <div class="category-stream__context-top">
            <div class="category-stream__context-identity">
              <img :src="getSourceLogo(currentPageSource.name)" :alt="sourceLabelFor(currentPageSource)" @error="handleLogoError" />
              <div>
                <span>{{ sourceLabelFor(currentPageSource) }}</span>
                <h1>{{ currentVariantLabel }} </h1>
              </div>
            </div>
            <div class="category-stream__context-status">
              <RankingTimeFilter compact :source-name="currentPageSource.name" :active-variant="currentTocSubtype" :disabled="currentSourceLoading" @change="selectCurrentPeriod" />
              <span class="category-stream__status-dot" :class="{ loading: currentSourceLoading, degraded: isSocialSnapshotUnhealthy }"></span>
              <span>{{ statusText }}</span>
              <span v-if="sourceResults[currentPageSource.name]?.refreshFallback" class="category-stream__context-time is-refresh-fallback">{{ locale.startsWith('zh') ? '刷新暂未成功，保留上次数据' : 'Refresh unavailable; showing previous data' }}</span>
              <span v-if="currentUpdateTime" class="category-stream__context-time">{{ currentUpdateTime }}</span>
              <span v-if="currentXhsPgyHardStale" class="category-stream__context-time"> · {{ currentXhsPgyStaleText }}</span>
              <AiSocialHealth v-if="['ai-x-updates','ai-bluesky-updates'].includes(sourcePageSource) && sourceResults[sourcePageSource]?.mode==='snapshot'" :payload="sourceResults[sourcePageSource]" :locale="locale" />
              <button
                type="button"
                class="category-stream__context-refresh"
                :class="{ loading: currentSourceLoading }"
                :disabled="currentSourceLoading"
                :title="copy.refreshLatest"
                :aria-label="copy.refreshLatest"
                @click="refreshCurrentSource"
              >
                <Refresh aria-hidden="true" />
              </button>
              <n-popover v-if="failedCount" trigger="hover" placement="top-end" :show-arrow="false">
                <template #trigger>
                  <button type="button" class="category-stream__retry" @click="retryFailed">
                    {{ copy.retryFailed.replace("{count}", String(failedCount)) }}
                  </button>
                </template>
                <div class="category-stream__failed-popover">
                  <strong>{{ copy.failedSources }}</strong>
                  <span v-for="label in failedSourceLabels" :key="label">{{ label }}</span>
                </div>
              </n-popover>
            </div>
            <div v-if="!isQuickPreview" class="category-stream__settings-menu"><n-popover v-model:show="settingsPopoverOpen" trigger="click" placement="bottom-end" :show-arrow="false">
              <template #trigger><button type="button" class="category-stream__settings-trigger" :aria-label="copy.browseSettings">{{ copy.browseSettings }}</button></template>
              <RankingReaderSettings :copy="copy" :show-descriptions="showDescriptions" :show-images="showImages" :minimal-mode="minimalMode" :page-size="pageSize" :page-size-options="pageSizeOptions" @descriptions="setShowDescriptions" @images="setShowImages" @page-size="updatePageSize" />
            </n-popover></div>
          </div>

          <nav v-if="sourceTocItemCount(currentPageSource.name) > 1" class="category-stream__variant-nav" aria-label="榜单分类">
            <section
              v-for="group in sourceTocGroups(currentPageSource.name)"
              :key="group.key || group.label"
              class="category-stream__variant-group"
            >
              <span v-if="sourceTocGroups(currentPageSource.name).length > 1 && group.label" class="category-stream__variant-group-label">
                {{ group.label }}
              </span>
              <div class="category-stream__variant-tabs">
                <a
                  v-for="item in group.items || []"
                  :key="item.value"
                  class="category-stream__variant-tab"
                  :class="{ active: isActiveTocVariant(currentPageSource.name, item.value) }"
                  :href="router.resolve(sourceVariantPathFor(currentPageSource.name, item.value)).href"
                  @click="selectSourceVariant($event, currentPageSource.name, item.value)"
                  :aria-current="isActiveTocVariant(currentPageSource.name, item.value) ? 'page' : undefined"
                >
                  {{ item.label }}
                </a>
              </div>
            </section>
          </nav>
        </header>
        <AiModelCoverage v-if="sourcePageMode && sourcePageSource==='ai-model-board' && sourceResults[sourcePageSource]?.selectedType==='consensus'" :payload="sourceResults[sourcePageSource]" :locale="locale" />
        <n-alert
          v-if="consensusUnavailable"
          class="category-stream__consensus-unavailable"
          type="warning"
          :show-icon="false"
          role="status"
        >
          <template #header>{{ consensusNoticeCopy.title }}</template>
          <p>{{ consensusNoticeCopy.detail }}</p>
          <nav class="category-stream__consensus-alternatives" :aria-label="consensusNoticeCopy.independent">
            <span>{{ consensusNoticeCopy.independent }}：</span>
            <router-link :to="sourceVariantPathFor('ai-model-board', 'livebench')">{{ consensusNoticeCopy.livebench }}</router-link>
            <router-link :to="sourceVariantPathFor('ai-model-board', 'arena')">{{ consensusNoticeCopy.arena }}</router-link>
          </nav>
        </n-alert>

        <div v-if="!visibleEntries.length && pendingCount" class="category-stream__skeleton">
          <div v-for="index in 8" :key="index"></div>
        </div>
        <div v-else-if="!visibleEntries.length" class="category-stream__empty" :class="{ 'is-load-failed': failedCount && !queryText }">
          <template v-if="failedCount && !queryText">
            <span role="status">{{ copy.loadFailed }}</span>
            <button type="button" class="category-stream__retry-in-empty" @click="retryFailed">
              {{ copy.retryFailed.replace("{count}", String(failedCount)) }}
            </button>
          </template>
          <template v-else>{{ queryText ? copy.noSearchResults : copy.noEntries }}</template>
        </div>
        <div v-else class="category-stream__list">
          <article
            v-for="entry in pagedEntries"
            :key="entry.key"
            class="category-stream__row expandable-cover-row"
            :class="{ 'has-media': !minimalMode && showImages && Boolean(entry.cover) && !coverImageErrors[entry.cover] }"
            :data-cover-presentation="coverPresentationModeForEntry(entry)"
            @mouseenter="prepareRowCoverHover"
          >
            <div class="category-stream__rank" :class="rankTone(entry.rank, entry.isPinned)" :title="entry.isPinned ? '置顶' : undefined">
              <UiGlyph v-if="entry.isPinned" class="category-stream__pin-icon" name="pin" aria-hidden="true" />
              <template v-else>{{ entry.rank }}</template>
            </div>

            <div
              v-if="sourcePageMode && !minimalMode && showImages && entry.cover && !coverImageErrors[entry.cover]"
              class="category-stream__media is-cover is-previewable expandable-cover"
            >
              <n-image
                class="category-stream__preview-image expandable-cover__image"
                :src="coverSrc(entry.cover)"
                :preview-src="getCoverFullSrc(entry.cover)"
                :alt="coverPreviewLabel(entry)"
                lazy
                :object-fit="currentCoverObjectFit"
                :img-props="{ tabindex: 0, role: 'button', referrerpolicy: COVER_REFERRER_POLICY, 'data-cover-source': entry.cover, 'data-cover-sample-key': entry.coverPresentationSampleKey, onKeydown: handleCoverPreviewKeydown, onLoad: (event) => handleCoverImageLoad(event, entry), onError: (event) => hideBrokenMedia(event, entry.cover) }"
                @error="hideBrokenMedia($event, entry.cover)"
              />
            </div>
            <a
              v-else-if="!minimalMode && showImages && entry.cover && !coverImageErrors[entry.cover]"
              class="category-stream__media is-cover"
              :href="entry.href || undefined"
              :target="linkTarget"
              rel="noopener noreferrer nofollow"
              @click="handleStreamEntryClick(entry, $event)"
            >
              <img
                :src="coverSrc(entry.cover)"
                :referrerpolicy="COVER_REFERRER_POLICY"
                :data-cover-source="entry.cover"
                :data-cover-sample-key="entry.coverPresentationSampleKey"
                alt=""
                loading="lazy"
                @load="handleCoverImageLoad($event, entry)"
                @error="hideBrokenMedia($event, entry.cover)"
              />
            </a>

            <div class="category-stream__content-wrap">
              <a class="category-stream__content" :href="entry.href || undefined" :target="linkTarget" rel="noopener noreferrer nofollow" @click="handleStreamEntryClick(entry, $event)">
                <div class="category-stream__title-row">
                  <RankingBadgeGroup v-if="entry.inlinePrefixBadges.length" class="category-stream__badges is-prefix" :badges="entry.inlinePrefixBadges" semantic-categories />
                  <div class="category-stream__title" :class="aiQuotaResetTitleClasses(entry)">{{ entry.title }}</div>
                  <AiResetStatusBadge v-if="aiQuotaResetNotice(entry)" :status="aiQuotaResetStatus(entry)" :vendor="aiQuotaVendor(entry)" :locale="locale" />
                  <RankingBadgeGroup v-if="entry.suffixBadges.length" class="category-stream__badges is-suffix" :badges="entry.suffixBadges" :semantic-categories="entry.sourceName !== 'weibo'" :subtle-suffix="entry.sourceName !== 'weibo'" />
                  <span
                    v-if="entry.inlineMetric && entry.inlineMetric.kind !== 'heat'"
                    class="category-stream__inline-metric"
                    :class="`is-${entry.inlineMetric.kind || 'value'}`"
                    :title="entry.inlineMetric.kind === 'score' ? `${entry.inlineMetric.label} ${entry.inlineMetric.value}` : undefined"
                  >
                    <span v-if="entry.inlineMetric.kind !== 'score'">
                      {{ entry.inlineMetric.label }}
                    </span>
                    <strong>{{ entry.inlineMetric.value }}</strong>
                  </span>
  
                </div>
                <span
                  v-if="entry.displayArtist"
                  class="category-stream__artist notranslate"
                  translate="no"
                  :title="entry.displayArtist"
                >
                  <span class="category-stream__artist-name">{{ entry.displayArtist }}</span>
                </span>
                <p v-if="showDescriptions && entry.description" class="category-stream__desc">{{ entry.description }}</p>
                <div v-if="showDescriptions && entry.rankingMeta?.hasContent" class="category-stream__meta">
                  <span
                    v-for="metric in entry.rankingMeta.metrics"
                    :key="metric.key"
                    class="category-stream__metric"
                    :class="{ 'is-primary': isXiaohongshuSourcePage && metric.isPrimary && metric.key !== 'hot' }"
                  >
                    <span
                      v-if="metric.key === 'hot'"
                      class="category-stream__heat-label"
                      :aria-label="metric.label"
                    >
                      <n-icon :component="Fire" />
                    </span>
                    <span
                      v-else-if="isXiaohongshuSourcePage && XIAOHONGSHU_METRIC_ICONS[metric.key]"
                      class="category-stream__metric-icon"
                      :title="metric.label"
                      :aria-label="metric.label"
                    >
                      <n-icon :component="XIAOHONGSHU_METRIC_ICONS[metric.key]" />
                    </span>
                    <span v-else>{{ metric.label }}</span>
                    <strong>{{ metric.value }}</strong>
                  </span>
                  <span
                    v-for="meta in entry.rankingMeta.context"
                    :key="meta.key"
                    class="category-stream__context-meta"
                  >
                    {{ meta.label }} {{ meta.value }}
                  </span>
                </div>
              </a>
              <AiModelRowEvidence v-if="entry.aiModel?.evidence" :row="entry.aiModel" :locale="locale" />
              <AiSocialEventSources v-if="entry.extra?.socialPost?.eventGroup" :group="entry.extra.socialPost.eventGroup" :locale="locale" />
            </div>
          </article>
        </div>
        <nav v-if="pageCount > 1" class="category-stream__bottom-pagination" :aria-label="copy.pagination">
          <n-pagination size="small" :page="currentPage" :page-count="pageCount" :page-slot="5" @update:page="updatePage" />
        </nav>
      </section>

      <aside v-if="!isQuickPreview" class="category-stream__controls" :aria-label="copy.browseSettings">
        <RankingReaderSettings sidebar :copy="copy" :show-descriptions="showDescriptions" :show-images="showImages" :minimal-mode="minimalMode" :page-size="pageSize" :page-size-options="pageSizeOptions" @descriptions="setShowDescriptions" @images="setShowImages" @page-size="updatePageSize" />
      </aside>
    </div>
  </section>
</template>

<script setup>
import "@/styles/expandable-cover.css";
import {localizedPublicationUrl,publicationCover} from "@/utils/sourcePublicationPresentation.js";
import RankingTimeFilter from "./RankingTimeFilter.vue";
import AiModelCoverage from './AiModelCoverage.vue';
import AiSocialHealth from './AiSocialHealth.vue';
import {socialSnapshotStatusLabel,socialSourceHealthSummary} from '@/utils/aiSocialHealthPresentation.js';

import AiSocialEventSources from './AiSocialEventSources.vue';
import AiResetStatusBadge from './AiResetStatusBadge.vue';
import {aiQuotaResetNotice,aiQuotaResetStatus,aiQuotaResetTitleClasses,aiQuotaVendor} from '@/utils/aiQuotaReset.mjs';
import {restoreRankingEntityTitles} from '@/utils/rankingEntityTitles.mjs';
import RankingReaderSettings from "./RankingReaderSettings.vue";
import {
  computed,
  nextTick,
  onActivated,
  onDeactivated,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  toRaw,
  watch,
} from "vue";
import { useRankingReaderContext } from "@/composables/useRankingReaderContext";
import { useI18n } from "vue-i18n";
import { mainStore } from "@/store";
import { getSharedRanking, isRankingAdmissionFailure } from "@/utils/rankingCollection";
import {
  buildSourceSubtypeParams,
  getDefaultSourceSubtype,
  getSourceContentControlGroups,
  getSourceVariantOptions,
  readSourceSubtype,
  persistSourceSubtype,
  persistSourceContentPeriod,
  resolveSourceSubtype,
} from "@/utils/sourceSubtypes";
import {
  getSourceDisplayLabel,
  getSubtypeLabel,
  localizeSubtypeGroups,
} from "@/utils/sourceLabels";
import {
  buildRankPath,
  getLocaleFromRoute,
  normalizeLocale,
} from "@/utils/locale";
import {
  enhanceReadableResultTitles,
  shouldUseReadableTitleTranslation,
} from "@/utils/readableTitles";
import AiModelRowEvidence from "./AiModelRowEvidence.vue";
import { getSourceLogo, applySourceLogoFallbackOnce } from "@/utils/sourceLogos";
import { isMusicArtistSource } from "@/utils/musicSources";
import { COVER_REFERRER_POLICY, getCoverDisplaySrc, getCoverFullSrc } from "@/utils/imageProxy";
import { normalizeRankingBadges } from "@/utils/rankingBadges";
import RankingBadgeGroup from '@/components/RankingBadgeGroup.vue';
import UiGlyph from "@/components/ui/UiGlyph.vue";
import { Comment, Fire, Like, PreviewOpen, Refresh, Star } from "@icon-park/vue-next";
import { formatTime } from "@/utils/getTime";
import { isXhsPgyHardStale, xhsPgyStaleLabel } from "@/utils/xhsPgyFreshness.mjs";
import { getRankingItemMeta } from "@/utils/rankingItemMeta";
import { resolveRankingPreviewGovernance } from "@/utils/rankingPreviewGovernance.mjs";
import { DATA_REFRESH_EVENT } from "@/utils/dataRefresh";
import { useTrendsCatalogRevision } from "@/composables/useTrendsCatalogRevision";
import { useRankingNavigation } from "@/composables/useRankingNavigation";
import {
  COVER_PRESENTATION_MODES,
  inferCoverPresentationMode,
  resolveCoverPresentationMode,
} from "@/utils/coverPresentation";
import { applyExpandableCoverGeometry } from "@/utils/expandableCoverGeometry";
import { useSourceMockupPreview } from "@/composables/useSourceMockupPreview";
import {
  buildSourceMockupSession,
  isSourceMockupEligible,
  resolveSourceFallbackItemUrl,
} from "@/utils/weiboMobilePreview.mjs";
import { trackEvent } from "@/utils/track";

const sourceMockupPreview = useSourceMockupPreview();
const isStreamDesktop = () =>
  typeof window === "undefined" ? true : window.innerWidth > 680;
const handleStreamEntryClick = (entry, event) => {
  if (!entry?.href) {
    event.preventDefault();
    return;
  }
  if (
    !sourceMockupPreview ||
    !isSourceMockupEligible({
      enabled: store.mobileMockupPreview === true,
      sourceName: entry?.sourceName,
      desktop: isStreamDesktop(),
      event,
      item: entry,
      fallbackUrl: entry?.href,
    })
  ) {
    return;
  }
  event.preventDefault();
  trackEvent({
    event: "rank_item_click",
    source: entry.sourceName,
    subtype: sourceSubtypeFor(entry.sourceName),
    category: store.activeCategory,
    href: entry.href,
    meta: {
      itemId: entry.id,
      itemTitle: entry.title,
      rankIndex: entry.rank,
      openMode: "mobile-mockup",
    },
  });
  const streamEntries = visibleEntries.value.filter((candidate) =>
    isSourceMockupEligible({
      enabled: true,
      sourceName: candidate?.sourceName,
      desktop: true,
      item: candidate,
      fallbackUrl: candidate?.href,
    }),
  );
  const clickedIndex = streamEntries.findIndex(
    (candidate) => candidate.key === entry.key,
  );
  sourceMockupPreview.open(
    buildSourceMockupSession({
      items: streamEntries.length ? streamEntries : [entry],
      activeIndex: clickedIndex >= 0 ? clickedIndex : 0,
      getSourceName: (candidate) => candidate?.sourceName || entry.sourceName,
      getSourceLabel: (candidate) => candidate?.sourceLabel || entry.sourceLabel,
      getRank: (candidate, idx) => candidate?.rank || idx + 1,
      getFallbackUrl: (candidate) => candidate?.href || "",
    }),
    event.currentTarget,
  );
};

const props = defineProps({
  sources: { type: Array, default: () => [] },
  sourcePageSource: { type: String, default: "" },
  showSourceNavigation: { type: Boolean, default: true },
});

const streamRoot = ref(null);
const settingsPopoverOpen = ref(false);
let settingsResizeObserver;
onMounted(() => {
  if (isQuickPreview || typeof ResizeObserver === "undefined") return;
  settingsResizeObserver = new ResizeObserver(() => {
    const sidebar = streamRoot.value?.querySelector(".category-stream__controls");
    const sidebarVisible = sidebar && getComputedStyle(sidebar).display !== "none";
    if (sidebarVisible && settingsPopoverOpen.value) {
      const transferFocus = document.activeElement?.closest(".reader-settings");
      settingsPopoverOpen.value = false;
      if (transferFocus) nextTick(() => sidebar.querySelector('input[type="range"]')?.focus());
    } else if (sidebar?.contains(document.activeElement) && !sidebarVisible) {
      streamRoot.value?.querySelector(".category-stream__settings-trigger")?.focus();
    }
  });
  const detailContainer = streamRoot.value?.closest(".reading-shell");
  if (detailContainer) settingsResizeObserver.observe(detailContainer);
});
onBeforeUnmount(() => settingsResizeObserver?.disconnect());
const { route, router, isQuickPreview } = useRankingReaderContext();
const store = mainStore();
const rankingNavigation = isQuickPreview ? null : useRankingNavigation();
const readerActive = ref(true);
const canLoad = () => readerActive.value && (!props.sourcePageSource || (["list", "list-locale", "list-legacy"].includes(String(route.name || "")) && props.sourcePageSource === route.params.sourceSlug));
const coverImageErrors = reactive({});
const subtypeCatalogRevision = useTrendsCatalogRevision();
const { locale: i18nLocale } = useI18n({ useScope: "global" });
const locale = computed(() =>
  normalizeLocale(getLocaleFromRoute(route) || i18nLocale.value),
);

const COPY = {
  "zh-CN": {
    sources: "来源",
    sourceNavigation: "榜单来源",
    browseSettings: "浏览设置",
    sourceScope: "来源范围",
    perPage: "每页数量",
    pagination: "页码",
    display: "显示内容",
    summary: "摘要",
    images: "图片",
    minimalHint: "已进入单行快速浏览模式",
    allSources: "全部来源",
    selectedSources: "{selected}/{total}",
    rankRange: "每榜名次",
    failedSources: "失败来源",
    reset: "重置筛选",
    loaded: "已加载 {loaded}/{total} 个来源 · {entries} 条",
    loading: "正在加载 {loaded}/{total} 个来源 · {entries} 条",
    retryFailed: "重试失败来源（{count}）",
    noSources: "当前筛选没有可用来源",
    noEntries: "当前名次区间没有条目",
    loadFailed: "榜单加载失败，请重试",
    noSearchResults: "没有匹配当前搜索的条目",
    heat: "热度",
    refreshLatest: "刷新最新数据",
    previewImage: "查看完整图片",
  },
  en: {
    sources: "Sources",
    sourceNavigation: "Ranking sources",
    browseSettings: "Browse settings",
    sourceScope: "Source scope",
    perPage: "Per page",
    pagination: "Pages",
    display: "Display",
    summary: "Summary",
    images: "Images",
    minimalHint: "Single-line quick scan mode",
    allSources: "All sources",
    selectedSources: "{selected}/{total}",
    rankRange: "Per-source rank",
    failedSources: "Failed sources",
    reset: "Reset filters",
    loaded: "{loaded}/{total} sources loaded · {entries} items",
    loading: "Loading {loaded}/{total} sources · {entries} items",
    retryFailed: "Retry failed sources ({count})",
    noSources: "No sources in the current filter",
    noEntries: "No items in this rank range",
    loadFailed: "Unable to load rankings. Please retry.",
    noSearchResults: "No items match the current search",
    heat: "Heat",
    refreshLatest: "Refresh latest data",
    previewImage: "View full image",
  },
  "zh-TW": {
    sources: "來源",
    sourceNavigation: "榜單來源",
    browseSettings: "瀏覽設定",
    sourceScope: "來源範圍",
    perPage: "每頁數量",
    pagination: "頁碼",
    display: "顯示內容",
    summary: "摘要",
    images: "圖片",
    minimalHint: "已進入單行快速瀏覽模式",
    allSources: "全部來源",
    selectedSources: "{selected}/{total}",
    rankRange: "每榜名次",
    failedSources: "失敗來源",
    reset: "重設篩選",
    loaded: "已載入 {loaded}/{total} 個來源 · {entries} 條",
    loading: "正在載入 {loaded}/{total} 個來源 · {entries} 條",
    retryFailed: "重試失敗來源（{count}）",
    noSources: "目前篩選沒有可用來源",
    noEntries: "目前名次區間沒有條目",
    loadFailed: "榜單載入失敗，請重試",
    noSearchResults: "沒有符合目前搜尋的條目",
    heat: "熱度",
    refreshLatest: "重新整理最新資料",
    previewImage: "查看完整圖片",
  },
  ja: {
    sources: "ソース",
    sourceNavigation: "ランキングソース",
    browseSettings: "表示設定",
    sourceScope: "ソース範囲",
    perPage: "1ページ",
    pagination: "ページ",
    display: "表示内容",
    summary: "概要",
    images: "画像",
    minimalHint: "1行クイックスキャンモード",
    allSources: "すべてのソース",
    selectedSources: "{selected}/{total}",
    rankRange: "各ソース順位",
    failedSources: "失敗したソース",
    reset: "フィルターをリセット",
    loaded: "{loaded}/{total} ソース読み込み済み · {entries} 件",
    loading: "{loaded}/{total} ソースを読み込み中 · {entries} 件",
    retryFailed: "失敗したソースを再試行（{count}）",
    noSources: "現在の条件に利用可能なソースがありません",
    noEntries: "この順位範囲に項目がありません",
    loadFailed: "ランキングを読み込めませんでした。再試行してください。",
    noSearchResults: "検索条件に一致する項目がありません",
    heat: "注目度",
    refreshLatest: "最新データを更新",
    previewImage: "画像を拡大表示",
  },
  ko: {
    sources: "출처",
    sourceNavigation: "랭킹 출처",
    browseSettings: "보기 설정",
    sourceScope: "출처 범위",
    perPage: "페이지당",
    pagination: "페이지",
    display: "표시 내용",
    summary: "요약",
    images: "이미지",
    minimalHint: "한 줄 빠른 탐색 모드",
    allSources: "전체 출처",
    selectedSources: "{selected}/{total}",
    rankRange: "출처별 순위",
    failedSources: "실패한 출처",
    reset: "필터 초기화",
    loaded: "{loaded}/{total}개 출처 로드 · {entries}개",
    loading: "{loaded}/{total}개 출처 로드 중 · {entries}개",
    retryFailed: "실패한 출처 재시도 ({count})",
    noSources: "현재 필터에 사용 가능한 출처가 없습니다",
    noEntries: "현재 순위 범위에 항목이 없습니다",
    loadFailed: "랭킹을 불러오지 못했습니다. 다시 시도해 주세요.",
    noSearchResults: "현재 검색과 일치하는 항목이 없습니다",
    heat: "인기도",
    refreshLatest: "최신 데이터 새로고침",
    previewImage: "전체 이미지 보기",
  },
};
const copy = computed(() => COPY[locale.value] || COPY["zh-CN"]);

const sourceResults = reactive({});
const sourceStates = reactive({});
const sourceRequestVersions = Object.create(null);
const sourceLoadedAt = Object.create(null);

const API_LOCALIZED_SOURCE_NAMES = new Set([
  "ai-x-updates",
  "ai-bluesky-updates",
  "designarena",
  "clawhub",
  "clawhub-skills",
  "clawhub-plugins",
  "global-indexes",
]);

const queryString = (value) =>
  String(Array.isArray(value) ? value[0] || "" : value || "").trim();

const sourceQuery = computed(() => queryString(route.query.sources));
const sourcePageMode = computed(() => Boolean(props.sourcePageSource));
const isXiaohongshuSourcePage = computed(
  () => sourcePageMode.value && props.sourcePageSource === "xiaohongshu",
);
const XIAOHONGSHU_METRIC_ICONS = Object.freeze({
  views: PreviewOpen,
  likes: Like,
  comments: Comment,
  collects: Star,
});
const allowedSourceNames = computed(
  () => new Set(props.sources.map((item) => item.name)),
);
const selectedSourceNames = computed(() => {
  if (sourcePageMode.value) {
    return allowedSourceNames.value.has(props.sourcePageSource)
      ? [props.sourcePageSource]
      : [];
  }
  const raw = sourceQuery.value;
  if (raw && raw !== "all") {
    return [
      ...new Set(raw.split(",").map((item) => item.trim()).filter(Boolean)),
    ].filter((name) => allowedSourceNames.value.has(name));
  }
  return [];
});

const showingAllSources = computed(
  () =>
    !sourcePageMode.value &&
    (sourceQuery.value === "all" || selectedSourceNames.value.length === 0),
);

const activeSources = computed(() => {
  if (sourcePageMode.value) {
    return props.sources.filter((item) => item.name === props.sourcePageSource);
  }
  if (showingAllSources.value) return props.sources;
  if (!selectedSourceNames.value.length) return props.sources;
  const allowed = new Set(selectedSourceNames.value);
  return props.sources.filter((item) => allowed.has(item.name));
});

const normalizeRank = (value, fallback, max = 100) => {
  const raw = queryString(value);
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(1, Math.min(max, Math.round(parsed)));
};
const rankFrom = computed(() => normalizeRank(route.query.from, 1, 99));
const rankTo = computed(() =>
  Math.max(rankFrom.value, normalizeRank(route.query.to, 10, 100)),
);
const rankOptions = computed(() =>
  [5, 10, 20, 50].map((count) => ({
    value: count,
    label: `TOP ${count}`,
  })),
);
const PAGE_SIZE_VALUES = [20, 30, 50, 100];
const pageSize = computed(() => {
  const value = Number(queryString(route.query.size));
  return PAGE_SIZE_VALUES.includes(value) ? value : 30;
});
const pageSizeOptions = computed(() =>
  PAGE_SIZE_VALUES.map((value) => ({ value, label: String(value) })),
);
const currentPage = computed(() =>
  Math.max(1, Math.round(Number(queryString(route.query.page)) || 1)),
);
const replaceFilterQuery = (patch = {}) => {
  const query = { ...route.query };
  Object.entries(patch).forEach(([key, value]) => {
    if (value === null || typeof value === "undefined" || value === "") {
      delete query[key];
    } else {
      query[key] = String(value);
    }
  });
  delete query.page;
  router.replace({ path: route.path, query, hash: route.hash });
};
const updateRankTo = (value) => {
  const next = [5, 10, 20, 50].includes(Number(value)) ? Number(value) : 10;
  replaceFilterQuery({
    from: null,
    to: next === 10 ? null : next,
    order: null,
  });
};
const sourceFilterOptions = computed(() =>
  props.sources.map((source) => ({
    value: source.name,
    label: sourceLabelFor(source),
  })),
);
const sourceFilterValue = computed(() =>
  sourcePageMode.value || showingAllSources.value ? [] : selectedSourceNames.value,
);
const updateSourceFilter = (value = []) => {
  if (sourcePageMode.value) return;
  const next = [...new Set((Array.isArray(value) ? value : []).map(String))]
    .filter((name) => allowedSourceNames.value.has(name));
  replaceFilterQuery({
    sources: next.length && next.length < props.sources.length ? next.join(",") : null,
  });
};
const currentTocSourceName = computed(() =>
  sourcePageMode.value ? props.sourcePageSource : "",
);
const currentTocSubtype = computed(() => {
  subtypeCatalogRevision.value;
  const sourceName = currentTocSourceName.value;
  if (!sourceName) return "";
  const options = getSourceVariantOptions(sourceName);
  const requested = route.params?.subtypeSlug || route.query?.subtype;
  return (
    resolveSourceSubtype(options, requested || getDefaultSourceSubtype(sourceName)) ||
    getDefaultSourceSubtype(sourceName) ||
    ""
  );
});
const sourceTocGroups = (sourceName) => {
  subtypeCatalogRevision.value;
  const activeVariant = isActiveTocSource(sourceName)
    ? currentTocSubtype.value
    : getDefaultSourceSubtype(sourceName);
  return localizeSubtypeGroups(getSourceContentControlGroups(sourceName, activeVariant), locale.value)
    .map((group) => ({
      ...group,
      items: (group.items || []).filter((item) => item?.value),
    }))
    .filter((group) => group.items.length);
};
const sourceTocItemCount = (sourceName) =>
  sourceTocGroups(sourceName).reduce((total, group) => total + group.items.length, 0);
const tocSourceRefs = new Map();
const setTocSourceRef = (sourceName, el) => {
  if (el) tocSourceRefs.set(sourceName, el.$el || el);
  else tocSourceRefs.delete(sourceName);
};
const ensureActiveSourceVisible = () => {
  if (!sourcePageMode.value || !currentTocSourceName.value) return;
  const el = tocSourceRefs.get(currentTocSourceName.value);
  const container = el?.closest?.('.category-stream__rail-card');
  if (!el || !container) return;
  const itemRect = el.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  const headerOffset = 46;
  const visibleTop = containerRect.top + headerOffset;
  const visibleBottom = containerRect.bottom;
  if (itemRect.top >= visibleTop && itemRect.bottom <= visibleBottom) return;
  const delta = itemRect.top - visibleTop - Math.max(0, (containerRect.height - headerOffset - itemRect.height) / 2);
  container.scrollTop += delta;
};

const isActiveTocSource = (sourceName) => currentTocSourceName.value === sourceName;
const isActiveTocVariant = (sourceName, value) =>
  isActiveTocSource(sourceName) && currentTocSubtype.value === value;
const sourceNavigationPathFor = (source) => {
  subtypeCatalogRevision.value;
  const remembered = readSourceSubtype(source.name);
  const options = getSourceVariantOptions(source.name);
  const rememberedSubtype = options.length
    ? resolveSourceSubtype(options, remembered)
    : remembered;
  return buildRankPath(
    locale.value,
    source.name,
    rememberedSubtype || getDefaultSourceSubtype(source.name) || "",
  );
};
const selectCurrentPeriod = variant => {
  if (!isQuickPreview) {
    persistSourceSubtype(props.sourcePageSource,variant);
    persistSourceContentPeriod(props.sourcePageSource,variant);
  }
  router.push(sourceVariantPathFor(props.sourcePageSource,variant));
};
const sourceVariantPathFor = (sourceName, variant) => isQuickPreview
  ? { path: buildRankPath(locale.value, sourceName, variant || ""), query: route.query.scope ? { scope: route.query.scope } : {} }
  : rankingNavigation.nodeLocation({ sourceName, variant: variant || "", scope: rankingNavigation.scope.value });
const selectSourceVariant = (event, sourceName, variant) => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const resolved = resolveSourceSubtype(getSourceVariantOptions(sourceName), variant);
  if (!isQuickPreview && resolved) persistSourceSubtype(sourceName, resolved);
  router.push(sourceVariantPathFor(sourceName, variant));
};
const updatePageSize = (value) => {
  const next = PAGE_SIZE_VALUES.includes(Number(value)) ? Number(value) : 30;
  replaceFilterQuery({ size: next === 30 ? null : next });
};
const updatePage = (value) => {
  const next = Math.max(1, Math.round(Number(value) || 1));
  const query = { ...route.query };
  if (next > 1) query.page = String(next);
  else delete query.page;
  router.replace({ path: route.path, query, hash: route.hash });
};
const queryText = computed(() => queryString(route.query.q).toLowerCase());
const linkTarget = computed(() =>
  store.linkOpenType === "open" ? "_blank" : "_self",
);
const showImages = computed(() => {
  if (store.showImages === false) return false;
  return sourcePageMode.value
    ? store.showDetailImages !== false
    : store.showStreamImages !== false;
});
const showDescriptions = computed(() => store.showStreamDescriptions !== false);
const minimalMode = computed(() => !showImages.value && !showDescriptions.value);
const setShowImages = (value) => {
  const next = Boolean(value);
  if (next) store.showImages = true;
  if (sourcePageMode.value) store.showDetailImages = next;
  else store.showStreamImages = next;
};
const setShowDescriptions = (value) => {
  store.showStreamDescriptions = Boolean(value);
};
const streamStyle = computed(() => {
  const dark = store.siteTheme === "dark";
  return {
    "--category-stream-font-size": String(store.effectiveListFontSize) + "px",
    "--category-stream-compact-font-size":
      String(Math.max(12, Number(store.effectiveListFontSize || 16) - 2)) + "px",
    "--category-stream-primary": dark ? "#ff737a" : "#ea444d",
    "--category-stream-panel": dark ? "#18181c" : "#ffffff",
    "--category-stream-action": dark
      ? "rgba(255, 255, 255, 0.065)"
      : "rgba(31, 34, 37, 0.045)",
    "--category-stream-border": dark
      ? "rgba(255, 255, 255, 0.13)"
      : "rgba(31, 34, 37, 0.12)",
    "--category-stream-text": dark
      ? "rgba(255, 255, 255, 0.92)"
      : "rgba(31, 34, 37, 0.92)",
    "--category-stream-text-2": dark
      ? "rgba(255, 255, 255, 0.72)"
      : "rgba(31, 34, 37, 0.72)",
    "--category-stream-text-3": dark
      ? "rgba(255, 255, 255, 0.54)"
      : "rgba(31, 34, 37, 0.56)",
  };
});
const normalizeSearchText = (value = "") =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

const stripText = (value = "") =>
  String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();


const sourceSubtypeFor = (sourceName) => {
  subtypeCatalogRevision.value;
  const routeSubtype =
    sourcePageMode.value && sourceName === props.sourcePageSource
      ? route.params?.subtypeSlug || route.query?.subtype
      : "";
  return resolveSourceSubtype(
    getSourceVariantOptions(sourceName),
    routeSubtype || readSourceSubtype(sourceName),
  );
};

const buildSourceParams = (source) => {
  const subtype = sourceSubtypeFor(source.name);
  const params = buildSourceSubtypeParams(source.name, subtype);
  if (API_LOCALIZED_SOURCE_NAMES.has(source.name)) {
    params.locale = locale.value;
  }
  return params;
};

const sourceLabelFor = (source) =>
  getSourceDisplayLabel(
    source.name,
    locale.value,
    source.label || source.name,
  );
const currentPageSource = computed(() =>
  props.sources.find((source) => source.name === props.sourcePageSource) || null,
);
const sourceCoverPresentationMeta = (sourceName) =>
  props.sources.find((source) => source.name === sourceName) ||
  store.newsArr.find((source) => source.name === sourceName) ||
  null;
const defaultCoverPresentationMeta = (sourceName) =>
  store.defaultNewsArr.find((source) => source.name === sourceName) || null;
const configuredCoverPresentationModeForSource = (sourceName) =>
  resolveCoverPresentationMode(
    sourceCoverPresentationMeta(sourceName),
    defaultCoverPresentationMeta(sourceName),
  );
const configuredCoverPresentationMode = computed(() =>
  configuredCoverPresentationModeForSource(props.sourcePageSource),
);
const coverPresentationSamples = reactive({});
const coverPresentationSampleKeyFor = (sourceName, variant = "") => {
  const source = String(sourceName || "").trim();
  if (!source) return "";
  const normalizedVariant = String(variant || "default").trim() || "default";
  return `${source}::${normalizedVariant}`;
};
const currentCoverPresentationSampleKey = computed(() => {
  const sourceName = String(
    props.sourcePageSource || currentPageSource.value?.name || "",
  ).trim();
  if (!sourceName) return "";
  const resultVariant = sourceResults[sourceName]?.variant;
  return coverPresentationSampleKeyFor(
    sourceName,
    resultVariant || sourceSubtypeFor(sourceName),
  );
});
const inferredCoverPresentationMode = computed(() => {
  const key = currentCoverPresentationSampleKey.value;
  if (!key) return COVER_PRESENTATION_MODES.AUTO;
  return inferCoverPresentationMode(
    Object.values(coverPresentationSamples[key] || {}),
  );
});
const coverPresentationModeForEntry = (entry) => {
  const sourceName = String(entry?.sourceName || props.sourcePageSource || "").trim();
  if (!sourceName) return COVER_PRESENTATION_MODES.AUTO;
  const configured = configuredCoverPresentationModeForSource(sourceName);
  if (configured !== COVER_PRESENTATION_MODES.AUTO) return configured;
  const sampleKey =
    String(entry?.coverPresentationSampleKey || "").trim() ||
    coverPresentationSampleKeyFor(
      sourceName,
      sourceResults[sourceName]?.variant || sourceSubtypeFor(sourceName),
    );
  return inferCoverPresentationMode(
    Object.values(coverPresentationSamples[sampleKey] || {}),
  );
};
const currentCoverPresentationMode = computed(() => {
  const configured = configuredCoverPresentationMode.value;
  return configured === COVER_PRESENTATION_MODES.AUTO
    ? inferredCoverPresentationMode.value
    : configured;
});
const currentCoverObjectFit = computed(() => "contain");
const currentSourceLoading = computed(() =>
  Boolean(currentPageSource.value && sourceStates[currentPageSource.value.name] === "loading"),
);
const currentUpdateTime = computed(() => {
  void store.timeData;
  const source = currentPageSource.value;
  const result = source ? sourceResults[source.name] : null;
  // Source collection failures belong to the single AiSocialHealth control.
  // The snapshot's generatedAt is NOT the last source success, and repeating
  // collection warnings here creates an unshrinkable two-column header.
  if (['ai-x-updates','ai-bluesky-updates'].includes(source?.name) && result?.mode === 'snapshot') return "";
  const value = result?.updateTime;
  return value ? formatTime(value, locale.value) : "";
});
const currentXhsPgyHardStale = computed(() => {
  void store.timeData;
  const source = currentPageSource.value;
  return source ? isXhsPgyHardStale(source.name, currentTocSubtype.value,
    sourceResults[source.name]?.updateTime, Date.now()) : false;
});
const currentXhsPgyStaleText = computed(() => xhsPgyStaleLabel(locale.value));
const currentVariantLabel = computed(() => {
  const source = currentPageSource.value;
  if (!source) return "";
  const current = currentTocSubtype.value;
  const option = sourceTocGroups(source.name)
    .flatMap((group) => group.items || [])
    .find((item) => item.value === current);
  return option?.label || getSubtypeLabel(getSourceVariantOptions(source.name).find(o=>o.value===current),locale.value) || sourceLabelFor(source);
});
const sourcePathFor = (source) =>
  buildRankPath(locale.value, source.name, sourceSubtypeFor(source.name) || "");

const DETAIL_REQUEST_TIMEOUT_MS = 6000;
const DETAIL_FALLBACK_DELAY_MS = 600;
const CATEGORY_STREAM_COLLECTION_TTL_MS = 5 * 60 * 1000;
// The official X author feed is collected every five minutes. Its cards must
// not remain pinned to a previous snapshot when a cached category is revisited.
const SOCIAL_CARD_RECHECK_MS = 2 * 60 * 1000;
const LIVE_SOCIAL_SOURCES = new Set(['ai-x-updates','ai-bluesky-updates']);
const CATEGORY_STREAM_LOAD_CONCURRENCY = 6;

const loadSource = async (source, force = false) => {
  if (!canLoad()) return;
  if (sourceStates[source.name] === "loading") return;
  if (!force && sourceResults[source.name]) return;
  const requestVersion = (sourceRequestVersions[source.name] || 0) + 1;
  sourceRequestVersions[source.name] = requestVersion;
  sourceStates[source.name] = "loading";
  const useApi2 =
    source?.useApi2 || source?.api === 2 || source?.api === "api2";
  try {
    const response = await getSharedRanking(
      source.name,
      force,
      buildSourceParams(source),
      {
        useApi2,
        rankingLimit: sourcePageMode.value ? 100 : 20,
        forceNoCache: force,
        timeout: DETAIL_REQUEST_TIMEOUT_MS,
        fallbackDelay: DETAIL_FALLBACK_DELAY_MS,
        // Resolve queue priority at dispatch time. Newly opened source pages
        // take the next free slot ahead of offscreen directory cards, without
        // canceling, bypassing or increasing provider concurrency.
        priority: () => sourcePageMode.value && props.sourcePageSource === source.name ? 1000 : 0,
        collectionTtlMs: LIVE_SOCIAL_SOURCES.has(source.name)?SOCIAL_CARD_RECHECK_MS:CATEGORY_STREAM_COLLECTION_TTL_MS,
      },
    );
    if (sourceRequestVersions[source.name] !== requestVersion) return;
    if (response?.usedFallback && response?.fallbackSuccess && !useApi2) {
      store.setSourceApi2(source.name, true);
    }
    if (response?.result?.code !== 200) {
      sourceStates[source.name] = "failed";
      store.markUnavailable(source.name);
      return;
    }

    const result = restoreRankingEntityTitles(response.result, source.name);
    sourceResults[source.name] = result;
    sourceLoadedAt[source.name] = Date.now();
    sourceStates[source.name] = "loaded";
    store.markAvailable(source.name);

    if (shouldUseReadableTitleTranslation(source.name, locale.value)) {
      void enhanceReadableResultTitles(result, locale.value, {
        includeDescriptions: sourcePageMode.value && showDescriptions.value,
        limit: Math.min(50, Math.max(20, rankTo.value)),
        offset: 0,
        sourceName: source.name,
      })
        .then((enhancedResult) => {
          if (
            sourceRequestVersions[source.name] === requestVersion &&
            toRaw(sourceResults[source.name]) === result &&
            enhancedResult !== result
          ) {
            sourceResults[source.name] = enhancedResult;
          }
        })
        .catch(() => {
          // Provider data is already visible; readable titles are best effort.
        });
    }
  } catch (error) {
    if (sourceRequestVersions[source.name] !== requestVersion) return;
    if (isRankingAdmissionFailure(error)) delete sourceResults[source.name];
    sourceStates[source.name] = sourceResults[source.name] ? "loaded" : "failed";
    if (sourceResults[source.name]) sourceResults[source.name] = {...sourceResults[source.name],refreshFallback:true};
    else store.markUnavailable(source.name);
  }
};

const refreshCurrentSource = () => {
  const source = currentPageSource.value;
  if (!source || currentSourceLoading.value) return;
  void loadSource(source, true);
};

const loadActiveSources = async ({ forceFailed = false } = {}) => {
  if (!canLoad()) return;
  const queue = activeSources.value.filter((source) => {
    if (forceFailed) return sourceStates[source.name] === "failed";
    return !sourceResults[source.name] && sourceStates[source.name] !== "loading";
  });
  let cursor = 0;
  const worker = async () => {
    while (cursor < queue.length) {
      const source = queue[cursor++];
      await loadSource(source, forceFailed);
    }
  };
  await Promise.all(
    Array.from(
      {
        length: Math.min(
          CATEGORY_STREAM_LOAD_CONCURRENCY,
          Math.max(1, queue.length),
        ),
      },
      () => worker(),
    ),
  );
};

watch(
  () =>
    [
      locale.value,
      activeSources.value.map((item) => item.name).join("|"),
    ].join("::"),
  () => {
    void loadActiveSources();
  },
  { immediate: true, flush: "post" },
);

watch(
  () => currentTocSourceName.value,
  () => nextTick(ensureActiveSourceVisible),
  { immediate: true },
);

watch(
  () => [
    props.sourcePageSource,
    route.params?.subtypeSlug || "",
    route.query?.subtype || "",
  ],
  () => {
    if (!canLoad() || !sourcePageMode.value || !props.sourcePageSource) return;
    delete sourceResults[props.sourcePageSource];
    sourceStates[props.sourcePageSource] = "idle";
    void loadActiveSources();
    ensureActiveSourceVisible();
  },
  { flush: "post" },
);

watch(
  () => subtypeCatalogRevision.value,
  () => {
    const targets = sourcePageMode.value && props.sourcePageSource
      ? [props.sourcePageSource]
      : activeSources.value.map((source) => source.name);
    for (const sourceName of targets) {
      delete sourceResults[sourceName];
      sourceStates[sourceName] = "idle";
    }
    void loadActiveSources();
  },
);

const handleDataRefresh = async () => {
  if (!canLoad()) return;
  await Promise.all(activeSources.value.map((source) => loadSource(source, true)));
};

onMounted(() => {
  if (typeof window !== "undefined") {
    window.addEventListener(DATA_REFRESH_EVENT, handleDataRefresh);
  }
  nextTick(ensureActiveSourceVisible);
});

onActivated(() => {
  readerActive.value = true;
  window.removeEventListener(DATA_REFRESH_EVENT, handleDataRefresh);
  window.addEventListener(DATA_REFRESH_EVENT, handleDataRefresh);
  void loadActiveSources();
  // A KeepAlive category has in-memory cards. Reload only stale social source
  // cards; unrelated rankings, filters and user refresh preference are intact.
  for(const source of activeSources.value){
    if(!LIVE_SOCIAL_SOURCES.has(source.name)||!sourceResults[source.name]
      ||sourceStates[source.name]==='loading')continue;
    if(Date.now()-(sourceLoadedAt[source.name]||0)>=SOCIAL_CARD_RECHECK_MS)
      void loadSource(source,true);
  }
});
onDeactivated(() => {
  readerActive.value = false;
  for (const name of Object.keys(sourceStates)) {
    if (sourceStates[name] !== "loading") continue;
    sourceRequestVersions[name] = (sourceRequestVersions[name] || 0) + 1;
    sourceStates[name] = "idle";
  }
  window.removeEventListener(DATA_REFRESH_EVENT, handleDataRefresh);
});
onBeforeUnmount(() => {
  readerActive.value = false;
  if (typeof window !== "undefined") {
    window.removeEventListener(DATA_REFRESH_EVENT, handleDataRefresh);
  }
});

const sourceIndex = computed(
  () => new Map(props.sources.map((source, index) => [source.name, index])),
);

const entries = computed(() => {
  const output = [];
  activeSources.value.forEach((source) => {
    const result = sourceResults[source.name];
    const data = Array.isArray(result?.data) ? result.data : [];
    const sourceLabel = getSourceDisplayLabel(
      source.name,
      locale.value,
      source.label || result?.title || source.name,
    );
    let nextDisplayRank = 1;
    data.forEach((item) => {
      const rankingBadges = normalizeRankingBadges(item?.badges);
      const prefixBadges = rankingBadges.filter((badge) => badge.placement === "prefix");
      const suffixBadges = rankingBadges.filter((badge) => badge.placement !== "prefix");
      const isPinned = prefixBadges.some((badge) => badge.kind === "pinned");
      if (isPinned && !store.showPinnedRankings) return;
      const inlinePrefixBadges = prefixBadges.filter((badge) => badge.kind !== "pinned");
      const rank = isPinned ? null : nextDisplayRank++;
      if (
        !sourcePageMode.value &&
        !isPinned &&
        (rank < rankFrom.value || rank > rankTo.value)
      ) return;
      if (!sourcePageMode.value && isPinned && rankFrom.value > 1) return;
      const title = stripText(item?.title || item?.originalTitle || "");
      const description = stripText(item?.desc || item?.originalDesc || "");
      const hot = stripText(item?.hot || "");
      const href = localizedPublicationUrl(
        item?.url ||
          item?.mobileUrl ||
          resolveSourceFallbackItemUrl(item, source.name) ||
          "",
        locale.value,
      );
      const displayArtist = isMusicArtistSource(source.name)
        ? stripText(item?.author || "")
        : "";
      const rawRankingMeta = getRankingItemMeta(item, locale.value, {
        sourceName: source.name,
        variant: result?.variant || sourceSubtypeFor(source.name),
        authorVisible: Boolean(displayArtist),
      });
      const previewGovernance = resolveRankingPreviewGovernance({
        item: { ...item, displayTitle: title },
        rankingMeta: rawRankingMeta,
        sourceName: source.name,
        locale: locale.value,
        description,
        authorVisible: Boolean(displayArtist),
      });
      output.push({
        ...item,
        cover: publicationCover(item),
        key:
          String(item?.id || item?.url || item?.mobileUrl || title) +
          "::" +
          source.name +
          "::" +
          (isPinned ? "pinned" : rank),
        aiModel: item.extra?.aiModel,
        sourceName: source.name,
        sourceLabel,
        sourceLogo: getSourceLogo(source.name),
        sourceOrder: sourceIndex.value.get(source.name) ?? 9999,
        sourcePath: sourcePathFor(source),
        coverPresentationSampleKey: coverPresentationSampleKeyFor(
          source.name,
          result?.variant || sourceSubtypeFor(source.name),
        ),
        rank,
        isPinned,
        inlinePrefixBadges,
        suffixBadges,
        title,
        displayArtist,
        description: previewGovernance.description,
        hot,
        rankingMeta: previewGovernance.rankingMeta,
        inlineMetric: previewGovernance.inlineMetric,
        href,
      });
    });
  });
  output.sort(
    (left, right) =>
      left.sourceOrder - right.sourceOrder || left.rank - right.rank,
  );
  return output;
});

const visibleEntries = computed(() => {
  const query = queryText.value;
  if (!query) return entries.value;
  return entries.value.filter((entry) =>
    [
      entry.title,
      entry.description,
      entry.hot,
      entry.author,
      entry.inlineMetric
        ? `${entry.inlineMetric.label} ${entry.inlineMetric.value}`
        : "",
      entry.rankingMeta?.metrics?.map(({ label, value }) => `${label} ${value}`).join(" "),
      entry.rankingMeta?.context?.map(({ label, value }) => `${label} ${value}`).join(" "),
      entry.sourceLabel,
      entry.sourceName,
      entry.code,
      entry.symbol,
      entry.extra?.socialPost?.eventGroup?.posts?.map(post=>post.originalText+' '+post.title).join(' '),
    ].some((value) => normalizeSearchText(value).includes(query)),
  );
});
const pageCount = computed(() =>
  Math.max(1, Math.ceil(visibleEntries.value.length / pageSize.value)),
);
const pagedEntries = computed(() => {
  const start = (Math.min(currentPage.value, pageCount.value) - 1) * pageSize.value;
  return visibleEntries.value.slice(start, start + pageSize.value);
});
watch(
  () => [currentPage.value, pageCount.value],
  ([page, total]) => {
    if (canLoad() && !pendingCount.value && page > total) updatePage(total);
  },
);

const loadedCount = computed(
  () =>
    activeSources.value.filter((source) => sourceStates[source.name] === "loaded")
      .length,
);
const failedSources = computed(() =>
  activeSources.value.filter(
    (source) => sourceStates[source.name] === "failed",
  ),
);
const failedCount = computed(() => failedSources.value.length);
// Do not substitute a single benchmark for a missing independent capability
// source. Only the cross-board detail gets this explicit fail-closed notice.
const consensusUnavailable = computed(() =>
  sourcePageMode.value &&
  props.sourcePageSource === 'ai-model-board' &&
  currentTocSubtype.value === 'consensus' &&
  sourceStates['ai-model-board'] === 'failed' &&
  !sourceResults['ai-model-board']
);
const consensusNoticeCopy = computed(() => ({
  'zh-CN': {
    title: '跨榜综合暂不可用',
    detail: '综合排名需要 LiveBench 2.0 与 Artificial Analysis 两个独立能力来源。当前无法核验全部来源，因此不会用单一榜单冒充综合结果。',
    independent: '可单独查看',
    livebench: 'LiveBench 2.0 综合',
    arena: 'Arena 用户偏好',
  },
  'zh-TW': {
    title: '跨榜綜合暫不可用',
    detail: '綜合排名需要 LiveBench 2.0 與 Artificial Analysis 兩個獨立能力來源。目前無法驗證所有來源，不會以單一榜單冒充綜合結果。',
    independent: '可單獨查看',
    livebench: 'LiveBench 2.0 綜合',
    arena: 'Arena 使用者偏好',
  },
  en: {
    title: 'Cross-board ranking temporarily unavailable',
    detail: 'A combined ranking requires independent LiveBench 2.0 and Artificial Analysis results. Until both sources can be verified, no single benchmark will be presented as a combined ranking.',
    independent: 'View independent leaderboards',
    livebench: 'LiveBench 2.0 overall',
    arena: 'Arena preferences',
  },
  ja: {
    title: '横断ランキングは一時的に利用できません',
    detail: '統合ランキングには LiveBench 2.0 と Artificial Analysis の独立したデータが必要です。両方を検証できるまで、単一のランキングを統合順位として表示しません。',
    independent: '個別ランキングを見る',
    livebench: 'LiveBench 2.0 総合',
    arena: 'Arena ユーザー評価',
  },
  ko: {
    title: '교차 순위는 일시적으로 제공되지 않습니다',
    detail: '통합 순위에는 LiveBench 2.0과 Artificial Analysis의 독립된 근거가 필요합니다. 두 출처 모두 검증될 때까지 개별 순위를 통합 순위로 표시하지 않습니다.',
    independent: '개별 순위 보기',
    livebench: 'LiveBench 2.0 종합',
    arena: 'Arena 사용자 선호도',
  },
})[locale.value] || {
  title: 'Cross-board ranking temporarily unavailable',
  detail: 'Independent capability sources are required. A single benchmark is not a combined ranking.',
  independent: 'View independent leaderboards',
  livebench: 'LiveBench 2.0 overall',
  arena: 'Arena preferences',
});
const failedSourceLabels = computed(() =>
  failedSources.value.map((source) =>
    getSourceDisplayLabel(
      source.name,
      locale.value,
      source.label || source.name,
    ),
  ),
);
const pendingCount = computed(
  () =>
    activeSources.value.filter((source) => sourceStates[source.name] === "loading")
      .length,
);

// Keep the compact status dot and source text in sync with the existing
// AiSocialHealth popover after 30 minutes without a fresh collection. Reading
// Date.now() directly inside a computed would leave both visually stale.
const socialHealthClock=ref(Date.now());
let socialHealthClockTimer;
onMounted(()=>{
  socialHealthClockTimer=window.setInterval(()=>{
    if(readerActive.value)socialHealthClock.value=Date.now();
  },60000);
});
onActivated(()=>{socialHealthClock.value=Date.now();});
onBeforeUnmount(()=>window.clearInterval(socialHealthClockTimer));
const isSocialSnapshotUnhealthy=computed(()=>{
  const name=currentPageSource.value?.name;
  if(!['ai-x-updates','ai-bluesky-updates'].includes(name))return false;
  const snapshot=sourceResults[name];
  if(snapshot?.mode!=='snapshot')return false;
  const summary=socialSourceHealthSummary(snapshot,socialHealthClock.value);
  // Missing health metadata is unknown, never an automatic green success.
  return summary?.state!=='healthy';
});
const statusText = computed(() => {
  const name=currentPageSource.value?.name;
  const snapshot=name && ['ai-x-updates','ai-bluesky-updates'].includes(name) ? sourceResults[name] : null;
  const socialLabel=!pendingCount.value&&snapshot?.mode==='snapshot'
    ? socialSnapshotStatusLabel(snapshot,visibleEntries.value.length,locale.value,socialHealthClock.value)
    : null;
  if(socialLabel)return socialLabel;
  const template = pendingCount.value ? copy.value.loading : copy.value.loaded;
  return template
    .replace("{loaded}", String(loadedCount.value))
    .replace("{total}", String(activeSources.value.length))
    .replace("{entries}", String(visibleEntries.value.length));
});

const retryFailed = () => {
  void loadActiveSources({ forceFailed: true });
};

const rankTone = (rank, isPinned = false) => ({
  "is-pinned": isPinned,
  "is-top": !isPinned && rank <= 3,
  "is-one": !isPinned && rank === 1,
  "is-two": !isPinned && rank === 2,
  "is-three": !isPinned && rank === 3,
  "is-top10": !isPinned && rank > 3 && rank <= 10,
});
const handleLogoError = (event) => {
  applySourceLogoFallbackOnce(event);
};
const coverSrc = (cover) => getCoverDisplaySrc(cover);
const coverPreviewLabel = (entry) => `${entry?.title || ""} · ${copy.value.previewImage}`;
const COVER_PRESENTATION_SAMPLE_LIMIT = 24;
const rememberCoverPresentationSample = (image, entry = null) => {
  const sourceName = String(
    entry?.sourceName || props.sourcePageSource || currentPageSource.value?.name || "",
  ).trim();
  if (
    !sourceName ||
    configuredCoverPresentationModeForSource(sourceName) !==
      COVER_PRESENTATION_MODES.AUTO
  ) {
    return;
  }
  const key = String(
    entry?.coverPresentationSampleKey ||
      image?.dataset?.coverSampleKey ||
      (sourcePageMode.value ? currentCoverPresentationSampleKey.value : "") ||
      "",
  ).trim();
  const width = Number(image?.naturalWidth || 0);
  const height = Number(image?.naturalHeight || 0);
  const sampleId = String(
    entry?.cover ||
      image?.dataset?.coverSource ||
      image?.currentSrc ||
      image?.src ||
      "",
  ).trim();
  if (!key || !sampleId || !width || !height) return;

  if (!coverPresentationSamples[key]) {
    coverPresentationSamples[key] = {};
  }
  const bucket = coverPresentationSamples[key];
  if (
    !bucket[sampleId] &&
    Object.keys(bucket).length >= COVER_PRESENTATION_SAMPLE_LIMIT
  ) {
    return;
  }
  bucket[sampleId] = { width, height };
};
const syncCoverHoverGeometry = (image) => {
  if (!sourcePageMode.value || !image?.isConnected) return;
  const media = image.closest?.(".category-stream__media");
  const preview = image.closest?.(".category-stream__preview-image.n-image");
  const row = image.closest?.(".category-stream__row");
  const stream = image.closest?.(".category-stream");
  applyExpandableCoverGeometry({
    image,
    media,
    preview,
    row,
    isMixed: [
      COVER_PRESENTATION_MODES.AUTO,
      COVER_PRESENTATION_MODES.MIXED,
    ].includes(stream?.dataset?.coverPresentation),
  });
};
const handleCoverImageLoad = (event, entry = null) => {
  const image = event?.currentTarget;
  if (!image) return;
  rememberCoverPresentationSample(image, entry);
  if (sourcePageMode.value) {
    window.requestAnimationFrame?.(() => syncCoverHoverGeometry(image));
  }
};
const prepareRowCoverHover = (event) => {
  if (!sourcePageMode.value) return;
  const image = event?.currentTarget?.querySelector?.(".category-stream__preview-image img");
  if (image?.complete) syncCoverHoverGeometry(image);
};
const pendingCoverGeometryImages = new WeakSet();
const markBrokenCoverImage = (image) => {
  const cover = image?.dataset?.coverSource || "";
  pendingCoverGeometryImages.delete(image);
  if (cover) coverImageErrors[cover] = true;
};
const ensureCoverGeometry = (image) => {
  if (!image) return;
  if (image.complete) {
    if (image.naturalWidth > 0 && image.naturalHeight > 0) {
      pendingCoverGeometryImages.delete(image);
      rememberCoverPresentationSample(image);
      syncCoverHoverGeometry(image);
    } else {
      markBrokenCoverImage(image);
    }
    return;
  }
  if (pendingCoverGeometryImages.has(image)) return;
  pendingCoverGeometryImages.add(image);
  image.addEventListener?.(
    "load",
    () => {
      pendingCoverGeometryImages.delete(image);
      rememberCoverPresentationSample(image);
      syncCoverHoverGeometry(image);
    },
    { once: true },
  );
  image.addEventListener?.(
    "error",
    () => markBrokenCoverImage(image),
    { once: true },
  );
};
const syncReadyCoverGeometries = () => {
  if (!sourcePageMode.value) return;
  const root = streamRoot.value;
  if (!root) return;
  root.querySelectorAll?.(".category-stream__preview-image img").forEach(ensureCoverGeometry);
};
const queueCoverGeometrySync = () => {
  if (typeof window === "undefined") return;
  nextTick(() => window.requestAnimationFrame?.(syncReadyCoverGeometries));
};
let coverGeometryResizeFrame = 0;
const handleCoverGeometryViewportResize = () => {
  if (coverGeometryResizeFrame) window.cancelAnimationFrame?.(coverGeometryResizeFrame);
  coverGeometryResizeFrame = window.requestAnimationFrame?.(() => {
    coverGeometryResizeFrame = 0;
    queueCoverGeometrySync();
  }) || 0;
};
onMounted(() => {
  queueCoverGeometrySync();
  window.addEventListener("resize", handleCoverGeometryViewportResize, { passive: true });
});
onBeforeUnmount(() => {
  if (coverGeometryResizeFrame) window.cancelAnimationFrame?.(coverGeometryResizeFrame);
  window.removeEventListener("resize", handleCoverGeometryViewportResize);
});
watch(
  () => [
    sourcePageMode.value,
    currentCoverPresentationMode.value,
    showImages.value,
    currentPage.value,
    pageSize.value,
    pagedEntries.value.map((entry) => `${entry.key}:${entry.cover || ""}`).join("|"),
  ],
  queueCoverGeometrySync,
  { flush: "post" },
);
const handleCoverPreviewKeydown = (event) => {
  if (event?.key !== "Enter" && event?.key !== " ") return;
  event.preventDefault();
  event.currentTarget?.click?.();
};
const hideBrokenMedia = (event, cover = "") => {
  if (cover) coverImageErrors[cover] = true;
  event?.target?.closest?.(".category-stream__row")?.classList.remove?.("has-media");
};
</script>

<style scoped>
.category-stream {
  display: grid;
  gap: 10px;
}

.category-stream__retry {
  border: 0;
  background: transparent;
  color: var(--category-stream-primary);
  cursor: pointer;
  font-size: 12px;
  font-weight: 650;
}

.category-stream__retry:hover {
  text-decoration: underline;
}

/* Failed consensus has no trustworthy composite rows. Offer *independent*
   model boards without presenting either as a replacement ranking. */
.category-stream__consensus-unavailable {
  margin: 0 0 10px;
  border-radius: 10px;
}
.category-stream__consensus-unavailable p {
  margin: 4px 0 10px;
  line-height: 1.65;
  font-size: 13px;
}
.category-stream__consensus-alternatives {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 16px;
  font-size: 12px;
}
.category-stream__consensus-alternatives a {
  color: var(--category-stream-primary);
  font-weight: 650;
  text-underline-offset: 3px;
}
.category-stream__consensus-alternatives a:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}

/* The compact header retry is hidden on narrow screens: preserve an
   accessible, touch-sized recovery action in the empty data area itself. */
.category-stream__empty.is-load-failed {
  align-content: center;
  justify-items: center;
  gap: 12px;
  text-align: center;
}
.category-stream__retry-in-empty {
  min-height: 44px;
  padding: 9px 16px;
  border: 1px solid var(--category-stream-border);
  border-radius: 9px;
  color: var(--category-stream-primary);
  background: transparent;
  cursor: pointer;
  font: inherit;
  font-weight: 650;
}
.category-stream__retry-in-empty:hover {
  background: var(--category-stream-hover);
}
.category-stream__retry-in-empty:focus-visible {
  outline: 2px solid var(--category-stream-primary);
  outline-offset: 2px;
}

.category-stream__failed-popover {
  display: grid;
  gap: 5px;
  min-width: 150px;
  max-width: 260px;
  padding: 2px 0;
}

.category-stream__failed-popover strong {
  margin-bottom: 2px;
  color: var(--category-stream-text);
  font-size: 12px;
  font-weight: 650;
}

.category-stream__failed-popover span {
  overflow: hidden;
  color: var(--category-stream-text-2);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-stream__status {
  min-height: 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  margin-inline: auto;
  padding: 0 4px;
  color: var(--category-stream-text-3);
  font-size: 12px;
}

.category-stream__status > div {
  display: flex;
  align-items: center;
  gap: 7px;
}

.category-stream__status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #18a058;
}

.category-stream__status-dot.degraded {
  background: #b7791f;
}

.category-stream__status-dot.loading {
  background: #f0a020;
  animation: category-stream-pulse 1s ease-in-out infinite alternate;
}

.category-stream__main {
  min-width: 0;
}

.category-stream__list {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--category-stream-border);
  border-radius: 12px;
  background: var(--category-stream-panel);
}

.category-stream__rail-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 2px 5px 8px;
  color: var(--category-stream-text);
  font-size: 12px;
}

.category-stream__rail-title > div {
  display: flex;
  align-items: baseline;
  gap: 7px;
}

.category-stream__rail-title span {
  color: var(--category-stream-text-3);
  font-variant-numeric: tabular-nums;
}

.category-stream__row:last-child {
  border-bottom: 0;
}

.category-stream__row:hover {
  background: color-mix(in srgb, var(--category-stream-action) 70%, transparent);
}

.category-stream__rank {
  color: var(--category-stream-text-3);
  font-size: 15px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.category-stream__rank span {
  font-size: 10px;
  font-weight: 500;
  margin-right: 1px;
}

.category-stream__rank.is-top {
  color: var(--category-stream-primary, #ea444d);
}

.category-stream__rank.is-one,
.category-stream__rank.is-two,
.category-stream__rank.is-three {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  justify-self: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  color: #fff;
}

.category-stream__rank.is-one {
  background-color: #ea444d;
}

.category-stream__rank.is-two {
  background-color: #ed702d;
}

.category-stream__rank.is-three {
  background-color: #eead3f;
}

.category-stream__rank.is-top10 {
  color: var(--category-stream-text-2);
}

.category-stream__rank.is-pinned {
  display: flex;
  align-items: center;
}

.category-stream__pin-icon {
  display: block;
  width: 20px;
  height: 20px;
  color: var(--category-stream-primary);
  stroke-width: 1.9;
}

.category-stream__content {
  min-width: 0;
  display: block;
  color: var(--category-stream-text);
  text-decoration: none;
}

.category-stream__title-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.category-stream__title {
  min-width: 0;
  overflow: hidden;
  font-size: var(--category-stream-font-size, 15px);
  font-weight: 620;
  line-height: 1.42;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-stream__title.is-quota-reset {
  color: var(--ai-vendor-openai-ink);
  font-weight: 650;
}

.category-stream__title.is-quota-reset.is-vendor-antigravity {
  background-image: var(--ai-vendor-antigravity-text-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}

.category-stream__title.is-quota-reset.is-vendor-openai {
  color: var(--ai-vendor-openai-ink);
}

.category-stream__title.is-quota-reset.is-vendor-claude {
  color: var(--ai-vendor-claude-ink);
}

.category-stream__title.is-quota-reset.is-vendor-grok {
  color: var(--ai-vendor-grok-ink);
}

.category-stream__inline-metric {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: baseline;
  gap: 4px;
  color: var(--category-stream-text-3);
  font-size: 11px;
  line-height: 1.35;
  white-space: nowrap;
}

.category-stream__inline-metric.is-heat .n-icon {
  align-self: center;
  font-size: 13px;
}

.category-stream__inline-metric strong {
  color: var(--category-stream-text-2);
  font-weight: 620;
  font-variant-numeric: tabular-nums;
}

.category-stream__inline-metric.is-score {
  color: var(--n-warning-color, #f0a020);
  font-size: var(--category-stream-font-size, 15px);
}

.category-stream__inline-metric.is-score strong {
  color: inherit;
  font-weight: 720;
}

.category-stream__artist {
  display: inline-flex;
  align-items: baseline;
  max-width: 100%;
  min-width: 0;
  margin-top: 2px;
  overflow: hidden;
  color: var(--category-stream-text-3);
  font-size: calc(var(--category-stream-font-size, 15px) - 2px);
  font-weight: 450;
  line-height: 1.28;
  opacity: 0.88;
  white-space: nowrap;
}


.category-stream__artist-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-stream__desc {
  display: -webkit-box;
  margin: 4px 0 0;
  overflow: hidden;
  color: var(--category-stream-text-3);
  font-size: 12px;
  line-height: 1.45;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 1;
}

.category-stream__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  margin-top: 3px;
  color: var(--category-stream-text-3);
  font-size: 11px;
  line-height: 1.6;
}

.category-stream__metric {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  white-space: nowrap;
}

.category-stream__metric strong {
  color: var(--category-stream-text-2);
  font-size: inherit;
  font-weight: 620;
  font-variant-numeric: tabular-nums;
}

.category-stream__metric.is-primary {
  color: var(--category-stream-primary);
}

.category-stream__metric.is-primary strong {
  color: inherit;
}

.category-stream.is-compact .category-stream__title {
  font-size: var(--category-stream-compact-font-size, 13px);
  font-weight: 570;
}

.category-stream__empty {
  display: grid;
  place-items: center;
  min-height: 220px;
  border: 1px dashed var(--category-stream-border);
  border-radius: 12px;
  color: var(--category-stream-text-3);
  font-size: 13px;
}

.category-stream__skeleton {
  display: grid;
  gap: 1px;
  overflow: hidden;
  border: 1px solid var(--category-stream-border);
  border-radius: 12px;
}

.category-stream__skeleton div {
  height: 72px;
  background: linear-gradient(
    100deg,
    var(--category-stream-action) 20%,
    color-mix(in srgb, var(--category-stream-action) 35%, var(--category-stream-panel)) 45%,
    var(--category-stream-action) 70%
  );
  background-size: 200% 100%;
  animation: category-stream-shimmer 1.4s linear infinite;
}

@keyframes category-stream-pulse {
  to {
    opacity: 0.35;
  }
}

@keyframes category-stream-shimmer {
  to {
    background-position: -200% 0;
  }
}



@media (prefers-reduced-motion: reduce) {
  .category-stream__badge.is-animated img {
    animation: none !important;
  }
}


.category-stream__toc {
  display: grid;
  gap: 2px;
}

.category-stream__toc-source {
  min-width: 0;
  border-radius: 8px;
}

.category-stream__toc-source-link {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 5px 7px;
  border-radius: 8px;
  color: var(--category-stream-text-2);
  font-size: 12px;
  font-weight: 620;
  text-decoration: none;
  transition: background-color 0.15s ease, color 0.15s ease;
}

.category-stream__toc-source-link:hover {
  background: var(--category-stream-action);
  color: var(--category-stream-text);
}

.category-stream__toc-source.active > .category-stream__toc-source-link {
  background: color-mix(in srgb, var(--category-stream-primary) 11%, var(--category-stream-action));
  color: var(--category-stream-primary);
  box-shadow: inset 2px 0 0 var(--category-stream-primary);
}

.category-stream__toc-source-link img {
  width: 22px;
  height: 22px;
  border-radius: 5px;
  object-fit: contain;
}

.category-stream__toc-source-link > span {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-stream__toc-caret {
  color: var(--category-stream-text-3);
  font-size: 11px;
  font-style: normal;
  text-align: center;
}

.category-stream__toc-children {
  display: grid;
  gap: 2px;
  margin: 3px 4px 6px 17px;
  padding: 2px 0 2px 12px;
  border-left: 1px solid color-mix(in srgb, var(--category-stream-border) 82%, transparent);
}

.category-stream__toc-group {
  display: grid;
  gap: 1px;
}

.category-stream__toc-group + .category-stream__toc-group {
  margin-top: 5px;
}

.category-stream__toc-group-label {
  padding: 3px 7px 2px;
  color: var(--category-stream-text-3);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.category-stream__toc-child {
  display: grid;
  grid-template-columns: 8px minmax(0, 1fr);
  align-items: center;
  gap: 5px;
  min-height: 28px;
  padding: 3px 7px;
  border-radius: 6px;
  color: var(--category-stream-text-3);
  font-size: 11px;
  font-weight: 560;
  text-decoration: none;
}

.category-stream__toc-child:hover {
  background: var(--category-stream-action);
  color: var(--category-stream-text);
}

.category-stream__toc-child.active {
  background: color-mix(in srgb, var(--category-stream-primary) 9%, transparent);
  color: var(--category-stream-primary);
  font-weight: 700;
}

.category-stream__toc-marker {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--category-stream-text-3) 48%, transparent);
}

.category-stream__toc-child.active .category-stream__toc-marker {
  background: var(--category-stream-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--category-stream-primary) 12%, transparent);
}

.category-stream__source-scope {
  display: grid;
  gap: 7px;
  color: var(--category-stream-text-3);
  font-size: 11px;
}

/* Three-column stream layout: sources / content / browsing controls. */
.category-stream__body {
  display: grid;
  grid-template-columns: 280px minmax(520px, 720px) 280px;
  justify-content: center;
  align-items: start;
  gap: 16px;
  box-sizing: border-box;
  width: 100%;
  margin-inline: auto;
}

.category-stream__rail,
.category-stream__controls {
  position: sticky;
  top: 82px;
  min-width: 0;
}

.category-stream__rail-card,
.category-stream__controls-card {
  max-height: calc(100vh - 110px);
  overflow: auto;
  border: 1px solid var(--category-stream-border);
  border-radius: 12px;
  background: var(--category-stream-panel);
}

.category-stream__rail-card {
  padding: 10px;
}

.category-stream__controls-card {
  display: grid;
  gap: 12px;
  padding: 12px;
}

.category-stream__controls-title {
  color: var(--category-stream-text);
  font-size: 12px;
  font-weight: 700;
}

.category-stream__control-row,
.category-stream__pagination-block,
.category-stream__display-options {
  display: grid;
  gap: 7px;
  color: var(--category-stream-text-3);
  font-size: 11px;
}

.category-stream__control-row {
  grid-template-columns: minmax(0, 1fr) 92px;
  align-items: center;
}

.category-stream__pagination-block {
  padding-block: 2px 4px;
  border-bottom: 1px solid color-mix(in srgb, var(--category-stream-border) 72%, transparent);
}

.category-stream__pagination-block :deep(.n-pagination) {
  flex-wrap: wrap;
  row-gap: 5px;
}

.category-stream__display-options {
  padding-top: 2px;
  border-top: 1px solid color-mix(in srgb, var(--category-stream-border) 72%, transparent);
}

.category-stream__display-options :deep(.n-checkbox) {
  margin: 0;
}

.category-stream__minimal-hint {
  margin: 0;
  color: var(--category-stream-primary);
  font-size: 10px;
  line-height: 1.45;
}

.category-stream__row,
.category-stream.shows-images .category-stream__row,
.category-stream.is-compact .category-stream__row,
.category-stream.is-compact.shows-images .category-stream__row {
  grid-template-columns: 42px 92px minmax(0, 1fr);
  gap: 12px;
  min-height: 78px;
  padding: 9px 12px;
}

.category-stream.is-compact .category-stream__row,
.category-stream.is-compact.shows-images .category-stream__row {
  min-height: 62px;
  padding-block: 6px;
}

.category-stream.is-minimal .category-stream__row,
.category-stream.is-minimal.is-compact .category-stream__row {
  box-sizing: border-box;
  grid-template-columns: 42px minmax(0, 1fr);
  height: 42px;
  min-height: 42px;
  overflow: hidden;
  padding-block: 3px;
}

.category-stream__media {
  display: grid;
  place-items: center;
  width: 92px;
  height: 56px;
  overflow: hidden;
  border-radius: 8px;
  background: var(--category-stream-action);
  text-decoration: none;
}

.category-stream__media img {
  display: block;
  width: 100%;
  height: 100%;
}

.category-stream__media.is-cover img {
  object-fit: cover;
}

.category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="square-uniform"] {
  grid-template-columns: 42px 64px minmax(0, 1fr);
}
.category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="portrait-uniform"] {
  grid-template-columns: 42px 46px minmax(0, 1fr);
}
.category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="square-uniform"] .category-stream__media {
  width: 64px;
  height: 64px;
}
.category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="portrait-uniform"] .category-stream__media {
  width: 46px;
  height: 64px;
}
.category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="landscape-uniform"] .category-stream__media,
.category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="square-uniform"] .category-stream__media,
.category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="portrait-uniform"] .category-stream__media {
  overflow: visible;
  background: transparent;
}
.category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="landscape-uniform"] .category-stream__media.is-cover img,
.category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="square-uniform"] .category-stream__media.is-cover img,
.category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="portrait-uniform"] .category-stream__media.is-cover img {
  object-fit: contain;
}

.category-stream__media.is-logo img {
  width: 30px;
  height: 30px;
  border-radius: 7px;
  object-fit: contain;
}

.category-stream__content-wrap {
  min-width: 0;
  align-self: center;
}

.category-stream__source-line {
  display: block;
  width: fit-content;
  max-width: 100%;
  margin-bottom: 3px;
  overflow: hidden;
  color: var(--category-stream-text-3);
  font-size: 10px;
  font-weight: 650;
  text-decoration: none;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-stream__source-line:hover {
  color: var(--category-stream-primary);
}

.category-stream__source-inline {
  flex: 0 0 auto;
  max-width: 92px;
  overflow: hidden;
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--category-stream-action);
  color: var(--category-stream-text-3);
  font-size: 10px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-stream.is-minimal .category-stream__content-wrap,
.category-stream.is-minimal .category-stream__content,
.category-stream.is-minimal .category-stream__title-row {
  min-width: 0;
}

.category-stream.is-minimal .category-stream__title-row {
  flex-wrap: nowrap;
}

.category-stream.is-minimal .category-stream__title {
  line-height: 1.3;
}

@media (max-width: 1280px) {
  .category-stream__body {
    grid-template-columns: 220px minmax(0, 1fr) 220px;
    gap: 12px;
  }

  .category-stream__row,
  .category-stream.shows-images .category-stream__row,
  .category-stream.is-compact .category-stream__row,
  .category-stream.is-compact.shows-images .category-stream__row {
    grid-template-columns: 40px 82px minmax(0, 1fr);
  }

  .category-stream__media {
    width: 82px;
    height: 50px;
  }

  .category-stream.is-minimal .category-stream__row,
  .category-stream.is-minimal.is-compact .category-stream__row {
    grid-template-columns: 40px minmax(0, 1fr);
  }
}

@media (max-width: 1120px) {
  .category-stream__body {
    grid-template-columns: 190px minmax(0, 1fr);
  }

  .category-stream__source-rail {
    grid-column: 1;
    grid-row: 1;
  }

  .category-stream__main {
    grid-column: 2;
    grid-row: 1;
  }

  .category-stream__controls {
    position: static;
    grid-column: 1 / -1;
    grid-row: 2;
  }

  .category-stream__controls-card {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    align-items: start;
    max-height: none;
  }

  .category-stream__display-options {
    border-top: 0;
  }

  .category-stream__minimal-hint {
    align-self: center;
  }
}

@media (max-width: 820px) {
  .category-stream__body {
    grid-template-columns: minmax(0, 1fr);
  }

  .category-stream__source-rail,
  .category-stream__main,
  .category-stream__controls {
    position: static;
    grid-column: 1;
    grid-row: auto;
  }

  .category-stream__source-rail {
    order: 1;
  }

  .category-stream__controls {
    order: 2;
  }

  .category-stream__main {
    order: 3;
  }

  .category-stream__rail-card {
    max-height: 220px;
  }

  .category-stream__controls-card {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .category-stream__row,
  .category-stream.shows-images .category-stream__row,
  .category-stream.is-compact .category-stream__row,
  .category-stream.is-compact.shows-images .category-stream__row {
    grid-template-columns: 34px fit-content(76px) minmax(0, 1fr);
    gap: 8px;
    min-height: 66px;
    padding-inline: 9px;
  }

  .category-stream__media {
    display: grid;
    width: 68px;
    height: 44px;
  }

  .category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="square-uniform"] {
    grid-template-columns: 34px 52px minmax(0, 1fr);
  }
  .category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="portrait-uniform"] {
    grid-template-columns: 34px 38px minmax(0, 1fr);
  }
  .category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="square-uniform"] .category-stream__media {
    width: 52px;
    height: 52px;
  }
  .category-stream:not(.is-source-page) .category-stream__row[data-cover-presentation="portrait-uniform"] .category-stream__media {
    width: 38px;
    height: 54px;
  }

  .category-stream__media.is-logo img {
    width: 26px;
    height: 26px;
  }

  .category-stream.is-minimal .category-stream__row,
  .category-stream.is-minimal.is-compact .category-stream__row {
    grid-template-columns: 34px minmax(0, 1fr);
    height: 40px;
    min-height: 40px;
    padding-block: 2px;
  }

  .category-stream__controls-card {
    grid-template-columns: minmax(0, 1fr);
  }

  .category-stream__source-line {
    margin-bottom: 2px;
  }
}

/* Ranking workbench: predictable scan path, quiet side rails, compact context. */
.category-stream.is-source-page {
  gap: 0;
  width: min(100%, var(--site-ranking-container-width, 1360px));
  margin-inline: auto;
}

.category-stream.is-source-page .category-stream__body {
  display: grid;
  grid-template-columns: minmax(190px, 272px) minmax(0, 720px) minmax(190px, 272px);
  justify-content: center;
  align-items: start;
  gap: 24px;
  box-sizing: border-box;
  width: 100%;
  margin-inline: auto;
}

.category-stream.is-source-page .category-stream__rail,
.category-stream.is-source-page .category-stream__controls {
  position: sticky;
  top: 82px;
  min-width: 0;
}

.category-stream.is-source-page .category-stream__rail-card,
.category-stream.is-source-page .category-stream__controls-card {
  max-height: calc(100vh - 108px);
  overflow: auto;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.category-stream.is-source-page .category-stream__rail-card {
  padding: 4px 8px 4px 0;
}

.category-stream.is-source-page .category-stream__rail-title {
  padding: 4px 8px 10px;
  border-bottom: 1px solid color-mix(in srgb, var(--category-stream-border) 70%, transparent);
  color: var(--category-stream-text-3);
  font-size: 11px;
  font-weight: 650;
  letter-spacing: .02em;
}

.category-stream.is-source-page .category-stream__toc {
  gap: 1px;
  padding-top: 7px;
}

.category-stream.is-source-page .category-stream__toc-source-link {
  grid-template-columns: 24px minmax(0, 1fr) auto;
  min-height: 38px;
  padding: 6px 8px;
  border-radius: 8px;
  color: var(--category-stream-text-2);
  font-weight: 580;
}

.category-stream.is-source-page .category-stream__toc-source-link.active {
  background: color-mix(in srgb, var(--category-stream-primary) 9%, var(--category-stream-action));
  color: var(--category-stream-primary);
  box-shadow: inset 2px 0 0 var(--category-stream-primary);
  font-weight: 700;
}

.category-stream.is-source-page .category-stream__toc-source-link img {
  width: 24px;
  height: 24px;
  border-radius: 6px;
}

.category-stream.is-source-page .category-stream__main {
  display: grid;
  gap: 10px;
  min-width: 0;
}

.category-stream__context {
  display: grid;
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
  gap: 12px;
  padding: 14px 16px 12px;
  border: 1px solid var(--category-stream-border);
  border-radius: 14px;
  background: var(--category-stream-panel);
}

.category-stream__context-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  min-width: 0;
  gap: 12px;
}

.category-stream__context-identity {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.category-stream__context-identity > img {
  flex: 0 0 auto;
  width: 38px;
  height: 38px;
  border-radius: 9px;
  object-fit: contain;
}

.category-stream__context-identity > div {
  min-width: 0;
}

.category-stream__context-identity span {
  display: block;
  margin-bottom: 1px;
  overflow: hidden;
  color: var(--category-stream-text-3);
  font-size: 10px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-stream__context-identity h1 {
  margin: 0;
  overflow: hidden;
  color: var(--category-stream-text);
  font-size: 18px;
  font-weight: 760;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.category-stream__context-status {
  display: flex;
  flex: 1 1 440px;
  flex-wrap: wrap;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  gap: 6px;
  color: var(--category-stream-text-3);
  font-size: 10px;
  white-space: normal;
  overflow-wrap: anywhere;
}
/* Keep the filter usable: flexible failure text wraps *inside* the reading
   column; the settings rail must never inherit its intrinsic text width. */
.category-stream__context-status :deep(.ranking-time-filter) {
  min-width: 0;
  max-width: 100%;
}

.category-stream__context-time {
  padding-left: 6px;
  border-left: 1px solid color-mix(in srgb, var(--category-stream-border) 78%, transparent);
  color: var(--category-stream-text-3);
}

.category-stream__context-refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--category-stream-text-3);
  cursor: pointer;
}

.category-stream__context-refresh:hover:not(:disabled) {
  background: var(--category-stream-action);
  color: var(--category-stream-text);
}

.category-stream__context-refresh:disabled {
  cursor: wait;
  opacity: .62;
}

.category-stream__context-refresh svg {
  width: 15px;
  height: 15px;
}

.category-stream__context-refresh.loading svg {
  animation: category-stream-spin .8s linear infinite;
}

.category-stream__variant-nav {
  display: grid;
  gap: 7px;
  padding-top: 10px;
  border-top: 1px solid color-mix(in srgb, var(--category-stream-border) 70%, transparent);
}

.category-stream__variant-group {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.category-stream__variant-group-label {
  flex: 0 0 auto;
  color: var(--category-stream-text-3);
  font-size: 10px;
  font-weight: 700;
}

.category-stream__variant-tabs {
  display: flex;
  min-width: 0;
  gap: 5px;
  overflow-x: auto;
  scrollbar-width: none;
}

.category-stream__variant-tabs::-webkit-scrollbar {
  display: none;
}

.category-stream__variant-tab {
  flex: 0 0 auto;
  padding: 5px 9px;
  border-radius: 7px;
  color: var(--category-stream-text-2);
  font-size: 11px;
  font-weight: 620;
  line-height: 1.2;
  text-decoration: none;
  transition: background-color .15s ease, color .15s ease;
}

.category-stream__variant-tab:hover {
  background: var(--category-stream-action);
  color: var(--category-stream-text);
}

.category-stream__variant-tab.active {
  background: color-mix(in srgb, var(--category-stream-primary) 11%, var(--category-stream-action));
  color: var(--category-stream-primary);
  font-weight: 730;
}

.category-stream.is-source-page .category-stream__list {
  overflow: visible;
  border-radius: 14px;
}

.category-stream.is-source-page .category-stream__row,
.category-stream.is-source-page.shows-images .category-stream__row,
.category-stream.is-source-page.is-compact .category-stream__row,
.category-stream.is-source-page.is-compact.shows-images .category-stream__row {
  position: relative;
  display: grid;
  grid-template-columns: var(--ranking-stream-rank-width) minmax(0, 1fr);
  align-items: center;
  gap: var(--ranking-stream-row-gap);
  min-height: var(--ranking-stream-row-min-height);
  padding: var(--ranking-stream-row-padding-block) var(--ranking-stream-row-padding-inline-end) var(--ranking-stream-row-padding-block) var(--ranking-stream-row-padding-inline-start);
  border-bottom: 1px solid color-mix(in srgb, var(--category-stream-border) 72%, transparent);
}

.category-stream.is-source-page .category-stream__row.has-media,
.category-stream.is-source-page.shows-images .category-stream__row.has-media {
  grid-template-columns: var(--ranking-stream-rank-width) var(--ranking-stream-media-width) minmax(0, 1fr);
}

.category-stream.is-source-page[data-cover-presentation="mixed"] .category-stream__row.has-media,
.category-stream.is-source-page[data-cover-presentation="mixed"].shows-images .category-stream__row.has-media {
  grid-template-columns: var(--ranking-stream-rank-width) var(--ranking-stream-media-width) minmax(0, 1fr);
}

.category-stream.is-source-page[data-cover-presentation="square-uniform"] .category-stream__row.has-media,
.category-stream.is-source-page[data-cover-presentation="square-uniform"].shows-images .category-stream__row.has-media {
  grid-template-columns: 42px 84px minmax(0, 1fr);
}

.category-stream.is-source-page[data-cover-presentation="portrait-uniform"] .category-stream__row.has-media,
.category-stream.is-source-page[data-cover-presentation="portrait-uniform"].shows-images .category-stream__row.has-media {
  grid-template-columns: 42px 60px minmax(0, 1fr);
}

.category-stream.is-source-page.is-compact .category-stream__row,
.category-stream.is-source-page.is-compact.shows-images .category-stream__row {
  min-height: 58px;
  padding-block: 6px;
}

.category-stream.is-source-page.is-minimal .category-stream__row,
.category-stream.is-source-page.is-minimal.is-compact .category-stream__row {
  grid-template-columns: 42px minmax(0, 1fr);
  height: 42px;
  min-height: 42px;
  padding-block: 3px;
}

.category-stream.is-source-page .category-stream__rank {
  align-self: center;
  padding-top: 0;
  color: var(--category-stream-text-3);
  font-size: 16px;
  font-weight: 720;
  line-height: 1.4;
  text-align: center;
}

.category-stream.is-source-page .category-stream__rank.is-top {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  justify-self: center;
  width: 24px;
  height: 24px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 700;
  line-height: 1;
  color: #fff;
}

.category-stream.is-source-page .category-stream__rank.is-one { background-color: #ea444d; }
.category-stream.is-source-page .category-stream__rank.is-two { background-color: #ed702d; }
.category-stream.is-source-page .category-stream__rank.is-three { background-color: #eead3f; }

.category-stream.is-source-page .category-stream__media {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: var(--ranking-stream-media-width);
  height: var(--ranking-stream-media-height);
  max-width: var(--ranking-stream-media-width);
  max-height: var(--ranking-stream-media-height);
  overflow: visible;
  border-radius: 0;
  background: transparent;
}

.category-stream.is-source-page[data-cover-presentation="mixed"] .category-stream__media {
  width: var(--ranking-stream-media-width);
  height: var(--ranking-stream-media-height);
  max-width: var(--ranking-stream-media-width);
  max-height: var(--ranking-stream-media-height);
  overflow: visible;
}

.category-stream.is-source-page[data-cover-presentation="square-uniform"] .category-stream__media {
  width: 84px;
  height: 84px;
  max-width: 84px;
  max-height: 84px;
  overflow: visible;
}

.category-stream.is-source-page[data-cover-presentation="portrait-uniform"] .category-stream__media {
  width: 60px;
  height: 84px;
  max-width: 60px;
  max-height: 84px;
}

.category-stream.is-source-page .category-stream__media.is-cover img {
  display: block;
  width: auto;
  height: auto;
  max-width: 100%;
  max-height: 100%;
  border-radius: var(--ranking-stream-media-radius);
  object-fit: contain;
  object-position: center;
}

.category-stream.is-source-page .category-stream__title {
  font-size: var(--category-stream-font-size, var(--ranking-stream-title-size));
  font-weight: 650;
  line-height: 1.38;
}

.category-stream.is-source-page .category-stream__desc {
  margin-top: 3px;
  line-height: 1.42;
  -webkit-line-clamp: 2;
}

.category-stream.is-source-page .category-stream__meta {
  margin-top: 3px;
  font-size: var(--ranking-stream-meta-size);
}

.category-stream.is-source-page .category-stream__controls-card {
  display: grid;
  gap: 0;
  padding: 4px 0 4px 8px;
}

.category-stream__controls-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding: 4px 8px 10px;
  border-bottom: 1px solid color-mix(in srgb, var(--category-stream-border) 70%, transparent);
}

.category-stream__controls-heading strong {
  color: var(--category-stream-text-2);
  font-size: 11px;
  font-weight: 700;
}

.category-stream__controls-heading span {
  color: var(--category-stream-text-3);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.category-stream__control-section {
  display: grid;
  gap: 8px;
  padding: 11px 8px;
  border-bottom: 1px solid color-mix(in srgb, var(--category-stream-border) 58%, transparent);
}

.category-stream__control-section:last-child {
  border-bottom: 0;
}

.category-stream__control-label {
  color: var(--category-stream-text-3);
  font-size: 10px;
  font-weight: 650;
}

.category-stream.is-source-page .category-stream__display-options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 0;
  border: 0;
}

.category-stream.is-source-page .category-stream__control-row {
  grid-template-columns: minmax(0, 1fr) 86px;
  gap: 10px;
}

.category-stream.is-source-page .category-stream__pagination-block {
  padding: 11px 8px;
  border-bottom: 0;
}

@media (max-width: 1360px) {
  .category-stream.is-source-page .category-stream__body {
    grid-template-columns: minmax(180px, 220px) minmax(0, 720px) minmax(180px, 220px);
    gap: 16px;
  }
}

@media (max-width: 1120px) {
  .category-stream.is-source-page .category-stream__body {
    grid-template-columns: minmax(170px, 190px) minmax(0, 720px);
    gap: 14px;
  }
  .category-stream.is-source-page .category-stream__source-rail {
    grid-column: 1;
    grid-row: 1;
  }
  .category-stream.is-source-page .category-stream__main {
    grid-column: 2;
    grid-row: 1;
  }
  .category-stream.is-source-page .category-stream__controls {
    position: static;
    grid-column: 1 / -1;
    grid-row: 2;
  }
  .category-stream.is-source-page .category-stream__controls-card {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    padding-left: 0;
  }
  .category-stream.is-source-page .category-stream__controls-heading {
    grid-column: 1 / -1;
  }
}

@media (max-width: 820px) {
  .category-stream.is-source-page .category-stream__body {
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
  }
  .category-stream.is-source-page .category-stream__source-rail {
    position: sticky;
    z-index: 5;
    top: 0;
    grid-column: 1;
    grid-row: auto;
    order: 1;
    overflow-x: auto;
    scrollbar-width: none;
    -ms-overflow-style: none;
    border-bottom: 1px solid var(--category-stream-border);
    background: var(--category-stream-panel);
  }
  .category-stream.is-source-page .category-stream__source-rail::-webkit-scrollbar { display: none; }
  .category-stream.is-source-page .category-stream__rail-card {
    max-height: none;
    overflow: visible;
    padding: 5px 0;
  }
  .category-stream.is-source-page .category-stream__rail-title {
    display: none;
  }
  .category-stream.is-source-page .category-stream__toc {
    display: flex;
    gap: 4px;
    width: max-content;
    padding: 0;
  }
  .category-stream.is-source-page .category-stream__toc-source-link {
    grid-template-columns: 20px max-content;
    min-height: 32px;
    padding: 4px 8px;
  }
  .category-stream.is-source-page .category-stream__toc-source-link img {
    width: 20px;
    height: 20px;
  }
  .category-stream.is-source-page .category-stream__main {
    grid-column: 1;
    grid-row: auto;
    order: 2;
  }
  .category-stream.is-source-page .category-stream__controls {
    grid-column: 1;
    grid-row: auto;
    order: 3;
  }
  .category-stream.is-source-page .category-stream__controls-card {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .category-stream__context {
    padding: 12px;
    border-radius: 12px;
  }
  .category-stream__context-top {
    align-items: flex-start;
    flex-wrap: wrap;
  }
  .category-stream__context-status {
    display: flex;
    flex-wrap: wrap;
  }
  /* The compact AI Social failure control is essential status, not optional
     desktop metadata: preserve its trigger on mobile while hiding redundant
     time/status spans. NPopover's trigger button is a direct flex child. */
  .category-stream__context-status > :not(.ranking-time-filter):not(.category-stream__context-refresh):not(.is-refresh-fallback):not(.ai-social-health) {
    display: none;
  }
  .category-stream__context-status :deep(select) {
    min-height: 36px;
  }
  .category-stream__context-status .is-refresh-fallback {
    flex-basis: 100%;
    white-space: normal;
    padding: 0;
    border: 0;
  }
  .category-stream__variant-group {
    align-items: flex-start;
    flex-direction: column;
    gap: 5px;
  }
  .category-stream.is-source-page .category-stream__row,
  .category-stream.is-source-page.shows-images .category-stream__row,
  .category-stream.is-source-page.is-compact .category-stream__row,
  .category-stream.is-source-page.is-compact.shows-images .category-stream__row {
    grid-template-columns: var(--ranking-stream-mobile-rank-width) minmax(0, 1fr);
    gap: var(--ranking-stream-mobile-row-gap);
    min-height: var(--ranking-stream-mobile-row-min-height);
    padding: var(--ranking-stream-mobile-row-padding-block) var(--ranking-stream-mobile-row-padding-inline-end) var(--ranking-stream-mobile-row-padding-block) var(--ranking-stream-mobile-row-padding-inline-start);
  }
  .category-stream.is-source-page .category-stream__row.has-media,
  .category-stream.is-source-page.shows-images .category-stream__row.has-media {
    grid-template-columns: var(--ranking-stream-mobile-rank-width) var(--ranking-stream-mobile-media-width) minmax(0, 1fr);
  }
  .category-stream.is-source-page[data-cover-presentation="mixed"] .category-stream__row.has-media,
  .category-stream.is-source-page[data-cover-presentation="mixed"].shows-images .category-stream__row.has-media {
    grid-template-columns: var(--ranking-stream-mobile-rank-width) var(--ranking-stream-mobile-media-width) minmax(0, 1fr);
  }
  .category-stream.is-source-page[data-cover-presentation="square-uniform"] .category-stream__row.has-media,
  .category-stream.is-source-page[data-cover-presentation="square-uniform"].shows-images .category-stream__row.has-media {
    grid-template-columns: var(--ranking-stream-mobile-rank-width) 64px minmax(0, 1fr);
  }
  .category-stream.is-source-page[data-cover-presentation="portrait-uniform"] .category-stream__row.has-media,
  .category-stream.is-source-page[data-cover-presentation="portrait-uniform"].shows-images .category-stream__row.has-media {
    grid-template-columns: var(--ranking-stream-mobile-rank-width) 44px minmax(0, 1fr);
  }
  .category-stream.is-source-page .category-stream__media {
    width: var(--ranking-stream-mobile-media-width);
    height: var(--ranking-stream-mobile-media-height);
    max-width: var(--ranking-stream-mobile-media-width);
    max-height: var(--ranking-stream-mobile-media-height);
  }
  .category-stream.is-source-page[data-cover-presentation="mixed"] .category-stream__media {
    width: var(--ranking-stream-mobile-media-width);
    height: var(--ranking-stream-mobile-media-height);
    max-width: var(--ranking-stream-mobile-media-width);
    max-height: var(--ranking-stream-mobile-media-height);
  }
  .category-stream.is-source-page[data-cover-presentation="square-uniform"] .category-stream__media {
    width: 64px;
    height: 64px;
    max-width: 64px;
    max-height: 64px;
  }
  .category-stream.is-source-page[data-cover-presentation="portrait-uniform"] .category-stream__media {
    width: 44px;
    height: 64px;
    max-width: 44px;
    max-height: 64px;
  }
  .category-stream.is-source-page .category-stream__media.is-cover img {
    max-width: 100%;
    max-height: 100%;
  }
  .category-stream.is-source-page .category-stream__rank {
    font-size: 14px;
  }
  .category-stream.is-source-page .category-stream__rank.is-top {
    font-size: 16px;
  }
  .category-stream.is-source-page .category-stream__controls-card {
    grid-template-columns: minmax(0, 1fr);
  }
  .category-stream.is-source-page.is-minimal .category-stream__row,
  .category-stream.is-source-page.is-minimal.is-compact .category-stream__row {
    grid-template-columns: var(--ranking-stream-mobile-rank-width) minmax(0, 1fr);
    height: 40px;
    min-height: 40px;
  }
}

@keyframes category-stream-spin { to { transform: rotate(360deg); } }

.category-stream.is-source-page.uses-global-navigation .category-stream__body { grid-template-columns: minmax(0, 1fr); gap: 0; }
.category-stream.is-source-page.uses-global-navigation .category-stream__main { grid-column: 1; grid-row: 1; width: 100%; margin-inline: auto; }
.category-stream__context-status { margin-inline-start: auto; }
.category-stream__context-identity { flex: 0 1 auto; }
.category-stream__settings-trigger { align-self: center; flex: 0 0 auto; min-height: 32px; padding: 4px 10px; border: 1px solid var(--category-stream-border); border-radius: 7px; color: var(--category-stream-text); background: transparent; cursor: pointer; }
.category-stream__settings-trigger:hover { background: var(--category-stream-hover); }
.category-stream__settings-trigger:focus-visible { outline: 2px solid var(--category-stream-primary); outline-offset: 2px; }
.category-stream__bottom-pagination { display: flex; justify-content: center; padding: 24px 0 8px; }
@media (max-width: 680px) {
  .category-stream__context-top { gap: 8px; }
  .category-stream__context-status { margin-inline-start: 0; flex-basis: 100%; order: 3; }
  .category-stream__settings-trigger { margin-inline-start: auto; }
  .category-stream__settings-trigger { min-height: 44px; }
}

/* The available reading area, not the viewport, decides whether settings fit. */
/* ranking-reader is the full .reading-shell, including the switching navigation. */
.category-stream.is-source-page.uses-global-navigation .category-stream__controls { display: none; }
.category-stream__settings-menu { flex: 0 0 auto; margin-inline-start: auto; }
@container ranking-reader (min-width: 1080px) {
  .category-stream.is-source-page.uses-global-navigation:not(.is-quick-preview) .category-stream__body { grid-template-columns: minmax(0, 1fr) 220px; gap: 20px; }
  .category-stream.is-source-page.uses-global-navigation:not(.is-quick-preview) .category-stream__controls { display: block; grid-column: 2; grid-row: 1; position: sticky; top: calc(var(--site-header-height, 64px) + 20px); order: initial; padding: 12px 0 12px 20px; border-inline-start: 1px solid var(--category-stream-border); color: var(--category-stream-text); }
  .category-stream.is-source-page.uses-global-navigation:not(.is-quick-preview) .category-stream__settings-menu { display: none; }
}
@media(max-width:680px) { .category-stream__settings-menu { align-self: center; } }
</style>
