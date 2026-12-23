<template>
  <div ref="homeRef" class="home">
    <HomeAggregatedHub
      v-if="isHomeRoute && !searchQuery"
      v-model="homeViewMode"
    />
    <div v-if="isHomeRoute && canRecoverXhs && showCardWall" class="xhs-visibility-notice" role="status">
      <span>{{ xhsVisibilityCopy.hidden }}</span>
      <n-button size="small" secondary class="no-card-drag" @click.stop="restoreXhs">
        {{ xhsVisibilityCopy.restore }}
      </n-button>
    </div>
    <!-- <n-alert type="info" :show-icon="false" style="margin-bottom: 20px">
      站点未完工
    </n-alert> -->
    <div
      v-if="showCardWall && showAllSplitDirectory"
      class="all-split-layout"
    >

      <nav v-if="allCategorySections.length > 1" class="catalog-toc" :aria-label="allPageCopy.categoryDirectory">
        <strong>{{ allPageCopy.categoryDirectory }}</strong>
        <a v-for="section in allCategorySections" :key="section.id" :href="'#all-ranking-category-' + section.id" @click.prevent="jumpToSection(section.id)">{{ section.label }}</a>
      </nav>
      <div class="all-category-groups">
        <section
          v-for="section in allCategorySections"
          :id="'all-ranking-category-' + section.id"
          :key="section.id"
          class="all-category-section"
          :data-all-category="section.id"
        >
          <header class="all-category-section__header">
            <strong>{{ section.label }}</strong>
            <span>{{ rankingCountLabel(section.items.length) }}</span>
          </header>
          <div
            class="news-grid"
            :class="{ 'is-compact': store.compactMode }"
            :style="{ '--home-grid-columns': String(desktopColumns) }"
          >
            <div
              v-for="(item, index) in section.items"
              :key="item.cardKey"
              :data-source-key="item.name"
              :data-source-variant="item.projectionVariant || item.subtype || ''"
              class="news-card"
              :class="{
                'with-entrance': enableCardEntrance,
                'is-locate-spotlight': isLocatedCard(item),
                'is-locate-leaving': isLocatedCard(item) && isLocateLeaving,
              }"
              :style="{ animationDelay: Math.min(index, 8) / 20 + 0.1 + 's' }"
            >
              <span v-if="isLocatedCard(item)" class="locate-card-badge" role="status" aria-live="polite">{{ locateUiCopy.badge }}</span>
              <DirectorySourceCard v-if="item.directoryOnly" :source="item" />
              <CatalogCardViewport v-else :compact="store.compactMode" :label="getSourceDisplayLabel(item.name, locale, item.label || item.name)"><HotList :hotData="item" @dismiss-source="hideSource" /></CatalogCardViewport>
            </div>
          </div>
        </section>
      </div>
    </div>
    <draggable
      v-else-if="showCardWall && sortableNews[0]"
      v-model="sortableNews"
      class="news-grid"
      :class="{ 'is-compact': store.compactMode }"
      :style="{ '--home-grid-columns': String(desktopColumns) }"
      item-key="cardKey"
      :animation="180"
      :disabled="cardDragDisabled"
      handle=".card-drag-handle"
      filter=".no-card-drag, .no-card-drag *"
      :prevent-on-filter="false"
      :fallback-tolerance="8"
      :touch-start-threshold="8"
      ghost-class="news-card-ghost"
      chosen-class="news-card-chosen"
      drag-class="news-card-drag"
      @start="startCardDrag"
      @end="saveCardOrder"
    >
      <template #item="{ element: item, index }">
        <div
          :data-source-key="item.name"
          :data-source-variant="item.projectionVariant || item.subtype || ''"
          class="news-card"
          :class="{
            'with-entrance': enableCardEntrance,
            'is-locate-spotlight': isLocatedCard(item),
            'is-locate-leaving': isLocatedCard(item) && isLocateLeaving,
          }"
          :key="`${store.activeCategory}-${item.cardKey}`"
          :style="{ animationDelay: Math.min(index, 8) / 20 + 0.2 + 's' }"
        >
          <span v-if="isLocatedCard(item)" class="locate-card-badge" role="status" aria-live="polite">{{ locateUiCopy.badge }}</span>
          <DirectorySourceCard v-if="item.directoryOnly" :source="item" />
          <CatalogCardViewport v-else :compact="store.compactMode" :label="getSourceDisplayLabel(item.name, locale, item.label || item.name)"><HotList :hotData="item" @dismiss-source="hideSource" /></CatalogCardViewport>
        </div>
      </template>
    </draggable>
    <div
      class="error"
      v-if="
        categoryView === 'card' &&
        renderNews[0] &&
        sortableNews.length === 0
      "
    >
      <n-divider dashed class="tip">
        {{ t("common.emptyCategory") }}
      </n-divider>
    </div>
    <div class="error" v-else-if="!renderNews[0]">
      <n-divider dashed class="tip"> {{ t("common.noContent") }} </n-divider>
      <n-space justify="center">
        <n-button size="large" secondary strong @click="reset">
          {{ t("home.resetAction") }}
        </n-button>
      </n-space>
    </div>
  </div>
</template>

