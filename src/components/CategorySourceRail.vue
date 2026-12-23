<template>
  <section ref="rootEl" class="category-source-rail" :class="{ 'is-dark': store.siteTheme === 'dark' }">
    <aside class="category-source-rail__toc" :aria-label="copy.sourceDirectory">
      <div class="category-source-rail__toc-card">
        <div class="category-source-rail__toc-title">
          <strong>{{ copy.sourceDirectory }}</strong>
          <span>{{ props.sources.length }}</span>
        </div>
        <nav>
          <button
            v-for="source in orderedSources"
            :key="sourceInstanceKey(source)"
            type="button"
            class="category-source-rail__toc-item"
            :class="{ active: activeSource === sourceInstanceKey(source) }"
            :aria-current="activeSource === sourceInstanceKey(source) ? 'true' : undefined"
            @click="scrollToSource(source)"
          >
            <img :src="getSourceLogo(source.name)" alt="" @error="handleLogoError" />
            <span>{{ sourceLabel(source) }}</span>
            <i :class="sourceState(source)" aria-hidden="true"></i>
          </button>
        </nav>
      </div>
    </aside>

    <draggable
      v-model="orderedSources"
      class="category-source-rail__main"
      item-key="cardKey"
      handle=".category-source-section__drag"
      :animation="180"
      ghost-class="category-source-section--ghost"
      chosen-class="category-source-section--chosen"
      @end="handleSourceDragEnd"
    >
      <template #item="{ element: source }">
          <section
            :id="sectionId(source)"
            :ref="(el) => setSectionRef(source, el)"
            class="category-source-section"
            :data-source="sourceInstanceKey(source)"
          >
          <header class="category-source-section__header">
            <div class="category-source-section__identity">
              <img :src="getSourceLogo(source.name)" alt="" @error="handleLogoError" />
              <div>
                <strong>{{ sourceLabel(source) }}</strong>
                <span v-if="sourceSubtitle(source)">{{ sourceSubtitle(source) }}</span>
              </div>
            </div>
            <div v-if="!source.directoryOnly && sourceSubtypeOptions(source).length > 1" class="category-source-section__subtypes" :aria-label="sourceLabel(source)">
              <div
                v-for="group in sourceSubtypeGroups(source)"
                :key="group.key || group.label"
                class="category-source-section__subtype-group"
              >
                <span
                  v-if="sourceSubtypeGroups(source).length > 1 && group.label"
                  class="category-source-section__subtype-group-label"
                >{{ group.label }}</span>
                <div class="category-source-section__subtype-items">
                  <button
                    v-for="item in group.items || []"
                    :key="item.value"
                    type="button"
                    class="category-source-section__subtype"
                    :class="[{ active: sourceSubtype(source) === item.value }, 'is-' + sourceVariantState(source, item.value)]"
                    :aria-pressed="sourceSubtype(source) === item.value"
                    @click.stop="changeSourceSubtype(source, item.value)"
                  >
                    <span>{{ item.label }}</span>
                    <i class="category-source-section__subtype-state" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
            </div>
            <div class="category-source-section__tools">
              <RankingSplitControl
                v-if="!source.directoryOnly && categoryAllProjectionVariants(source).length > 1"
                :source-name="source.name"
                :category-ref="source.categorySplitRef"
                :variants="categoryAllProjectionVariants(source)"
                :split-variants="categorySplitVariants(source)"
                :projection-variant="source.categorySplitProjection ? source.projectionVariant : ''"
                :show-merge-all="Boolean(source.categorySplitPrimary)"
                compact
              />
              <div v-if="!source.directoryOnly" class="category-source-section__freshness">
                <span class="category-source-section__time">{{ sourceUpdateTime(source) || copy.updateFailed }}</span>
                <span v-if="sourceCadenceLabel(source)" class="category-source-section__cadence">{{ sourceCadenceLabel(source) }}</span>
                <button type="button" class="category-source-section__tool" :class="{ loading: sourceState(source) === 'loading' }" :title="copy.refreshLatest" :aria-label="copy.refreshLatest" @click.stop="loadSource(source, true)">
                  <Refresh />
                </button>
              </div>
              <button v-if="!source.projectionInstanceId" type="button" class="category-source-section__tool category-source-section__drag" :title="copy.dragSort" :aria-label="copy.dragSort">
                <Drag />
              </button>
              <a
                v-if="source.directoryOnly"
                class="category-source-section__more"
                :href="directorySourceUrl(source)"
                target="_blank"
                rel="noopener noreferrer nofollow"
                @click="openDirectorySource($event, source)"
              >
                {{ copy.viewOfficialRanking }} <span aria-hidden="true">↗</span>
              </a>
              <router-link v-else class="category-source-section__more" :to="sourcePath(source)">
                {{ copy.viewRanking }} <span aria-hidden="true">→</span>
              </router-link>
            </div>
          </header>

          <div v-if="source.directoryOnly" class="category-source-section__directory">
            <p>{{ copy.directoryDescription }}</p>
            <div class="category-source-section__directory-variants" :aria-label="copy.directoryVariants">
              <span
                v-for="item in sourceSubtypeOptions(source)"
                :key="item.value"
                class="category-source-section__directory-variant"
              >
                {{ item.label }}
              </span>
            </div>
          </div>
          <div v-else-if="sourceState(source) === 'idle' || sourceState(source) === 'loading'" class="category-source-section__rail is-loading">
            <div v-for="index in 4" :key="index" class="category-story-card skeleton"></div>
          </div>
          <div v-else-if="sourceState(source) === 'failed'" class="category-source-section__error">
            <span>{{ copy.loadFailed }}</span>
            <button type="button" @click="loadSource(source, true)">{{ copy.retry }}</button>
          </div>
          <div v-else-if="!sourceEntries(source).length" class="category-source-section__error">
            <span>{{ queryText ? copy.noSearchResults : copy.noContent }}</span>
          </div>
          <div v-else class="category-source-section__rail" tabindex="0">
            <a
              v-for="entry in sourceEntries(source)"
              :key="entry.key"
              class="category-story-card"
              :class="[{ 'has-cover': showStreamImages && Boolean(entry.cover) }, rankClass(entry.rank)]"
              :href="entry.href"
              :target="linkTarget"
              rel="noopener noreferrer nofollow"
              @click="openRailEntry($event, source, entry)"
            >
              <img
                v-if="showStreamImages && entry.cover"
                class="category-story-card__cover"
                :src="coverSrc(entry.cover)"
                :referrerpolicy="COVER_REFERRER_POLICY"
                alt=""
                loading="lazy"
                @error="hideBrokenCover"
              />
              <div class="category-story-card__scrim"></div>
              <span class="category-story-card__rank">{{ entry.rank }}</span>
              <RankingBadgeGroup
                v-if="entry.suffixBadges.length"
                class="category-story-card__badges"
                :badges="entry.suffixBadges"
              />
              <div class="category-story-card__content">
                <div class="category-story-card__title" :class="entry.resetTitleClasses">{{ entry.title }}</div>

                <p v-if="entry.description">{{ entry.description }}</p>
                <div class="category-story-card__meta" :class="{ 'has-reset': Boolean(entry.resetStatus) }">
                  <AiResetStatusBadge v-if="entry.resetStatus" :status="entry.resetStatus" :vendor="entry.resetVendor" :locale="locale" />
                  <span
                    v-if="entry.rankingMeta?.primaryMetric"
                    class="category-story-card__primary-metric"
                  >
                    <span
                      v-if="entry.rankingMeta.primaryMetric.key === 'hot'"
                      class="category-story-card__heat-label"
                      :aria-label="entry.rankingMeta.primaryMetric.label"
                    >
                      <n-icon :component="Fire" />
                    </span>
                    <span v-else>{{ entry.rankingMeta.primaryMetric.label }}</span>
                    <strong>{{ entry.rankingMeta.primaryMetric.value }}</strong>
                  </span>
                  <span v-else class="category-story-card__context-meta">{{ entry.sourceLabel }}</span>
                  <span v-if="entry.author" class="category-story-card__context-meta">{{ entry.author }}</span>
                </div>
              </div>
            </a>
          </div>
        </section>
      </template>
    </draggable>
  </section>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import draggable from 'vuedraggable';