<script setup>
import { defineAsyncComponent } from "vue";
import { mainStore } from "@/store";
import HotList from "@/components/HotList.vue";
import CatalogCardViewport from "@/components/CatalogCardViewport.vue";
import DirectorySourceCard from "@/components/DirectorySourceCard.vue";
const HomeAggregatedHub = defineAsyncComponent(() => import("@/components/HomeAggregatedHub.vue"));
import draggable from "vuedraggable";
import { useI18n } from "vue-i18n";
import { useRoute, useRouter } from "vue-router";
import {
  getCategoryLabel,
  getCategoryNameBySlug,
  getLocaleFromRoute,
  normalizeLocale,
} from "@/utils/locale";
import { VARIANT_CATEGORY_PROJECTIONS } from "@/config/taxonomy-v3";
import {
  getSourceCategoryIds,
  sourceBelongsToCategory,
} from "@/utils/categoryTree";
import { getSourceDisplayLabel } from "@/utils/sourceLabels";
import { getSourceVariantOptions, getSourceContentOptions, getSourceContentVariant } from "@/utils/sourceSubtypes";
import { resolveResponsiveCardColumns } from "@/utils/responsiveColumns";
import { filterUnavailableXhsCards } from "@/utils/xhsCardVisibility.mjs";
import { useTrendsCatalogRevision } from "@/composables/useTrendsCatalogRevision";
import { getCategoryScopedContentOptions } from "@/utils/categoryVariantScope";

const store = mainStore();
const { t } = useI18n({ useScope: "global" });
const route = useRoute();
const router = useRouter();
const subtypeCatalogRevision = useTrendsCatalogRevision();
const enableCardEntrance = ref(true);
const isCardDragging = ref(false);
const isSubtypeInteracting = ref(false);
const sortableNews = ref([]);
const showUnavailableXhsForInspection = ref(false);
const activeLocateKey = ref("");
const activeLocateVariant = ref("");
const isLocateLeaving = ref(false);
let locateLeaveTimer = null;
let locateFadeTimer = null;
let locateRetryTimer = null;
let locateSettleTimer = null;

const LOCATE_COPY = {
  "zh-CN": { badge: "已定位" },
  "zh-TW": { badge: "已定位" },
  en: { badge: "Located" },
  ja: { badge: "発見" },
  ko: { badge: "위치" },
};
const locateUiCopy = computed(() => LOCATE_COPY[locale.value] || LOCATE_COPY.en);

const isLocatedCard = (item) => {
  if (!activeLocateKey.value || item?.name !== activeLocateKey.value) return false;
  if (activeLocateVariant.value && item?.projectionVariant) {
    return item.projectionVariant === activeLocateVariant.value;
  }
  return true;
};

const getLocateScrollContainer = (target) => {
  const scrollContainer =
    target.closest(".n-scrollbar-container") ||
    document.querySelector(".app-layout > .n-scrollbar > .n-scrollbar-container");
  if (scrollContainer && scrollContainer.scrollHeight > scrollContainer.clientHeight + 4) {
    return scrollContainer;
  }
  return null;
};

const resolveLocateScrollDelta = (target, scrollContainer = null) => {
  const targetRect = target.getBoundingClientRect();
  const currentCenter = targetRect.top + targetRect.height / 2;
  if (scrollContainer) {
    const containerRect = scrollContainer.getBoundingClientRect();
    const containerStyles = getComputedStyle(scrollContainer);
    const headerClearance =
      parseFloat(containerStyles.getPropertyValue("--site-header-height")) || 80;
    const topClearance = headerClearance + 16;
    const visibleHeight = Math.max(160, containerRect.height - topClearance);
    const desiredCenter = containerRect.top + topClearance + visibleHeight / 2;
    return currentCenter - desiredCenter;
  }
  const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 800;
  return currentCenter - viewportHeight / 2;
};

const scrollLocateTarget = (target, behavior = "smooth") => {
  const scrollContainer = getLocateScrollContainer(target);
  if (scrollContainer) {
    const delta = resolveLocateScrollDelta(target, scrollContainer);
    const maxTop = Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight);
    const nextTop = Math.min(maxTop, Math.max(0, scrollContainer.scrollTop + delta));
    scrollContainer.scrollTo({ top: nextTop, behavior });
    return;
  }
  target.scrollIntoView({ behavior, block: "center" });
};

const triggerLocateScroll = (attempt = 0) => {
  const key = activeLocateKey.value || queryValue(route.query.locate);
  if (!key || typeof document === "undefined") return;
  activeLocateKey.value = key;
  if (!activeLocateVariant.value) {
    activeLocateVariant.value = queryValue(route.query.variant);
  }
  const escaped =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(key)
      : key.replace(/"/g, '\\"');
  const candidates = [...document.querySelectorAll(`.news-card[data-source-key="${escaped}"]`)];
  const target =
    (activeLocateVariant.value
      ? candidates.find((el) => el.dataset.sourceVariant === activeLocateVariant.value)
      : null) || candidates[0];
  if (!target) {
    if (attempt < 10) {
      clearTimeout(locateRetryTimer);
      locateRetryTimer = window.setTimeout(() => triggerLocateScroll(attempt + 1), 160);
    }
    return;
  }
  scrollLocateTarget(target, "auto");
  clearTimeout(locateSettleTimer);
  locateSettleTimer = window.setTimeout(() => {
    if (!target.isConnected) return;
    const container = getLocateScrollContainer(target);
    if (Math.abs(resolveLocateScrollDelta(target, container)) > 48) {
      scrollLocateTarget(target, "smooth");
    }
  }, 420);
  clearTimeout(locateLeaveTimer);
  isLocateLeaving.value = false;
  clearTimeout(locateFadeTimer);
  locateLeaveTimer = window.setTimeout(() => {
    isLocateLeaving.value = true;
  }, 4500);
  locateFadeTimer = window.setTimeout(() => {
    activeLocateKey.value = "";
    activeLocateVariant.value = "";
    isLocateLeaving.value = false;
    if (queryValue(route.query?.locate) === key) {
      const nextQuery = { ...route.query };
      delete nextQuery.locate;
      delete nextQuery.variant;
      void router.replace({ path: route.path, query: nextQuery, hash: route.hash });
    }
  }, 5200);
};
// The health flag is transient. A manual hide uses the already-persisted
// newsArr.show preference, so a refresh never silently saves an outage.
const xhsFailed = computed(() => store.unavailableSources.includes("xiaohongshu"));
const xhsManuallyHidden = computed(() =>
  store.newsArr.some((item) => item.name === "xiaohongshu" && item.show === false)
);
const canRecoverXhs = computed(() =>
  xhsManuallyHidden.value ||
  (xhsFailed.value && !showUnavailableXhsForInspection.value)
);
const XHS_VISIBILITY_COPY = {
  "zh-CN": { hidden: "小红书榜单已隐藏，避免加载失败时占位。", restore: "重新显示" },
  "zh-TW": { hidden: "小紅書榜單已隱藏，避免載入失敗時佔位。", restore: "重新顯示" },
  en: { hidden: "Xiaohongshu is hidden after a loading failure.", restore: "Show again" },
  ja: { hidden: "小紅書は読み込みエラーのため非表示です。", restore: "再表示" },
  ko: { hidden: "샤오홍슈는 불러오기 실패로 숨겨졌습니다.", restore: "다시 표시" },
};
const xhsVisibilityCopy = computed(() =>
  XHS_VISIBILITY_COPY[locale.value] || XHS_VISIBILITY_COPY["zh-CN"]
);
const hideSource = (name) => {
  if (name !== "xiaohongshu") return;
  const source = store.newsArr.find((item) => item.name === name);
  if (!source) return;
  source.show = false; // Existing Pinia persistence; no registry deletion.
  showUnavailableXhsForInspection.value = false;
};
const restoreXhs = () => {
  const source = store.newsArr.find((item) => item.name === "xiaohongshu");
  if (source) source.show = true;
  // Allow inspecting the error card after a manual retry; otherwise a failed
  // request would immediately remove it again with no recovery control.
  showUnavailableXhsForInspection.value = true;
  store.markAvailable("xiaohongshu");
};
const homeRef = ref(null);
const jumpToSection = id => homeRef.value?.querySelector(`[data-all-category="${CSS.escape(String(id))}"]`)?.scrollIntoView({ block: "start", behavior: "auto" });
const homeWidth = ref(typeof window !== "undefined" ? window.innerWidth : 1400);
let homeResizeObserver = null;
const clampDesktopColumns = (value, fallback) => Math.min(5, Math.max(3, Math.round(Number(value) || fallback)));
const requestedDesktopColumns = computed(() =>
  store.compactMode
    ? clampDesktopColumns(store.homeCompactColumns, 5)
    : clampDesktopColumns(store.homeCardColumns, 4),
);
const desktopColumns = computed(() =>
  resolveResponsiveCardColumns({
    width: homeWidth.value,
    requested: requestedDesktopColumns.value,
    compact: store.compactMode,
  }),
);
const renderNews = computed(() => {
  const baseSources = store.newsArr
    .filter((item) => item.show)
    .map((item) => ({
      ...item,
      cardKey: `source:${item.name}`,
    }));
  const baseByName = new Map(baseSources.map((item) => [item.name, item]));
  const systemProjected = VARIANT_CATEGORY_PROJECTIONS.map((projection, index) => {
    const base = baseByName.get(projection.sourceName);
    if (!base) return null;
    const availableVariants = base.catalogManaged
      ? getSourceVariantOptions(projection.sourceName)
      : [];
    if (
      availableVariants.length &&
      !availableVariants.some((item) => item.value === projection.variant)
    ) {
      return null;
    }
    return {
      ...base,
      categoryIds: projection.categoryIds.slice(),
      order: Number(base.order || 0) + 0.0001 * (index + 1),
      cardKey: `system-projection:${projection.id}`,
      projectionInstanceId: `system:${projection.id}`,
      projectionVariant: projection.variant,
      projectionLabel: projection.label,
      projectionRemovable: false,
      systemProjection: true,
    };
  }).filter(Boolean);
  return [...baseSources, ...systemProjected].sort(
    (left, right) => Number(left.order || 0) - Number(right.order || 0),
  );
});
const forcedCategoryName = computed(() =>
  getCategoryNameBySlug(route.params?.categorySlug, store.categories),
);
const isHomeRoute = computed(() =>
  ["home", "home-locale"].includes(String(route.name || "")),
);
const HOME_VIEW_MODE_KEY = "dailyhot:home-view-mode";
const readInitialHomeViewMode = () => {
  if (typeof window === "undefined") return "hybrid";
  try {
    const saved = window.localStorage?.getItem(HOME_VIEW_MODE_KEY);
    if (saved === "hybrid" || saved === "aggregated" || saved === "cards") return saved;
  } catch {}
  return "hybrid";
};
const homeViewMode = ref(readInitialHomeViewMode());
watch(homeViewMode, (val) => {
  if (typeof window === "undefined") return;
  try { window.localStorage?.setItem(HOME_VIEW_MODE_KEY, val); } catch {}
});
const showCardWall = computed(() =>
  !isHomeRoute.value || Boolean(searchQuery.value) || homeViewMode.value !== "aggregated",
);
const isCategoryRoute = computed(() =>
  ["category", "category-locale"].includes(String(route.name || "")),
);
const supportsViewMode = computed(
  () => isHomeRoute.value || isCategoryRoute.value,
);
const categoryView = computed(() => "card");
const locale = computed(() => normalizeLocale(getLocaleFromRoute(route)));
const ALL_PAGE_COPY = {
  "zh-CN": {
    popular: "热门平台",
    categoryDirectory: "榜单分类目录",
    rankingCount: "{count} 个榜单",
    other: "其他",
  },
  "zh-TW": {
    popular: "熱門平台",
    categoryDirectory: "榜單分類目錄",
    rankingCount: "{count} 個榜單",
    other: "其他",
  },
  en: {
    popular: "Popular platforms",
    categoryDirectory: "Ranking categories",
    rankingCount: "{count} rankings",
    other: "Other",
  },
  ja: {
    categoryDirectory: "ランキング分類",
    rankingCount: "{count}件",
    other: "その他",
  },
  ko: {
    categoryDirectory: "랭킹 카테고리",
    rankingCount: "{count}개 랭킹",
    other: "기타",
  },
};
const allPageCopy = computed(
  () => ALL_PAGE_COPY[locale.value] || ALL_PAGE_COPY["zh-CN"],
);
const rankingCountLabel = (count) =>
  allPageCopy.value.rankingCount.replace("{count}", String(count));
const queryValue = (value) =>
  String(Array.isArray(value) ? value[0] || "" : value || "").trim();
const searchQuery = computed(() => queryValue(route.query.q).toLowerCase());
const sourceMatchesSearch = (item) => {
  const query = searchQuery.value;
  if (!query) return true;
  const categoryNames = Array.isArray(item.categoryIds)
    ? item.categoryIds
        .map((id) => store.categories.find((category) => category.id === id)?.name)
        .filter(Boolean)
    : [];
  const haystack = [
    item.name,
    item.label,
    item.category,
    item.subtype,
    item.projectionLabel,
    item.projectionVariant,
    ...categoryNames,
    getSourceDisplayLabel(item.name, locale.value, item.label || item.name),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
};
const currentCategoryName = computed(() =>
  forcedCategoryName.value ||
  (store.categoryEnabled && store.activeCategory !== "全部"
    ? store.activeCategory
    : ""),
);

const ALL_SPLIT_SCOPE = "__all__";
const normalizeVariantValues = (values = []) =>
  [
    ...new Set(
      (Array.isArray(values) ? values : [])
        .map((value) => String(value?.value ?? value ?? "").trim())
        .filter(Boolean),
    ),
  ];

const allSplitTargets = computed(() => {
  subtypeCatalogRevision.value;
  return renderNews.value
    .filter(
      (item) =>
        !item.systemProjection &&
        !item.projectionInstanceId &&
        !item.directoryOnly,
    )
    .map((item) => {
      const variants = normalizeVariantValues(
        getSourceContentOptions(item.name),
      );
      return variants.length > 1
        ? { sourceName: item.name, variants }
        : null;
    })
    .filter(Boolean);
});

const splitSelectionFor = (scopeRef, sourceName, variants = []) => {
  const normalizedVariants = normalizeVariantValues(variants);
  const allowed = new Set(normalizedVariants);
  const configured = store
    .getCategorySplitVariants(scopeRef, sourceName)
    .map(value => getSourceContentVariant(sourceName, String(value)))
    .filter((value) => allowed.has(String(value)));
  if (configured.length) return [...new Set(configured)];
  return store.isCategorySourceSplit(scopeRef, sourceName)
    ? normalizedVariants
    : [];
};

const allScopeNews = computed(() => {
  subtypeCatalogRevision.value;
  const baseSources = renderNews.value.filter(
    (item) => !item.systemProjection && !item.projectionInstanceId,
  );
  const scoped = [];

  for (const base of baseSources) {
    if (base.directoryOnly) {
      scoped.push(base);
      continue;
    }
    const options = getSourceContentOptions(base.name)
      .map((option) => ({
        value: String(option?.value || "").trim(),
        label: String(option?.label || option?.value || "").trim(),
      }))
      .filter((option) => option.value);
    const variants = normalizeVariantValues(options);

    if (variants.length < 2) {
      scoped.push(base);
      continue;
    }

    const selected = splitSelectionFor(
      ALL_SPLIT_SCOPE,
      base.name,
      variants,
    );
    const selectedSet = new Set(selected);
    const remaining = variants.filter((variant) => !selectedSet.has(variant));
    const sharedMeta = {
      categorySplitRef: ALL_SPLIT_SCOPE,
      categoryProjectionGroup: true,
      categoryAllProjectionVariants: variants,
      categorySplitVariants: selected,
    };

    if (remaining.length) {
      scoped.push({
        ...base,
        ...sharedMeta,
        categoryProjectionVariants: remaining,
        cardKey: `all-group:${base.name}`,
      });
    }

    options.forEach((option, index) => {
      if (!selectedSet.has(option.value)) return;
      const taxonomyProjection = VARIANT_CATEGORY_PROJECTIONS.find(
        (item) =>
          item.sourceName === base.name &&
          String(item.variant || "") === option.value,
      );
      scoped.push({
        ...base,
        ...sharedMeta,
        categoryIds: taxonomyProjection?.categoryIds?.length
          ? taxonomyProjection.categoryIds.slice()
          : Array.isArray(base.categoryIds)
            ? base.categoryIds.slice()
            : undefined,
        order: Number(base.order || 0) + 0.0001 * (index + 1),
        cardKey: `all-ranking:${base.name}:${option.value}`,
        projectionInstanceId: `all:${base.name}:${option.value}`,
        projectionVariant: option.value,
        projectionLabel: option.label,
        systemProjection: true,
        categoryProjectionVariants: [option.value],
        categorySplitProjection: true,
        categorySplitPrimary: remaining.length === 0 && index === 0,
      });
    });
  }

  return scoped.sort(
    (left, right) => Number(left.order || 0) - Number(right.order || 0),
  );
});

const scopedNews = computed(() => {
  const targetCategory = currentCategoryName.value;
  if (!targetCategory) {
    return allScopeNews.value;
  }

  subtypeCatalogRevision.value;
  const baseSources = renderNews.value.filter(
    (item) => !item.systemProjection && !item.projectionInstanceId,
  );
  const scoped = [];

  for (const base of baseSources) {
    if (base.directoryOnly) {
      if (sourceBelongsToCategory(base, targetCategory, store.categories)) {
        scoped.push(base);
      }
      continue;
    }
    const allOptions = getSourceContentOptions(base.name)
      .map((option) => ({
        value: String(option?.value || "").trim(),
        label: String(option?.label || option?.value || "").trim(),
      }))
      .filter((option) => option.value);
    const scopedOptions = getCategoryScopedContentOptions(
      base,
      targetCategory,
      store.categories,
    );

    if (!allOptions.length) {
      if (
        sourceBelongsToCategory(base, targetCategory, store.categories)
      ) {
        scoped.push(base);
      }
      continue;
    }
    if (!scopedOptions.length) continue;

    const variants = scopedOptions.map((option) => option.value);
    const splitVariants = splitSelectionFor(
      targetCategory,
      base.name,
      variants,
    );
    const splitSet = new Set(splitVariants);
    const splitOptions = scopedOptions.filter((option) =>
      splitSet.has(option.value),
    );
    const groupedOptions = scopedOptions.filter(
      (option) => !splitSet.has(option.value),
    );
    const allOptionIndex = new Map(
      allOptions.map((option, index) => [option.value, index]),
    );
    const sharedProjectionMeta = {
      categorySplitRef: targetCategory,
      categoryProjectionGroup: variants.length > 1,
      categoryAllProjectionVariants: variants,
      categorySplitVariants: splitVariants,
    };

    splitOptions.forEach((option, index) => {
      scoped.push({
        ...base,
        ...sharedProjectionMeta,
        categoryIds: Array.isArray(option.categoryIds)
          ? option.categoryIds.slice()
          : Array.isArray(base.categoryIds)
            ? base.categoryIds.slice()
            : undefined,
        order:
          Number(base.order || 0) +
          0.0001 * (Number(allOptionIndex.get(option.value) ?? index) + 1),
        cardKey:
          "category-ranking:" +
          targetCategory +
          ":" +
          base.name +
          ":" +
          option.value,
        projectionInstanceId:
          "category:" +
          targetCategory +
          ":" +
          base.name +
          ":" +
          option.value,
        projectionVariant: option.value,
        projectionLabel:
          option.projectionLabel || option.label || option.value,
        systemProjection: true,
        categoryProjectionVariants: [option.value],
        categorySplitProjection: true,
        categorySplitPrimary:
          groupedOptions.length === 0 && index === 0,
      });
    });

    if (!groupedOptions.length) continue;

    scoped.push({
      ...base,
      ...sharedProjectionMeta,
      categoryProjectionVariants: groupedOptions.map(
        (option) => option.value,
      ),
      categoryIds: [
        ...new Set(
          groupedOptions.flatMap((option) =>
            Array.isArray(option.categoryIds) ? option.categoryIds : [],
          ),
        ),
      ],
      ...(groupedOptions.length === 1
        ? {
            subtype:
              groupedOptions[0].projectionLabel ||
              groupedOptions[0].label ||
              base.subtype,
          }
        : {}),
      cardKey: "category-group:" + targetCategory + ":" + base.name,
    });
  }

  return scoped.sort(
    (left, right) => Number(left.order || 0) - Number(right.order || 0),
  );
});
const filteredNews = computed(() =>
  filterUnavailableXhsCards(
    categoryView.value === "card"
      ? scopedNews.value.filter(sourceMatchesSearch)
      : scopedNews.value,
    store.unavailableSources,
    showUnavailableXhsForInspection.value,
  ),
);

const showAllSplitDirectory = computed(() =>
  Boolean(
    isHomeRoute.value &&
      categoryView.value === "card" &&
      allSplitTargets.value.length &&
      allSplitTargets.value.every(
        (target) =>
          splitSelectionFor(
            ALL_SPLIT_SCOPE,
            target.sourceName,
            target.variants,
          ).length === target.variants.length,
      ),
  ),
);

const categoryPathForItem = (item) => {
  const [categoryId] = getSourceCategoryIds(item, store.categories);
  let node =
    store.categories.find(
      (category) => String(category.id) === String(categoryId || ""),
    ) ||
    store.categories.find((category) => category.name === item?.category) ||
    store.categories.find((category) => category.id === "general") ||
    null;
  const path = [];
  const seen = new Set();
  while (node && !seen.has(String(node.id))) {
    seen.add(String(node.id));
    path.unshift(node);
    node = node.parentId
      ? store.categories.find(
          (category) => String(category.id) === String(node.parentId),
        )
      : null;
  }
  return path;
};
const compareCategoryPaths = (left, right) => {
  const a = categoryPathForItem(left);
  const b = categoryPathForItem(right);
  const aGroupOrder = Number(a[1]?.order ?? 9999);
  const bGroupOrder = Number(b[1]?.order ?? 9999);
  if (aGroupOrder !== bGroupOrder) return aGroupOrder - bGroupOrder;

  const orderDiff = Number(left.order || 0) - Number(right.order || 0);
  if (orderDiff) return orderDiff;

  const depth = Math.max(a.length, b.length);
  for (let index = 2; index < depth; index += 1) {
    const aOrder = Number(a[index]?.order ?? 9999);
    const bOrder = Number(b[index]?.order ?? 9999);
    if (aOrder !== bOrder) return aOrder - bOrder;
  }
  return String(left.projectionLabel || left.label || left.name).localeCompare(
    String(right.projectionLabel || right.label || right.name),
    locale.value,
  );
};

const allCategorySections = computed(() => {
  if (!showAllSplitDirectory.value) return [];
  const groups = new Map();
  for (const item of filteredNews.value) {
    const path = categoryPathForItem(item);
    const category = path[0] || null;
    const id = String(category?.id || "other");
    if (!groups.has(id)) {
      groups.set(id, {
        id,
        category,
        label: category?.id === "general"
          ? allPageCopy.value.popular
          : category
          ? category.builtin
            ? getCategoryLabel(category.name, locale.value)
            : category.name
          : allPageCopy.value.other,
        order: Number(
          category?.navOrder ?? category?.order ?? 9999,
        ),
        items: [],
      });
    }
    groups.get(id).items.push(item);
  }
  return [...groups.values()]
    .map((section) => ({
      ...section,
      items: section.items.slice().sort(compareCategoryPaths),
    }))
    .sort((left, right) => left.order - right.order);
});

const syncSortableNews = () => {
  sortableNews.value = filteredNews.value.slice();
};
const cardDragDisabled = computed(() => isSubtypeInteracting.value);
let subtypeInteractionTimer = null;

watch(
  () => filteredNews.value.map((item) => item.cardKey).join("|"),
  () => {
    if (!isCardDragging.value) syncSortableNews();
  },
  { immediate: true },
);

onMounted(() => {
  window.setTimeout(() => {
    enableCardEntrance.value = false;
  }, 400);
  const updateHomeWidth = () => {
    if (homeRef.value) homeWidth.value = homeRef.value.getBoundingClientRect().width;
  };
  updateHomeWidth();
  if (typeof ResizeObserver !== "undefined" && homeRef.value) {
    homeResizeObserver = new ResizeObserver(updateHomeWidth);
    homeResizeObserver.observe(homeRef.value);
  } else {
    window.addEventListener("resize", updateHomeWidth);
    homeResizeObserver = { disconnect: () => window.removeEventListener("resize", updateHomeWidth) };
  }
  window.addEventListener(
    "dailyhot:subtype-interaction",
    handleSubtypeInteraction,
  );
  if (activeLocateKey.value) {
    nextTick(() => triggerLocateScroll());
  }
});

watch(
  () => [route.query.locate, route.query.variant, filteredNews.value.length],
  ([locateVal, variantVal]) => {
    const target = queryValue(locateVal);
    if (!target) return;
    if (target === "xiaohongshu") showUnavailableXhsForInspection.value = true;
    activeLocateKey.value = target;
    activeLocateVariant.value = queryValue(variantVal);
    nextTick(() => triggerLocateScroll());
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  clearTimeout(locateLeaveTimer);
  clearTimeout(locateFadeTimer);
  clearTimeout(locateRetryTimer);
  clearTimeout(locateSettleTimer);
  homeResizeObserver?.disconnect?.();
  homeResizeObserver = null;
  window.removeEventListener(
    "dailyhot:subtype-interaction",
    handleSubtypeInteraction,
  );
  if (subtypeInteractionTimer) clearTimeout(subtypeInteractionTimer);
});

const handleSubtypeInteraction = (event) => {
  if (subtypeInteractionTimer) {
    clearTimeout(subtypeInteractionTimer);
    subtypeInteractionTimer = null;
  }
  if (event?.detail?.active) {
    isSubtypeInteracting.value = true;
    return;
  }
  subtypeInteractionTimer = window.setTimeout(() => {
    isSubtypeInteracting.value = false;
    subtypeInteractionTimer = null;
  }, 120);
};

const startCardDrag = () => {
  isCardDragging.value = true;
  enableCardEntrance.value = false;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("dailyhot:hide-item-preview"));
  }
};