import { Drag, Refresh } from '@icon-park/vue-next';
import RankingBadgeGroup from '@/components/RankingBadgeGroup.vue';
import AiResetStatusBadge from '@/components/AiResetStatusBadge.vue';
import {aiQuotaResetStatus,aiQuotaResetTitleClasses,aiQuotaVendor} from '@/utils/aiQuotaReset.mjs';
import RankingSplitControl from '@/components/RankingSplitControl.vue';
import { getDirectoryOnlySourceDetails } from '@/config/directorySources';
import { mainStore } from '@/store';
import { getSharedRanking } from '@/utils/rankingCollection';
import {
  buildSourceSubtypeParams,
  getDefaultSourceSubtype,
  getSourceSubtypeControlGroups,
  getSourceSubtypeOptions,
  getSourceVariantOption,
  persistSourceSubtype,
  readSourceSubtype,
  resolveSourceSubtype,
} from '@/utils/sourceSubtypes';
import { getSourceDisplayLabel, getSourceSubtitleLabel, localizeSubtypeGroups } from '@/utils/sourceLabels';
import { buildRankPath, getLocaleFromRoute, normalizeLocale } from '@/utils/locale';
import { getSourceLogo, applySourceLogoFallbackOnce } from '@/utils/sourceLogos';
import { COVER_REFERRER_POLICY, getCoverDisplaySrc } from '@/utils/imageProxy';
import { normalizeRankingBadges } from '@/utils/rankingBadges';
import { useTrendsCatalogRevision } from '@/composables/useTrendsCatalogRevision';
import { DATA_REFRESH_EVENT } from '@/utils/dataRefresh';
import { formatTime } from '@/utils/getTime';
import { getRankingItemMeta } from '@/utils/rankingItemMeta';
import { Fire } from '@icon-park/vue-next';
import { useItemMockupTrigger } from '@/composables/useItemMockupTrigger';

const props = defineProps({
  sources: { type: Array, default: () => [] },
});
const emit = defineEmits(['reorder']);

const route = useRoute();
const store = mainStore();
const { openItemMockup } = useItemMockupTrigger();
const showStreamImages = computed(() =>
  store.showImages !== false && store.showStreamImages !== false,
);
const { locale: i18nLocale } = useI18n({ useScope: 'global' });
const catalogRevision = useTrendsCatalogRevision();
const locale = computed(() => normalizeLocale(getLocaleFromRoute(route) || i18nLocale.value));
const COPY = {
  'zh-CN': {
    sourceDirectory: '来源目录',
    viewRanking: '查看榜单',
    viewOfficialRanking: '官方榜单',
    directoryDescription: '展示该平台的官方榜单类型；榜单内容前往平台官方页面查看。',
    directoryVariants: '官方榜单类型',
    loadFailed: '该来源暂时加载失败',
    retry: '重试',
    noSearchResults: '没有匹配当前搜索的条目',
    noContent: '暂无内容',
    heat: '热度',
    dragSort: '拖拽排序',
    refreshLatest: '更新',
    updateFailed: '更新时间未知',
  },
  en: {
    sourceDirectory: 'Sources',
    viewRanking: 'View ranking',
    viewOfficialRanking: 'Official ranking',
    directoryDescription: 'Browse the platform\'s official ranking types; ranking content opens on the official platform.',
    directoryVariants: 'Official ranking types',
    loadFailed: 'This source is temporarily unavailable',
    retry: 'Retry',
    noSearchResults: 'No items match the current search',
    noContent: 'No content',
    heat: 'Heat',
    dragSort: 'Drag to reorder',
    refreshLatest: 'Refresh',
    updateFailed: 'Update time unavailable',
  },
  'zh-TW': {
    sourceDirectory: '來源目錄',
    viewRanking: '查看榜單',
    viewOfficialRanking: '官方榜單',
    directoryDescription: '展示該平台的官方榜單類型；榜單內容前往平台官方頁面查看。',
    directoryVariants: '官方榜單類型',
    loadFailed: '此來源暫時載入失敗',
    retry: '重試',
    noSearchResults: '沒有符合目前搜尋的項目',
    noContent: '暫無內容',
    heat: '熱度',
    dragSort: '拖曳排序',
    refreshLatest: '更新',
    updateFailed: '更新時間未知',
  },
  ja: {
    sourceDirectory: 'ソース目次',
    viewRanking: 'ランキングを見る',
    viewOfficialRanking: '公式ランキング',
    directoryDescription: '公式ランキング種別を表示し、内容はプラットフォームの公式ページで確認できます。',
    directoryVariants: '公式ランキング種別',
    loadFailed: 'このソースは一時的に読み込めません',
    retry: '再試行',
    noSearchResults: '検索に一致する項目がありません',
    noContent: 'コンテンツがありません',
    heat: '注目度',
    dragSort: 'ドラッグで並べ替え',
    refreshLatest: '更新',
    updateFailed: '更新時刻不明',
  },
  ko: {
    sourceDirectory: '출처 목차',
    viewRanking: '랭킹 보기',
    viewOfficialRanking: '공식 랭킹',
    directoryDescription: '공식 랭킹 유형을 보여 주며, 내용은 플랫폼 공식 페이지에서 확인할 수 있습니다.',
    directoryVariants: '공식 랭킹 유형',
    loadFailed: '이 출처를 일시적으로 불러올 수 없습니다',
    retry: '다시 시도',
    noSearchResults: '검색과 일치하는 항목이 없습니다',
    noContent: '콘텐츠 없음',
    heat: '인기도',
    dragSort: '드래그하여 정렬',
    refreshLatest: '새로고침',
    updateFailed: '업데이트 시간 없음',
  },
};
const copy = computed(() => COPY[locale.value] || COPY['zh-CN']);
const sourceResults = reactive({});
const sourceSubtypes = reactive({});
const orderedSources = ref(props.sources.slice());
const sourceStates = reactive({});
const sectionRefs = new Map();
const activeSource = ref(props.sources[0]?.cardKey || (props.sources[0]?.name ? `source:${props.sources[0].name}` : ""));
const rootEl = ref(null);
let scrollHost = null;
let sourceLoadObserver = null;
const INITIAL_SOURCE_LOAD_COUNT = 5;
const linkTarget = computed(() => store.linkOpenType === 'open' ? '_blank' : '_self');
const queryText = computed(() => String(route.query.q || '').trim().toLowerCase());
let scrollFrame = 0;