const saveCardOrder = () => {
  const scopedBaseNames = filteredNews.value
    .filter((item) => !item.projectionInstanceId)
    .map((item) => item.name);
  const orderedBaseNames = sortableNews.value
    .filter((item) => !item.projectionInstanceId)
    .map((item) => item.name);
  store.reorderVisibleNews(orderedBaseNames, scopedBaseNames);
  isCardDragging.value = false;
  syncSortableNews();
};

// 重置
const reset = () => {
  $dialog.warning({
    title: t("home.resetTitle"),
    content: t("home.resetContent"),
    positiveText: t("home.resetConfirm"),
    negativeText: t("home.resetCancel"),
    onPositiveClick: () => {
      if (typeof window !== "undefined") {
        if (window.$timeInterval) clearInterval(window.$timeInterval);
        if (window.$autoRefreshTimer) clearInterval(window.$autoRefreshTimer);
      }
      localStorage.clear();
      location.reload();
    },
  });
};
</script>

<style lang="scss" scoped>
.home {
  .xhs-visibility-notice {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 10px;
    padding: 9px 13px;
    border: 1px solid var(--n-border-color);
    border-radius: 10px;
    margin-bottom: 15px;
    color: var(--n-text-color-2);
    font-size: 13px;
  }

  .all-split-layout {
    display: grid;
    grid-template-columns: 112px minmax(0, 1fr);
    gap: 18px;
    align-items: start;
  }

  .all-category-toc {
    position: sticky;
    top: 76px;
    display: grid;
    gap: 2px;
    max-height: calc(100vh - 96px);
    overflow-y: auto;
    padding: 4px;

    button {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: 6px;
      width: 100%;
      min-height: 30px;
      padding: 5px 7px;
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: var(--n-text-color-3);
      cursor: pointer;
      text-align: left;
      transition: background 0.16s ease, color 0.16s ease;

      &:hover,
      &.is-active {
        background: var(--n-action-color);
        color: var(--n-text-color);
      }

      &.is-active {
        font-weight: 650;
      }

      span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      em {
        font-size: 10px;
        font-style: normal;
        font-variant-numeric: tabular-nums;
        opacity: 0.7;
      }
    }
  }

  .all-category-groups {
    min-width: 0;
  }

  .all-category-section {
    scroll-margin-top: calc(var(--navigation-sticky-top, 112px) + 12px);

    & + & {
      margin-top: 28px;
    }
  }

  .all-category-section__header {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 10px;
    padding: 0 2px;

    strong {
      font-size: 15px;
    }

    span {
      color: var(--n-text-color-3);
      font-size: 11px;
    }
  }

  .news-grid {
    display: grid;
    grid-template-columns: repeat(var(--home-grid-columns, 1), minmax(0, 1fr));
    gap: 24px;

    &.is-compact {
      gap: 10px 12px;
    }

    @media (max-width: 768px) {
      gap: 12px;
    }
  }

  .news-card.with-entrance {
    opacity: 0;
    transform: translateY(20px);
    animation-timing-function: cubic-bezier(0.42, 0, 0.58, 1);
    animation: cardShow 0.3s forwards ease-in-out;
  }
  .tip {
    font-size: 22px;
  }

  .news-card-ghost {
    opacity: 0.72;
  }

  .news-card-chosen,
  .news-card-drag {
    cursor: grabbing;
  }

  .news-card {
    position: relative;
    border-radius: 12px;
    scroll-margin-top: calc(var(--navigation-sticky-top, 80px) + 16px);
  }
  .news-card.is-locate-spotlight {
    --locate-accent: var(--n-primary-color, #ea444d);
    border-radius: 12px;
    animation: locate-breath-light 1.3s cubic-bezier(0.4, 0, 0.2, 1) 3 both;
    z-index: 4;
  }
  .news-card.is-locate-spotlight::after {
    content: "";
    position: absolute;
    inset: -1px;
    border-radius: inherit;
    pointer-events: none;
    z-index: 5;
    opacity: 0;
    animation: locate-focus-ripple 1.3s cubic-bezier(0.16, 1, 0.3, 1) 3 both;
  }
  .news-card.is-locate-spotlight :deep(.hot-list),
  .news-card.is-locate-spotlight :deep(.directory-source-card) {
    animation: locate-border-breath 1.3s cubic-bezier(0.4, 0, 0.2, 1) 3 both;
  }
  .news-card.is-locate-spotlight :deep(.n-card-header) {
    border-radius: 11px 11px 0 0;
    animation: locate-header-light 1.3s cubic-bezier(0.4, 0, 0.2, 1) 3 both;
  }
  .news-card.is-locate-spotlight.is-locate-leaving {
    animation: none;
    box-shadow: none;
    transition: box-shadow 0.65s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .news-card.is-locate-spotlight.is-locate-leaving :deep(.hot-list),
  .news-card.is-locate-spotlight.is-locate-leaving :deep(.directory-source-card) {
    animation: none;
    border-color: var(--n-border-color) !important;
    transition: border-color 0.65s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .news-card.is-locate-spotlight.is-locate-leaving :deep(.n-card-header) {
    animation: none;
    background: transparent;
    transition: background-color 0.65s cubic-bezier(0.16, 1, 0.3, 1);
  }
  .locate-card-badge {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    clip-path: inset(50%);
    white-space: nowrap;
    border: 0;
    pointer-events: none;
  }
  @keyframes locate-breath-light {
    0%, 100% {
      box-shadow:
        0 0 0 1px color-mix(in srgb, var(--locate-accent) 26%, transparent),
        0 0 0 3px color-mix(in srgb, var(--locate-accent) 8%, transparent),
        0 10px 26px -12px color-mix(in srgb, var(--locate-accent) 18%, rgba(15, 23, 42, 0.16));
    }
    42% {
      box-shadow:
        0 0 0 2px color-mix(in srgb, var(--locate-accent) 68%, transparent),
        0 0 0 9px color-mix(in srgb, var(--locate-accent) 24%, transparent),
        0 20px 44px -10px color-mix(in srgb, var(--locate-accent) 34%, rgba(15, 23, 42, 0.22));
    }
  }
  @keyframes locate-border-breath {
    0%, 100% {
      border-color: color-mix(in srgb, var(--locate-accent) 42%, var(--n-border-color));
    }
    42% {
      border-color: color-mix(in srgb, var(--locate-accent) 92%, transparent);
    }
  }
  @keyframes locate-header-light {
    0%, 100% {
      background: color-mix(in srgb, var(--locate-accent) 4.5%, transparent);
    }
    42% {
      background: color-mix(in srgb, var(--locate-accent) 14%, transparent);
    }
  }
  @keyframes locate-focus-ripple {
    0% {
      opacity: 0.85;
      box-shadow: 0 0 0 0 color-mix(in srgb, var(--locate-accent) 52%, transparent);
    }
    100% {
      opacity: 0;
      box-shadow: 0 0 0 15px color-mix(in srgb, var(--locate-accent) 0%, transparent);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .news-card.is-locate-spotlight,
    .news-card.is-locate-spotlight::after,
    .news-card.is-locate-spotlight :deep(.hot-list),
    .news-card.is-locate-spotlight :deep(.directory-source-card),
    .news-card.is-locate-spotlight :deep(.n-card-header) {
      animation: none;
    }
    .news-card.is-locate-spotlight::after {
      opacity: 0;
    }
    .news-card.is-locate-spotlight {
      box-shadow:
        0 0 0 2px color-mix(in srgb, var(--locate-accent) 55%, transparent),
        0 0 0 5px color-mix(in srgb, var(--locate-accent) 16%, transparent);
    }
  }
}

@media (max-width: 980px) {
  .home .all-split-layout {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }

  .home .all-category-toc {
    position: sticky;
    top: 56px;
    z-index: 3;
    display: flex;
    gap: 4px;
    max-height: none;
    overflow-x: auto;
    padding: 6px 0;
    background: var(--n-color);

    button {
      flex: 0 0 auto;
      width: auto;
      grid-template-columns: auto auto;
      white-space: nowrap;
    }
  }
}

// 出现动画
@keyframes cardShow {
  0% {
    opacity: 0;
    transform: translateY(20px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}


.home .all-split-layout { grid-template-columns: minmax(0, 1fr); }
.catalog-toc { display:flex; flex-direction:column; align-items:stretch; gap:4px; position:sticky; top:var(--navigation-sticky-top); font-size:13px; }
.catalog-toc strong { font-size:12px; font-weight:500; color:var(--n-text-color-3); padding:8px; }
.catalog-toc a { padding:8px; color:inherit; text-decoration:none; border-radius:5px; }
.catalog-toc a:hover, .catalog-toc a:focus-visible { color:var(--n-primary-color); background:var(--n-action-color); }
.home .all-split-layout:has(.catalog-toc) { display:grid; grid-template-columns:150px minmax(0,1fr); gap:20px; align-items:start; }
@media(max-width:900px) { .home .all-split-layout:has(.catalog-toc) { display:block; } .catalog-toc { flex-direction:row; flex-wrap:wrap; position:static; margin-bottom:12px; gap:3px; } .catalog-toc a { min-height:44px; box-sizing:border-box; } }
</style>

<style lang="scss">
html[data-dailyhot-theme="dark"] .home .news-card.is-locate-spotlight {
  animation: locate-breath-dark 1.3s cubic-bezier(0.4, 0, 0.2, 1) 3 both;
}
html[data-dailyhot-theme="dark"] .home .news-card.is-locate-spotlight .n-card-header {
  animation: locate-header-dark 1.3s cubic-bezier(0.4, 0, 0.2, 1) 3 both;
}
html[data-dailyhot-theme="dark"] .home .news-card.is-locate-spotlight.is-locate-leaving {
  animation: none;
  box-shadow: none;
}
html[data-dailyhot-theme="dark"] .home .news-card.is-locate-spotlight.is-locate-leaving .n-card-header {
  animation: none;
  background: transparent;
}
@keyframes locate-breath-dark {
  0%, 100% {
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--locate-accent) 30%, transparent),
      0 0 0 3px color-mix(in srgb, var(--locate-accent) 12%, transparent),
      0 12px 28px -12px rgba(0, 0, 0, 0.45);
  }
  42% {
    box-shadow:
      0 0 0 2px color-mix(in srgb, var(--locate-accent) 74%, transparent),
      0 0 0 10px color-mix(in srgb, var(--locate-accent) 30%, transparent),
      0 22px 48px -10px rgba(0, 0, 0, 0.62);
  }
}
@keyframes locate-header-dark {
  0%, 100% {
    background: color-mix(in srgb, var(--locate-accent) 7%, transparent);
  }
  42% {
    background: color-mix(in srgb, var(--locate-accent) 20%, transparent);
  }
}
@media (prefers-reduced-motion: reduce) {
  html[data-dailyhot-theme="dark"] .home .news-card.is-locate-spotlight,
  html[data-dailyhot-theme="dark"] .home .news-card.is-locate-spotlight .n-card-header {
    animation: none;
  }
}
</style>