const stripText = (value = '') => String(value || '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/gi, "'")
  .replace(/\s+/g, ' ')
  .trim();

const sourceInstanceKey = (source) =>
  String(source?.cardKey || (source?.projectionInstanceId
    ? `projection:${source.projectionInstanceId}`
    : `source:${source?.name || "unknown"}`));
const sourceLabel = (source) => {
  const base = getSourceDisplayLabel(
    source.name,
    locale.value,
    source.label || source.name,
  );
  const projectionLabel = String(source?.projectionLabel || "").trim();
  return source?.projectionInstanceId && projectionLabel
    ? `${base} · ${projectionLabel}`
    : base;
};
const categoryProjectionVariants = (source) =>
  [...new Set(
    (Array.isArray(source?.categoryProjectionVariants)
      ? source.categoryProjectionVariants
      : [])
      .map((value) => String(value || "").trim())
      .filter(Boolean),
  )];
const categoryAllProjectionVariants = (source) =>
  [...new Set(
    (Array.isArray(source?.categoryAllProjectionVariants)
      ? source.categoryAllProjectionVariants
      : categoryProjectionVariants(source))
      .map((value) => String(value || "").trim())
      .filter(Boolean),
  )];
const categorySplitVariants = (source) =>
  [...new Set(
    (Array.isArray(source?.categorySplitVariants)
      ? source.categorySplitVariants
      : [])
      .map((value) => String(value || "").trim())
      .filter(Boolean),
  )];

const availableSourceSubtypeOptions = (source) => {
  const options = getSourceSubtypeOptions(source?.name || "");
  const projected = categoryProjectionVariants(source);
  if (!projected.length) return options;
  const allowed = new Set(projected);
  return options.filter((item) => allowed.has(String(item?.value || "")));
};

const sourceSubtype = (source) => {
  if (source?.projectionInstanceId && source?.projectionVariant) {
    return String(source.projectionVariant);
  }
  const sourceName = source?.name || "";
  const options = availableSourceSubtypeOptions(source);
  const key = sourceInstanceKey(source);
  const preferred =
    sourceSubtypes[key] ||
    readSourceSubtype(sourceName) ||
    getDefaultSourceSubtype(sourceName);
  return options.length
    ? resolveSourceSubtype(options, preferred)
    : getDefaultSourceSubtype(sourceName);
};
const sourceSubtypeGroups = (source) => {
  if (source?.projectionInstanceId) return [];
  const projected = categoryProjectionVariants(source);
  const allowed = projected.length ? new Set(projected) : null;
  return localizeSubtypeGroups(
    getSourceSubtypeControlGroups(source.name, sourceSubtype(source)),
    locale.value,
  )
    .map((group) => ({
      ...group,
      items: (group.items || []).filter(
        (item) => !allowed || allowed.has(String(item?.value || "")),
      ),
    }))
    .filter((group) => (group.items || []).length);
};
const sourceSubtypeOptions = (source) =>
  sourceSubtypeGroups(source).flatMap((group) => group.items || []);
const sourceRuntimeKey = (source, subtype = sourceSubtype(source)) =>
  [sourceInstanceKey(source), subtype || "__default__"].join("::");
const sourceResult = (source, subtype = sourceSubtype(source)) =>
  sourceResults[sourceRuntimeKey(source, subtype)] || null;
const sourceState = (source, subtype = sourceSubtype(source)) =>
  source?.directoryOnly
    ? "loaded"
    : sourceStates[sourceRuntimeKey(source, subtype)] || "idle";
const sourceVariantState = (source, subtype) => sourceState(source, subtype);
const sourcePath = (source) =>
  buildRankPath(locale.value, source.name, sourceSubtype(source) || "");
const directorySourceUrl = (source) =>
  getDirectoryOnlySourceDetails(source?.name)?.officialRankingUrl || "#";

const openRailEntry = (event, source, entry) => {
  const entries = sourceEntries(source);
  const idx = entries.findIndex((candidate) => candidate.key === entry.key);
  openItemMockup({
    event,
    item: entry,
    items: entries.length ? entries : [entry],
    activeIndex: idx >= 0 ? idx : 0,
    sourceName: source?.name || "",
    sourceLabel: entry?.sourceLabel || source?.name || "",
    getSourceName: () => source?.name || "",
    getSourceLabel: (candidate) => candidate?.sourceLabel || entry?.sourceLabel || source?.name || "",
    getRank: (candidate, pos) => candidate?.rank || pos + 1,
    getFallbackUrl: (candidate) => candidate?.href || "",
    subtype: sourceSubtype(source),
    extraMeta: { surface: "category-source-rail" },
  });
};

const openDirectorySource = (event, source) => {
  const url = directorySourceUrl(source);
  if (!url || url === "#") return;
  const label = getSourceDisplayLabel(source?.name, locale.value, source?.name);
  openItemMockup({
    event,
    item: { title: label, url, desc: copy.value?.directoryDescription || "" },
    items: [{ title: label, url, desc: copy.value?.directoryDescription || "" }],
    activeIndex: 0,
    sourceName: source?.name || "",
    sourceLabel: label,
    getFallbackUrl: () => url,
    extraMeta: { surface: "category-source-rail-directory" },
  });
};
const sourceUpdateTime = (source) => {
  void store.timeData;
  const value = sourceResult(source)?.updateTime;
  return value ? formatTime(value, locale.value) : "";
};
const sourceCadenceSeconds = (source) =>
  Number(
    getSourceVariantOption(source.name, sourceSubtype(source))
      ?.recommendedRefreshIntervalSeconds,
  ) || 0;
const sourceCadenceLabel = (source) => {
  const seconds = sourceCadenceSeconds(source);
  if (!seconds) return "";
  if (seconds % 3600 === 0) return `${seconds / 3600}h`;
  if (seconds % 60 === 0) return `${seconds / 60}m`;
  return `${seconds}s`;
};
const rankClass = (rank) => ({
  'is-one': rank === 1,
  'is-two': rank === 2,
  'is-three': rank === 3,
});
const changeSourceSubtype = async (source, subtype) => {
  if (
    !source?.name ||
    source?.directoryOnly ||
    source?.projectionInstanceId ||
    !subtype ||
    sourceSubtype(source) === subtype
  ) {
    return;
  }
  const key = sourceInstanceKey(source);
  sourceSubtypes[key] = subtype;
  persistSourceSubtype(source.name, subtype);
  await loadSource(source, false);
};
const handleSourceDragEnd = () => {
  emit(
    "reorder",
    orderedSources.value.map((source) => sourceInstanceKey(source)),
  );
};
const sourceSubtitle = (source) => getSourceSubtitleLabel(
  sourceResult(source)?.subtitle || sourceResult(source)?.type || "",
  locale.value,
);
const sectionId = (source) => `category-source-${sourceInstanceKey(source)}`;
const setSectionRef = (source, el) => {
  const key = sourceInstanceKey(source);
  const previous = sectionRefs.get(key);
  if (previous && sourceLoadObserver) sourceLoadObserver.unobserve(previous);
  if (el) {
    sectionRefs.set(key, el);
    sourceLoadObserver?.observe(el);
  } else {
    sectionRefs.delete(key);
  }
};
const handleLogoError = (event) => {
  applySourceLogoFallbackOnce(event);
};
const coverSrc = (cover) => getCoverDisplaySrc(cover);
const hideBrokenCover = (event) => {
  const card = event.target?.closest?.('.category-story-card');
  event.target?.remove?.();
  card?.classList.remove('has-cover');
};

const buildParams = (source, subtype = sourceSubtype(source)) =>
  buildSourceSubtypeParams(source.name, subtype);
const STREAM_REQUEST_TIMEOUT_MS = 6000;
const STREAM_FALLBACK_DELAY_MS = 600;
const loadSource = async (source, force = false) => {
  if (source?.directoryOnly) return;
  const subtype = sourceSubtype(source);
  const runtimeKey = sourceRuntimeKey(source, subtype);
  if (!force && sourceResults[runtimeKey]) return;
  sourceStates[runtimeKey] = "loading";
  const useApi2 =
    source?.useApi2 || source?.api === 2 || source?.api === "api2";
  try {
    const response = await getSharedRanking(
      source.name,
      force,
      buildParams(source, subtype),
      {
        useApi2,
        forceNoCache: force,
        timeout: STREAM_REQUEST_TIMEOUT_MS,
        fallbackDelay: STREAM_FALLBACK_DELAY_MS,
      },
    );
    if (response?.usedFallback && response?.fallbackSuccess && !useApi2) {
      store.setSourceApi2(source.name, true);
    }
    if (response?.result?.code !== 200) throw new Error("source failed");
    sourceResults[runtimeKey] = response.result;
    sourceStates[runtimeKey] = "loaded";
    store.markAvailable(source.name);
  } catch {
    sourceStates[runtimeKey] = "failed";
    if (sourceSubtype(source) === subtype) {
      store.markUnavailable(source.name);
    }
  }
};

const loadSources = async (force = false, targets = props.sources) => {
  const queue = targets.filter(
    (source) =>
      !source?.directoryOnly && (force || !sourceResult(source)),
  );
  let cursor = 0;
  const worker = async () => {
    while (cursor < queue.length) {
      const source = queue[cursor++];
      await loadSource(source, force);
    }
  };
  await Promise.all(
    Array.from(
      { length: Math.min(4, Math.max(1, queue.length)) },
      () => worker(),
    ),
  );
};

const sourceEntries = (source) => {
  const sourceName = source.name;
  const result = sourceResult(source);
  const data = Array.isArray(result?.data) ? result.data : [];
  const query = queryText.value;
  let rank = 1;
  return data
    .filter((item) => {
      if (store.showPinnedRankings) return true;
      return !normalizeRankingBadges(item?.badges).some(
        (badge) => badge.kind === "pinned",
      );
    })
    .map((item) => {
      const title = stripText(item?.title || item?.originalTitle || "");
      const description = stripText(item?.desc || item?.originalDesc || "");
      const entry = {
        key: `${sourceInstanceKey(source)}:${item?.id || item?.url || item?.mobileUrl || title}:${rank}`,
        rank: rank++,
        title,
        description,
        hot: stripText(item?.hot || ""),
        author: stripText(item?.author || ""),
        rankingMeta: getRankingItemMeta(item, locale.value, {
          variant: result?.variant || sourceSubtype(source),
        }),
        cover: item?.cover || "",
        href: item?.url || item?.mobileUrl || "",
        resetStatus: aiQuotaResetStatus(item),
        resetVendor: aiQuotaVendor(item),
        resetTitleClasses: aiQuotaResetTitleClasses(item),
        suffixBadges: normalizeRankingBadges(item?.badges, 3).filter(
          (badge) => badge.placement !== "prefix",
        ),
        sourceLabel: getSourceDisplayLabel(
          sourceName,
          locale.value,
          result?.title || sourceName,
        ),
      };
      return entry;
    })
    .filter((entry) => entry.title && entry.href)
    .filter(
      (entry) =>
        !query ||
        [entry.title, entry.description, entry.hot, entry.author].some(
          (value) => value.toLowerCase().includes(query),
        ),
    )
    .slice(0, 15);
};

const syncActiveSource = () => {
  scrollFrame = 0;
  if (!orderedSources.value.length) return;
  const anchor = Math.max(120, Math.min(window.innerHeight * 0.28, 240));
  let candidate = sourceInstanceKey(orderedSources.value[0]);
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const source of orderedSources.value) {
    const key = sourceInstanceKey(source);
    const el = sectionRefs.get(key);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.bottom < anchor) {
      candidate = key;
      continue;
    }
    const distance = Math.abs(rect.top - anchor);
    if (rect.top <= anchor && rect.bottom >= anchor) {
      candidate = key;
      bestDistance = -1;
      break;
    }
    if (bestDistance !== -1 && distance < bestDistance) {
      bestDistance = distance;
      candidate = key;
    }
  }
  activeSource.value = candidate;
};
const queueActiveSync = () => {
  if (scrollFrame) return;
  scrollFrame = window.requestAnimationFrame(syncActiveSource);
};
const scrollToSource = (source) => {
  const key = sourceInstanceKey(source);
  const el = sectionRefs.get(key);
  if (!el) return;
  activeSource.value = key;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

watch(
  () => props.sources.map((source) => sourceInstanceKey(source)).join("|"),
  () => {
    orderedSources.value = props.sources.slice();
    if (
      !props.sources.some(
        (source) => sourceInstanceKey(source) === activeSource.value,
      )
    ) {
      activeSource.value = props.sources[0]
        ? sourceInstanceKey(props.sources[0])
        : "";
    }
    for (const source of props.sources) {
      const runtimeKey = sourceRuntimeKey(source);
      if (!sourceStates[runtimeKey]) sourceStates[runtimeKey] = "idle";
    }
    void loadSources(false, props.sources.slice(0, INITIAL_SOURCE_LOAD_COUNT));
    nextTick(() => {
      for (const el of sectionRefs.values()) sourceLoadObserver?.observe(el);
      queueActiveSync();
    });
  },
  { immediate: true },
);
watch(() => catalogRevision.value, () => {
  for (const source of props.sources) {
    const runtimeKey = sourceRuntimeKey(source);
    if (!sourceStates[runtimeKey]) sourceStates[runtimeKey] = "idle";
  }
  void loadSources(false, props.sources.slice(0, INITIAL_SOURCE_LOAD_COUNT));
});

const handleRefresh = () => {
  const loaded = props.sources.filter((source) => sourceResult(source));
  void loadSources(
    true,
    loaded.length ? loaded : props.sources.slice(0, INITIAL_SOURCE_LOAD_COUNT),
  );
};
onMounted(() => {
  scrollHost = rootEl.value?.closest?.('.n-scrollbar-container') || window;
  scrollHost.addEventListener('scroll', queueActiveSync, { passive: true });
  if (typeof IntersectionObserver !== 'undefined') {
    sourceLoadObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const sourceKey = entry.target?.dataset?.source;
        const source = props.sources.find(
          (item) => sourceInstanceKey(item) === sourceKey,
        );
        if (source) void loadSource(source);
      }
    }, {
      root: scrollHost === window ? null : scrollHost,
      rootMargin: '800px 0px 800px 0px',
      threshold: 0.01,
    });
    for (const el of sectionRefs.values()) sourceLoadObserver.observe(el);
  } else {
    void loadSources();
  }
  window.addEventListener('resize', queueActiveSync, { passive: true });
  window.addEventListener(DATA_REFRESH_EVENT, handleRefresh);
  nextTick(queueActiveSync);
});
onBeforeUnmount(() => {
  scrollHost?.removeEventListener?.('scroll', queueActiveSync);
  sourceLoadObserver?.disconnect();
  sourceLoadObserver = null;
  window.removeEventListener('resize', queueActiveSync);
  window.removeEventListener(DATA_REFRESH_EVENT, handleRefresh);
  if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
  scrollHost = null;
});
</script>

<style scoped>
.category-source-rail {
  --csr-primary: #ea444d;
  --csr-panel: #fff;
  --csr-panel-soft: #f7f7f8;
  --csr-border: rgba(31, 34, 37, 0.12);
  --csr-text: rgba(31, 34, 37, 0.94);
  --csr-text-2: rgba(31, 34, 37, 0.7);
  --csr-text-3: rgba(31, 34, 37, 0.54);
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  align-items: start;
  gap: 24px;
  width: 100%;
}
.category-source-rail.is-dark {
  --csr-primary: #ff737a;
  --csr-panel: #18181c;
  --csr-panel-soft: #202024;
  --csr-border: rgba(255,255,255,.13);
  --csr-text: rgba(255,255,255,.92);
  --csr-text-2: rgba(255,255,255,.72);
  --csr-text-3: rgba(255,255,255,.54);
}
.category-source-rail__toc {
  position: sticky;
  top: 82px;
}
.category-source-rail__toc-card {
  max-height: calc(100vh - 108px);
  overflow: auto;
  padding: 10px;
  border: 1px solid var(--csr-border);
  border-radius: 14px;
  background: var(--csr-panel);
}
.category-source-rail__toc-title {
  display: flex;
  justify-content: space-between;
  padding: 3px 7px 9px;
  color: var(--csr-text);
  font-size: 12px;
}
.category-source-rail__toc-title span { color: var(--csr-text-3); }
.category-source-rail__toc nav { display: grid; gap: 2px; }
.category-source-rail__toc-item {
  display: grid;
  grid-template-columns: 24px minmax(0,1fr) 8px;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 38px;
  padding: 5px 8px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--csr-text-2);
  cursor: pointer;
  font-size: 12px;
  text-align: left;
}
.category-source-rail__toc-item:hover { background: var(--csr-panel-soft); color: var(--csr-text); }
.category-source-rail__toc-item.active {
  background: color-mix(in srgb, var(--csr-primary) 11%, var(--csr-panel-soft));
  color: var(--csr-primary);
  box-shadow: inset 2px 0 0 var(--csr-primary);
  font-weight: 700;
}
.category-source-rail__toc-item img { width: 24px; height: 24px; border-radius: 6px; object-fit: contain; }
.category-source-rail__toc-item span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.category-source-rail__toc-item i { width: 6px; height: 6px; border-radius: 50%; background: var(--csr-border); }
.category-source-rail__toc-item i.loaded { background: #18a058; }
.category-source-rail__toc-item i.loading { background: #f0a020; }
.category-source-rail__toc-item i.failed { background: #d03050; }
.category-source-rail__main { min-width: 0; display: grid; gap: 16px; }
.category-source-section--ghost { opacity: .45; }
.category-source-section--chosen { cursor: grabbing; }
.category-source-section {
  min-width: 0;
  scroll-margin-top: 92px;
  padding: 12px;
  border: 1px solid var(--csr-border);
  border-radius: 14px;
  background: var(--csr-panel);
}
.category-source-section__header {
  display: grid;
  grid-template-columns: minmax(130px, auto) minmax(0, 1fr) auto;
  align-items: center;
  gap: 14px;
  margin-bottom: 9px;
}
.category-source-section__identity { display: flex; align-items: center; gap: 10px; min-width: 0; }
.category-source-section__identity > img { width: 32px; height: 32px; border-radius: 8px; object-fit: contain; }
.category-source-section__identity div { display: grid; min-width: 0; }
.category-source-section__identity strong { color: var(--csr-text); font-size: 15px; }
.category-source-section__identity span { color: var(--csr-text-3); font-size: 11px; }
.category-source-section__subtypes { display: flex; align-items: center; min-width: 0; gap: 8px; overflow-x: auto; scrollbar-width: none; }
.category-source-section__subtype-group { display: inline-flex; align-items: center; gap: 4px; flex: 0 0 auto; }
.category-source-section__subtype-group-label { color: var(--csr-text-3); font-size: 10px; font-weight: 600; white-space: nowrap; }
.category-source-section__subtype-items { display: inline-flex; align-items: center; gap: 4px; }
.category-source-section__subtypes::-webkit-scrollbar { display: none; }
.category-source-section__subtype { display: inline-flex; align-items: center; gap: 5px; flex: 0 0 auto; padding: 5px 8px; border: 0; border-radius: 7px; background: transparent; color: var(--csr-text-2); cursor: pointer; font: inherit; font-size: 11px; font-weight: 620; line-height: 1.1; }
.category-source-section__subtype:hover { background: var(--csr-panel-soft); color: var(--csr-text); }
.category-source-section__subtype.active { background: color-mix(in srgb, var(--csr-primary) 11%, var(--csr-panel-soft)); color: var(--csr-primary); font-weight: 730; }
.category-source-section__subtype-state { width: 5px; height: 5px; flex: 0 0 auto; border-radius: 50%; background: var(--csr-border); }
.category-source-section__subtype.is-loaded .category-source-section__subtype-state { background: #18a058; }
.category-source-section__subtype.is-loading .category-source-section__subtype-state { background: #f0a020; }
.category-source-section__subtype.is-failed .category-source-section__subtype-state { background: #d03050; }
.category-source-section__tools { display: flex; align-items: center; justify-content: flex-end; gap: 5px; min-width: 0; }
.category-source-section__freshness { display: inline-flex; align-items: center; gap: 2px; min-width: 0; }
.category-source-section__time { max-width: 92px; overflow: hidden; color: var(--csr-text-3); font-size: 10px; text-overflow: ellipsis; white-space: nowrap; }
.category-source-section__cadence { color: var(--csr-text-3); font-size: 9px; white-space: nowrap; }
.category-source-section__tool { display: inline-flex; align-items: center; justify-content: center; width: 26px; height: 26px; padding: 0; border: 0; border-radius: 7px; background: transparent; color: var(--csr-text-3); cursor: pointer; }
.category-source-section__tool:hover { background: var(--csr-panel-soft); color: var(--csr-text); }
.category-source-section__tool svg { width: 15px; height: 15px; }
.category-source-section__drag { cursor: grab; }
.category-source-section__drag:active { cursor: grabbing; }
.category-source-section__tool.loading svg { animation: csr-spin .8s linear infinite; }
.category-source-section__more { color: var(--csr-primary); font-size: 11px; font-weight: 650; text-decoration: none; white-space: nowrap; }
.category-source-section__rail {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: clamp(244px, 22vw, 292px);
  gap: 11px;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 1px 1px 9px;
  scroll-snap-type: x proximity;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--csr-text-3) 46%, transparent) transparent;
  scroll-behavior: smooth;
  overscroll-behavior-inline: contain;
}
.category-source-section__rail::-webkit-scrollbar { height: 7px; }
.category-source-section__rail::-webkit-scrollbar-track { background: transparent; }
.category-source-section__rail::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: 999px;
  background: color-mix(in srgb, var(--csr-text-3) 46%, transparent);
  background-clip: padding-box;
}
.category-source-section__rail::-webkit-scrollbar-thumb:hover {
  background: color-mix(in srgb, var(--csr-text-2) 66%, transparent);
  background-clip: padding-box;
}
.category-source-section__rail.is-loading { min-height: 174px; }
.category-source-section__directory {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  min-height: 132px;
  padding: 18px;
  border: 1px solid var(--csr-border);
  border-radius: 13px;
  background: var(--csr-panel-soft);
}
.category-source-section__directory p {
  margin: 0;
  color: var(--csr-text-3);
  font-size: 12px;
  line-height: 1.7;
}
.category-source-section__directory-variants {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.category-source-section__directory-variant {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid var(--csr-border);
  border-radius: 8px;
  background: var(--csr-panel);
  color: var(--csr-text-2);
  font-size: 12px;
}
.category-story-card {
  position: relative;
  box-sizing: border-box;
  display: block;
  min-width: 0;
  height: 174px;
  overflow: hidden;
  border: 1px solid var(--csr-border);
  border-radius: 13px;
  background: var(--csr-panel-soft);
  color: var(--csr-text);
  text-decoration: none;
  scroll-snap-align: start;
  isolation: isolate;
}
.category-story-card:hover { transform: translateY(-2px); box-shadow: 0 10px 28px rgba(0,0,0,.1); }
.category-story-card__cover { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -3; }
.category-story-card__scrim {
  position: absolute;
  inset: 0;
  z-index: -2;
  background:
    linear-gradient(180deg, rgba(6,8,12,.02) 0%, rgba(6,8,12,.04) 32%, rgba(6,8,12,.36) 68%, rgba(6,8,12,.9) 100%),
    linear-gradient(90deg, rgba(6,8,12,.18) 0%, transparent 48%);
  opacity: 0;
}
.category-story-card.has-cover { color: #fff; border-color: rgba(255,255,255,.16); background: #202124; }
.category-story-card.has-cover .category-story-card__scrim { opacity: 1; }
.category-story-card__rank {
  position: absolute;
  top: 10px;
  left: 10px;
  padding: 3px 7px;
  border-radius: 999px;
  border: 1px solid rgba(255,255,255,.18);
  background: rgba(12,14,18,.48);
  box-shadow: 0 3px 10px rgba(0,0,0,.16);
  color: #fff;
  font-size: 10px;
  font-weight: 800;
  backdrop-filter: blur(10px) saturate(1.2);
  -webkit-backdrop-filter: blur(10px) saturate(1.2);
}
.category-story-card:not(.has-cover) {
  background:
    radial-gradient(circle at 92% 8%, color-mix(in srgb, var(--csr-primary) 9%, transparent), transparent 34%),
    linear-gradient(145deg, var(--csr-panel), var(--csr-panel-soft));
}
.category-story-card:not(.has-cover) .category-story-card__rank { border-color: color-mix(in srgb, var(--csr-primary) 22%, transparent); background: color-mix(in srgb, var(--csr-primary) 12%, transparent); color: var(--csr-primary); }
.category-story-card.is-one .category-story-card__rank { background: rgba(234,68,77,.84); color: #fff; }
.category-story-card.is-two .category-story-card__rank { background: rgba(237,112,45,.84); color: #fff; }
.category-story-card.is-three .category-story-card__rank { background: rgba(238,173,63,.84); color: #fff; }
.category-story-card__badges { position: absolute; top: 10px; right: 10px; z-index: 2; max-width: calc(100% - 68px); }
.category-story-card__content {
  position: absolute;
  inset: auto 0 0;
  display: grid;
  gap: 6px;
  padding: 12px 13px;
}
.category-story-card:not(.has-cover) .category-story-card__content {
  inset: 0;
  grid-template-rows: auto minmax(0, 1fr) auto;
  align-content: stretch;
  padding: 46px 14px 12px;
}
.category-story-card.has-cover .category-story-card__content {
  padding-top: 28px;
  text-shadow: 0 1px 2px rgba(0,0,0,.52), 0 2px 8px rgba(0,0,0,.34);
}
.category-story-card__title {
  display: -webkit-box;
  overflow: hidden;
  font-size: 14px;
  font-weight: 750;
  line-height: 1.36;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.category-story-card:not(.has-cover) .category-story-card__title.is-quota-reset {
  color: var(--ai-vendor-openai-ink);
}
.category-story-card:not(.has-cover) .category-story-card__title.is-quota-reset.is-vendor-antigravity {
  background-image: var(--ai-vendor-antigravity-text-gradient);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}
.category-story-card:not(.has-cover) .category-story-card__title.is-quota-reset.is-vendor-openai {
  color: var(--ai-vendor-openai-ink);
}
.category-story-card:not(.has-cover) .category-story-card__title.is-quota-reset.is-vendor-claude {
  color: var(--ai-vendor-claude-ink);
}
.category-story-card:not(.has-cover) .category-story-card__title.is-quota-reset.is-vendor-grok {
  color: var(--ai-vendor-grok-ink);
}
.category-story-card:not(.has-cover) .category-story-card__title {
  -webkit-line-clamp: 3;
}
.category-story-card p {
  display: -webkit-box;
  margin: 0;
  overflow: hidden;
  color: inherit;
  opacity: .76;
  font-size: 11px;
  line-height: 1.4;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.category-story-card:not(.has-cover) p {
  -webkit-line-clamp: 3;
}
.category-story-card__meta { display: flex; justify-content: space-between; gap: 8px; color: inherit; font-size: 10px; }
.category-story-card__meta.has-reset{flex-wrap:wrap;align-items:center;gap:4px 8px}
.category-story-card__context-meta { opacity: .74; }
.category-story-card__primary-metric {
  display: inline-flex;
  align-items: baseline;
  gap: 3px;
  min-width: 0;
  color: inherit;
  font-variant-numeric: tabular-nums;
}
.category-story-card.has-cover p { opacity: .82; }
.category-story-card.has-cover .category-story-card__context-meta { opacity: .84; }
.category-story-card.skeleton { background: linear-gradient(100deg,var(--csr-panel-soft) 20%,color-mix(in srgb,var(--csr-panel-soft) 55%,var(--csr-panel)) 45%,var(--csr-panel-soft) 70%); background-size: 200% 100%; animation: csr-shimmer 1.4s linear infinite; }
.category-source-section__error { display: flex; align-items: center; justify-content: space-between; min-height: 92px; padding: 14px; border-radius: 12px; background: var(--csr-panel-soft); color: var(--csr-text-3); font-size: 12px; }
.category-source-section__error button { border: 0; background: transparent; color: var(--csr-primary); cursor: pointer; font-weight: 650; }
@keyframes csr-shimmer { to { background-position: -200% 0; } }
@keyframes csr-spin { to { transform: rotate(360deg); } }
@media (max-width: 900px) {
  .category-source-rail { grid-template-columns: 180px minmax(0,1fr); gap: 14px; }
  .category-source-section__rail { grid-auto-columns: min(78vw, 290px); }
}
@media (max-width: 680px) {
  .category-source-rail { grid-template-columns: minmax(0,1fr); }
  .category-source-rail__toc { position: sticky; top: 0; z-index: 4; overflow-x: auto; scrollbar-width: none; -ms-overflow-style: none; background: var(--csr-panel); border-bottom: 1px solid var(--csr-border); }
  .category-source-rail__toc::-webkit-scrollbar { display: none; }
  .category-source-rail__toc-card { display: flex; max-height: none; overflow: visible; padding: 7px 0; border: 0; border-radius: 0; }
  .category-source-rail__toc-title { display: none; }
  .category-source-rail__toc nav { display: flex; gap: 4px; }
  .category-source-rail__toc-item { grid-template-columns: 20px max-content; min-height: 32px; width: auto; padding: 4px 8px; }
  .category-source-rail__toc-item img { width: 20px; height: 20px; }
  .category-source-rail__toc-item i { display: none; }
  .category-source-section { padding: 10px; border-radius: 12px; }
  .category-source-section__header { grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }
  .category-source-section__subtypes { grid-column: 1 / -1; grid-row: 2; }
  .category-source-section__time { display: none; }
  .category-source-section__more { display: none; }
  .category-source-section__rail { grid-auto-columns: min(82vw, 286px); }
}
</style>
