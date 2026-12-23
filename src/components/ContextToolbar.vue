<template>
  <h1 v-if="routeKind === 'home'" class="sr-only">{{ copy.homeHeading }}</h1>
  <nav
    v-if="visible"
    class="context-toolbar"
    :class="[`is-${store.siteTheme}`, { 'is-compact': store.compactMode }]"
    :aria-label="copy.context"
  >
    <div class="context-toolbar__left">
      <div
        v-if="routeKind === 'home' || routeKind === 'category' || routeKind === 'list'"
        class="context-breadcrumb"
        :aria-label="copy.breadcrumb"
      >
        <router-link
          :to="navigation.categoryLocation('__all__')" @click="followCategory($event, '__all__')"
          class="context-breadcrumb__home"
          :aria-label="allLabel"
          :title="allLabel"
        >
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="M3 8.1 9 3l6 5.1v6.4a.5.5 0 0 1-.5.5h-3.2v-4.2H6.7V15H3.5a.5.5 0 0 1-.5-.5V8.1Z" />
          </svg>
          <span>{{ allLabel }}</span>
        </router-link>

        <template v-for="category in categoryTrail" :key="category.id">
          <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
          <router-link :to="navigation.categoryLocation(category.id)" class="context-breadcrumb__item" :class="{ 'is-current': category.id === currentCategory?.id }" @click="followCategory($event, category.id)">
            <CatalogViewIcon />
            <component :is="routeKind === 'category' && category.id === currentCategory?.id ? 'h1' : 'span'" class="context-breadcrumb__page-title">{{ routeKind === 'category' && category.id === currentCategory?.id ? categoryPageHeading(category) : categoryLabel(category) }}</component>
          </router-link>
        </template>

        <template v-if="routeKind === 'list'">
          <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
          <span class="context-breadcrumb__item is-current">
            {{ currentSourceLabel }}
          </span>

          <template v-if="variantMenuOptions.length > 1">
            <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
            <n-dropdown
              trigger="manual"
              placement="bottom-start"
              :options="variantMenuOptions"
              :show="activeBreadcrumbMenu === 'variant'"
              :menu-props="() => breadcrumbMenuProps('variant')"
              @select="switchVariant"
            >
              <div
                class="context-breadcrumb__trigger"
                @pointerenter="handleBreadcrumbEnter('variant',$event)"
                @pointerleave="handleBreadcrumbLeave('variant',$event)"
              >
                <button type="button" class="context-breadcrumb__item is-current" aria-haspopup="menu" :aria-expanded="activeBreadcrumbMenu === 'variant'" @click="openBreadcrumbMenu('variant')" @keydown.esc.prevent="activeBreadcrumbMenu = ''; cancelBreadcrumbClose()">
                  <span>{{ currentVariantLabel }}</span>
                  <svg
                    class="context-breadcrumb__caret"
                    viewBox="0 0 12 12"
                    aria-hidden="true"
                  >
                    <path d="m2.5 4.5 3.5 3 3.5-3" />
                  </svg>
                </button>
              </div>
            </n-dropdown>
          </template>
        </template>
      </div>

      <div v-else-if="routeKind === 'quota-radar'" class="context-breadcrumb" :aria-label="copy.breadcrumb">
        <router-link
          :to="withSearch(buildHomePath(locale))"
          class="context-breadcrumb__home"
        >
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="M3 8.1 9 3l6 5.1v6.4a.5.5 0 0 1-.5.5h-3.2v-4.2H6.7V15H3.5a.5.5 0 0 1-.5-.5V8.1Z" />
          </svg>
          <span>{{ copy.home }}</span>
        </router-link>
        <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
        <router-link :to="buildFixedLocalePath(locale, '/category/ai')" class="context-breadcrumb__item">
          <span>AI</span>
        </router-link>
        <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
        <router-link
          v-if="quotaVendorBreadcrumbLabel"
          :to="buildFixedLocalePath(locale, '/ai-quota-radar')"
          class="context-breadcrumb__item"
        >
          <span>{{ clusterCopy.quotaRadar }}</span>
        </router-link>
        <span v-else class="context-breadcrumb__item is-current">{{ clusterCopy.quotaRadar }}</span>
        <template v-if="quotaVendorBreadcrumbLabel">
          <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
          <span class="context-breadcrumb__item is-current">{{ quotaVendorBreadcrumbLabel }}</span>
        </template>
      </div>

      <div v-else-if="routeKind === 'gta6'" class="context-breadcrumb" :aria-label="copy.breadcrumb">
        <router-link
          :to="withSearch(buildHomePath(locale))"
          class="context-breadcrumb__home"
        >
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="M3 8.1 9 3l6 5.1v6.4a.5.5 0 0 1-.5.5h-3.2v-4.2H6.7V15H3.5a.5.5 0 0 1-.5-.5V8.1Z" />
          </svg>
          <span>{{ copy.home }}</span>
        </router-link>
        <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
        <router-link :to="buildFixedLocalePath(locale, '/category/games')" class="context-breadcrumb__item">
          <span>{{ gamesParentLabel }}</span>
        </router-link>
        <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
        <router-link
          v-if="gta6SectionBreadcrumbLabel"
          :to="buildFixedLocalePath(locale, '/gta6')"
          class="context-breadcrumb__item"
        >
          <span>{{ clusterCopy.gamesGta6 }}</span>
        </router-link>
        <span v-else class="context-breadcrumb__item is-current">{{ clusterCopy.gamesGta6 }}</span>
        <template v-if="gta6SectionBreadcrumbLabel">
          <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
          <span class="context-breadcrumb__item is-current">{{ gta6SectionBreadcrumbLabel }}</span>
        </template>
      </div>

      <div v-else-if="currentTopic" class="context-breadcrumb" :aria-label="copy.breadcrumb">
        <router-link
          :to="withSearch(buildHomePath(locale))"
          class="context-breadcrumb__home"
        >
          <svg viewBox="0 0 18 18" aria-hidden="true">
            <path d="M3 8.1 9 3l6 5.1v6.4a.5.5 0 0 1-.5.5h-3.2v-4.2H6.7V15H3.5a.5.5 0 0 1-.5-.5V8.1Z" />
          </svg>
          <span>{{ copy.home }}</span>
        </router-link>
        <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
        <span class="context-breadcrumb__section">{{ copy.topic }}</span>
        <span class="context-breadcrumb__separator" aria-hidden="true">›</span>
        <n-dropdown
          trigger="manual"
          placement="bottom-start"
          :options="topicMenuOptions"
          :show="activeBreadcrumbMenu === 'topic'"
          :menu-props="() => breadcrumbMenuProps('topic')"
          @select="switchTopic"
        >
          <div
            class="context-breadcrumb__trigger"
            @pointerenter="handleBreadcrumbEnter('topic',$event)"
            @pointerleave="handleBreadcrumbLeave('topic',$event)"
          >
            <button type="button" class="context-breadcrumb__item is-current" aria-haspopup="menu" :aria-expanded="activeBreadcrumbMenu === 'topic'" @click="openBreadcrumbMenu('topic')" @keydown.esc.prevent="activeBreadcrumbMenu = ''; cancelBreadcrumbClose()">
              <span>{{ currentTopicLabel }}</span>
              <svg
                class="context-breadcrumb__caret"
                viewBox="0 0 12 12"
                aria-hidden="true"
              >
                <path d="m2.5 4.5 3.5 3 3.5-3" />
              </svg>
            </button>
          </div>
        </n-dropdown>
      </div>

      <RankingCategoryScope v-if="routeKind === 'category'" class="context-toolbar__subscopes" />
    </div>

    <div
      v-if="clusterTabs.length"
      class="context-toolbar__clusters"
      role="navigation"
      :aria-label="clusterCopy.navLabel"
    >
      <router-link
        v-for="tab in clusterTabs"
        :key="tab.id"
        :to="tab.to"
        class="context-cluster-tab"
        :class="{ 'is-active': tab.active }"
        :aria-current="tab.active ? 'page' : undefined"
      >
        <CatalogViewIcon v-if="tab.icon === 'rank'" class="context-cluster-tab__icon" />
        <svg v-else-if="tab.icon === 'board'" class="context-cluster-tab__icon" viewBox="0 0 16 16" aria-hidden="true">
          <rect x="2" y="2.5" width="12" height="11" rx="2" />
          <path d="M5.4 5.2v5.4M8 5.2v3.3M10.6 5.2v4.4" stroke-linecap="round" />
        </svg>
        <svg v-else-if="tab.icon === 'radar'" class="context-cluster-tab__icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M12.7 5.2a5.5 5.5 0 1 0 .8 3.3" stroke-linecap="round" />
          <path d="M10.4 6.4a2.8 2.8 0 1 0 .4 2" stroke-linecap="round" />
          <circle cx="8" cy="8" r="1.1" fill="currentColor" stroke="none" />
          <path d="M8 8l4.2-4.2" stroke-linecap="round" />
        </svg>
        <svg v-else-if="tab.icon === 'deals'" class="context-cluster-tab__icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2.5 8.2V3.5a1 1 0 0 1 1-1h4.7l5.3 5.3a1 1 0 0 1 0 1.4l-4.3 4.3a1 1 0 0 1-1.4 0L2.5 8.2Z" />
          <circle cx="5.4" cy="5.4" r=".9" fill="currentColor" stroke="none" />
        </svg>
        <span>{{ tab.label }}</span>
      </router-link>
    </div>
  </nav>
</template>

<script setup>
import {
  computed,
  onBeforeUnmount,
  ref,
} from "vue";
import { useRoute, useRouter } from "vue-router";
import { mainStore } from "@/store";
import { dropdownSelectionProps } from "@/utils/dropdownSelection";
import { GTA6_SUBROUTE_METADATA } from "@/config/site-metadata.mjs";
import {
  getCategoryByRef,
} from "@/utils/categoryTree";
import {
  buildFixedLocalePath,
  buildHomePath,
  getCategoryLabel,
  getLocaleFromRoute,
  getSourceNameBySlug,
  normalizeLocale,
} from "@/utils/locale";
import {
  getDefaultSourceSubtype,
  getSourceSubtypeOptions,
  getSourceContentControlGroups,
  getSourceContentVariant,
  resolveSourceSubtype,
} from "@/utils/sourceSubtypes";
import {
  getSourceDisplayLabel,
  getSubtypeLabel,
} from "@/utils/sourceLabels";
import { useTrendsCatalogRevision } from "@/composables/useTrendsCatalogRevision";
import {
  TOPIC_REGISTRY,
  buildTopicPath,
  getTopicByRouteName,
  getTopicLabel,
} from "@/config/topics";

import { useRankingNavigation } from "@/composables/useRankingNavigation";
import CatalogViewIcon from "@/components/CatalogViewIcon.vue";
import RankingCategoryScope from "@/components/RankingCategoryScope.vue";

const route = useRoute();
const router = useRouter();
const store = mainStore();
const navigation = useRankingNavigation();
const allLabel = computed(() => copy.value.home);
const followCategory = (event, id) => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigation.navigate({ kind: "category", scope: id }); };

const COPY = {
  "zh-CN": {
    "home": "首页",
    "homeHeading": "今日热榜",
    "context": "当前浏览位置",
    "breadcrumb": "当前位置",
    "topic": "专题",
    "rankingSuffix": "热榜"
  },
  "en": {
    "home": "Home",
    "homeHeading": "Today's Top Rankings",
    "context": "Current context",
    "breadcrumb": "Current location",
    "topic": "Topics",
    "rankingSuffix": " Rankings"
  },
  "zh-TW": {
    "home": "首頁",
    "homeHeading": "今日熱榜",
    "context": "目前瀏覽位置",
    "breadcrumb": "目前位置",
    "topic": "專題",
    "rankingSuffix": "熱榜"
  },
  "ja": {
    "home": "ホーム",
    "homeHeading": "本日の人気ランキング",
    "context": "現在の表示位置",
    "breadcrumb": "現在地",
    "topic": "特集",
    "rankingSuffix": "ランキング"
  },
  "ko": {
    "home": "홈",
    "homeHeading": "오늘의 인기 랭킹",
    "context": "현재 탐색 위치",
    "breadcrumb": "현재 위치",
    "topic": "주제",
    "rankingSuffix": " 랭킹"
  }
};

const CLUSTER_COPY = {
  "zh-CN": {
    navLabel: "板块导航",
    aiCategory: "AI热榜",
    aiTopic: "全网聚合看板",
    quotaRadar: "额度重置监控",
    gamesCategory: "游戏热榜",
    gamesTopic: "游戏优惠专题",
    gamesGta6: "GTA 6 专题",
    woolCategory: "省钱热榜",
    woolTopic: "实时羊毛雷达",
    entCategory: "文娱热榜",
    chiguaTopic: "全网吃瓜雷达",
    financeCategory: "财经热榜",
    financePulse: "财经快讯聚合",
    techCategory: "科技热榜",
    devRadar: "开源与开发者雷达",
    securityRadar: "安全与漏洞情报",
    newsCategory: "新闻热榜",
    globalNews: "全球主流头条",
  },
  "zh-TW": {
    navLabel: "板塊導覽",
    aiCategory: "AI熱榜",
    aiTopic: "全網聚合看板",
    quotaRadar: "額度重置監控",
    gamesCategory: "遊戲熱榜",
    gamesTopic: "遊戲優惠專題",
    gamesGta6: "GTA 6 專題",
    woolCategory: "省錢熱榜",
    woolTopic: "即時優惠雷達",
    entCategory: "文娛熱榜",
    chiguaTopic: "全網吃瓜雷達",
  },
  en: {
    navLabel: "Domain navigation",
    aiCategory: "AI Rankings",
    aiTopic: "AI Live Board",
    quotaRadar: "Quota Monitor",
    gamesCategory: "Game Rankings",
    gamesTopic: "Game Deals",
    gamesGta6: "GTA 6 Hub",
    woolCategory: "Deals Rankings",
    woolTopic: "Deals Radar",
    entCategory: "Entertainment",
    chiguaTopic: "Buzz Radar",
  },
  ja: {
    navLabel: "関連ナビ",
    aiCategory: "AI ランキング",
    aiTopic: "AI 総合ボード",
    quotaRadar: "クォータ監視",
    gamesCategory: "ゲームランキング",
    gamesTopic: "ゲームセール",
    gamesGta6: "GTA 6 特集",
    woolCategory: "お得ランキング",
    woolTopic: "お得レーダー",
    entCategory: "エンタメ",
    chiguaTopic: "話題レーダー",
  },
  ko: {
    navLabel: "관련 탐색",
    aiCategory: "AI 랭킹",
    aiTopic: "AI 통합 보드",
    quotaRadar: "할당량 모니터",
    gamesCategory: "게임 랭킹",
    gamesTopic: "게임 할인",
    gamesGta6: "GTA 6 허브",
    woolCategory: "할인 랭킹",
    woolTopic: "실시간 혜택",
    entCategory: "엔터테인먼트",
    chiguaTopic: "화제 레이더",
  },
};

const locale = computed(() => normalizeLocale(getLocaleFromRoute(route)));
const copy = computed(() => COPY[locale.value] || COPY["zh-CN"]);
const clusterCopy = computed(() => CLUSTER_COPY[locale.value] || CLUSTER_COPY["zh-CN"]);

const routeKind = computed(() => {
  const name = String(route.name || "");
  if (["home", "home-locale"].includes(name)) return "home";
  if (["category", "category-locale"].includes(name)) return "category";
  if (["list", "list-locale", "list-legacy"].includes(name)) return "list";
  if (["ai-quota-radar", "ai-quota-radar-locale", "ai-quota-radar-vendor", "ai-quota-radar-vendor-locale"].includes(name)) return "quota-radar";
  if (["gta6-radar", "gta6-radar-locale", "gta6-radar-section", "gta6-radar-section-locale"].includes(name)) return "gta6";
  if (name.includes("-topic")) return "topic";
  return "";
});

const quotaVendorBreadcrumbLabel = computed(() => {
  const slug = String(route.params?.vendorSlug || "").toLowerCase();
  return ({ antigravity: "Antigravity", chatgpt: "ChatGPT", claude: "Claude", grok: "Grok" })[slug] || "";
});

const gta6SectionBreadcrumbLabel = computed(() => {
  const slug = String(route.params?.sectionSlug || "").toLowerCase();
  const entry = GTA6_SUBROUTE_METADATA[slug];
  if (!entry) return "";
  return (entry[locale.value] || entry["zh-CN"])?.title || "";
});

const gamesParentLabel = computed(() => getCategoryLabel("游戏", locale.value));

const visible = computed(() =>
  ["category", "list", "topic", "quota-radar", "gta6"].includes(routeKind.value),
);
const currentTopic = computed(() => getTopicByRouteName(route.name));
const currentTopicLabel = computed(() =>
  currentTopic.value ? getTopicLabel(currentTopic.value, locale.value) : "",
);

const currentSourceName = computed(() => {
  if (routeKind.value !== "list") return "";
  return getSourceNameBySlug(
    route.params?.sourceSlug ||
      route.query?.type ||
      store.newsArr.find((item) => item.show)?.name ||
      "",
  );
});
const currentSourceMeta = computed(
  () =>
    store.newsArr.find((item) => item.name === currentSourceName.value) ||
    store.defaultNewsArr.find((item) => item.name === currentSourceName.value) ||
    null,
);
const currentCategory = computed(() => getCategoryByRef(store.categories, navigation.scope.value));

const categoryTrail = computed(() => {
  const result = [];
  const seen = new Set();
  let node = currentCategory.value;
  while (node && !seen.has(node.id)) {
    seen.add(node.id);
    result.unshift(node);
    node = node.parentId
      ? getCategoryByRef(store.categories, node.parentId)
      : null;
  }
  return routeKind.value === "list" ? result.slice(0, 1) : result;
});

const clusterKey = computed(() => {
  if (routeKind.value === "quota-radar") return "ai";
  if (routeKind.value === "gta6") return "games";
  if (routeKind.value === "topic") {
    const id = currentTopic.value?.id;
    if (id === "ai") return "ai";
    if (id === "game-deals") return "games";
    if (id === "wool") return "wool";
    if (id === "chigua") return "entertainment";
    if (id === "finance-pulse") return "finance";
    if (id === "dev-radar" || id === "security-radar") return "tech";
    if (id === "global-news") return "news";
    return "";
  }
  const topId = categoryTrail.value[0]?.id || currentCategory.value?.id || "";
  if (topId === "ai") return "ai";
  if (topId === "games") return "games";
  if (currentCategory.value?.id === "life-deals" || topId === "life") return "wool";
  if (topId === "entertainment") return "entertainment";
  if (topId === "finance") return "finance";
  if (topId === "tech") return "tech";
  if (topId === "news") return "news";
  return "";
});

const clusterTabs = computed(() => {
  const c = clusterCopy.value;
  const loc = locale.value;
  const rk = routeKind.value;
  const key = clusterKey.value;
  if (!key) return [];
  const topicId = currentTopic.value?.id || "";
  const inCategory = rk === "category" || rk === "list";

  if (key === "ai") {
    return [
      { id: "ai-cat", label: c.aiCategory, icon: "rank", to: buildFixedLocalePath(loc, "/category/ai"), active: inCategory },
      { id: "ai-topic", label: c.aiTopic, icon: "board", to: buildFixedLocalePath(loc, "/topic/ai"), active: rk === "topic" && topicId === "ai" },
      { id: "ai-quota", label: c.quotaRadar, icon: "radar", to: buildFixedLocalePath(loc, "/ai-quota-radar"), active: rk === "quota-radar", cta: true, liveDot: true },
    ];
  }
  if (key === "games") {
    return [
      { id: "games-cat", label: c.gamesCategory, icon: "rank", to: buildFixedLocalePath(loc, "/category/games"), active: inCategory },
      { id: "games-topic", label: c.gamesTopic, icon: "deals", to: buildFixedLocalePath(loc, "/topic/game-deals"), active: rk === "topic" && topicId === "game-deals" },
      { id: "games-gta6", label: c.gamesGta6, icon: "radar", to: buildFixedLocalePath(loc, "/gta6"), active: rk === "gta6", cta: true, liveDot: true },
    ];
  }
  if (key === "wool") {
    return [
      { id: "wool-cat", label: c.woolCategory, icon: "rank", to: buildFixedLocalePath(loc, "/category/deals"), active: inCategory },
      { id: "wool-topic", label: c.woolTopic, icon: "radar", to: buildFixedLocalePath(loc, "/topic/wool"), active: rk === "topic" && topicId === "wool", cta: true },
    ];
  }
  if (key === "finance") {
    return [
      { id: "finance-cat", label: c.financeCategory || "财经热榜", icon: "rank", to: buildFixedLocalePath(loc, "/category/finance"), active: inCategory },
      { id: "finance-pulse", label: c.financePulse || "财经快讯聚合", icon: "board", to: buildFixedLocalePath(loc, "/topic/finance-pulse"), active: rk === "topic" && topicId === "finance-pulse", cta: true, liveDot: true },
    ];
  }
  if (key === "tech") {
    return [
      { id: "tech-cat", label: c.techCategory || "科技热榜", icon: "rank", to: buildFixedLocalePath(loc, "/category/tech"), active: inCategory },
      { id: "dev-radar", label: c.devRadar || "开源与开发者雷达", icon: "board", to: buildFixedLocalePath(loc, "/topic/dev-radar"), active: rk === "topic" && topicId === "dev-radar" },
      { id: "security-radar", label: c.securityRadar || "安全与漏洞情报", icon: "radar", to: buildFixedLocalePath(loc, "/topic/security-radar"), active: rk === "topic" && topicId === "security-radar", cta: true },
    ];
  }
  if (key === "news") {
    return [
      { id: "news-cat", label: c.newsCategory || "新闻热榜", icon: "rank", to: buildFixedLocalePath(loc, "/category/news"), active: inCategory },
      { id: "global-news", label: c.globalNews || "全球主流头条", icon: "board", to: buildFixedLocalePath(loc, "/topic/global-news"), active: rk === "topic" && topicId === "global-news", cta: true },
    ];
  }
  if (key === "entertainment") {
    return [
      { id: "ent-cat", label: c.entCategory, icon: "rank", to: buildFixedLocalePath(loc, "/category/entertainment"), active: inCategory },
      { id: "chigua-topic", label: c.chiguaTopic, icon: "radar", to: buildFixedLocalePath(loc, "/topic/chigua"), active: rk === "topic" && topicId === "chigua", cta: true, liveDot: true },
    ];
  }
  return [];
});

const categoryLabel = (category) =>
  category?.builtin
    ? getCategoryLabel(category.name, locale.value)
    : category?.name || "";
const categoryPageHeading = (category) => {
  const label = categoryLabel(category);
  if (!label) return label;
  if (locale.value === "zh-CN" && category?.name === "音乐") {
    return "音乐热榜";
  }
  if (category?.parentId) return label;
  return `${label}${copy.value.rankingSuffix}`;
};

const currentSourceLabel = computed(() => {
  const item = currentSourceMeta.value;
  return getSourceDisplayLabel(
    currentSourceName.value,
    locale.value,
    item?.label || currentSourceName.value,
  );
});
const subtypeCatalogRevision = useTrendsCatalogRevision();
const variantOptions = computed(() => {
  subtypeCatalogRevision.value;
  return getSourceSubtypeOptions(currentSourceName.value);
});
const currentVariant = computed(() =>
  resolveSourceSubtype(
    variantOptions.value,
    route.params?.subtypeSlug ||
      route.query?.subtype ||
      getDefaultSourceSubtype(currentSourceName.value),
  ),
);
const variantMenuOptions = computed(() =>
  getSourceContentControlGroups(currentSourceName.value, currentVariant.value).flatMap(group => group.items || []).map((item) => ({
    key: item.value,
    label: getSubtypeLabel(item, locale.value),
    props: dropdownSelectionProps(getSourceContentVariant(currentSourceName.value, item.value) === getSourceContentVariant(currentSourceName.value, currentVariant.value), { current: true }),
  })),
);
const currentVariantLabel = computed(() => {
  const item = variantOptions.value.find(
    (option) => option.value === currentVariant.value,
  );
  return item ? getSubtypeLabel(item, locale.value) : "";
});

const topicMenuOptions = computed(() =>
  TOPIC_REGISTRY.map((topic) => ({
    key: topic.id,
    label: getTopicLabel(topic, locale.value),
    props: dropdownSelectionProps(topic.id === currentTopic.value?.id, { current: true }),
  })),
);

const queryValue = (value) =>
  String(Array.isArray(value) ? value[0] || "" : value || "");
let breadcrumbCloseTimer;
let breadcrumbOpenTimer;
const activeBreadcrumbMenu = ref("");

const currentSearchQuery = () => {
  const q = queryValue(route.query.q).trim();
  return q ? { q } : {};
};
const withSearch = (path) => ({ path, query: currentSearchQuery() });

const cancelBreadcrumbClose = () => {
  clearTimeout(breadcrumbCloseTimer);
  breadcrumbCloseTimer = undefined;
};
const cancelBreadcrumbOpen = () => {
  clearTimeout(breadcrumbOpenTimer);
  breadcrumbOpenTimer = undefined;
};
const openBreadcrumbMenu = (id) => {
  cancelBreadcrumbOpen();
  cancelBreadcrumbClose();
  activeBreadcrumbMenu.value = id;
};
const scheduleBreadcrumbMenuClose = (id) => {
  cancelBreadcrumbClose();
  breadcrumbCloseTimer = window.setTimeout(() => {
    if (activeBreadcrumbMenu.value === id) {
      activeBreadcrumbMenu.value = "";
    }
  }, 140);
};
const fineMouse = event => event.pointerType === "mouse" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const handleBreadcrumbEnter = (id, event) => {
  if (!fineMouse(event)) return;
  cancelBreadcrumbOpen();
  cancelBreadcrumbClose();
  breadcrumbOpenTimer = window.setTimeout(() => openBreadcrumbMenu(id), 130);
};
const handleBreadcrumbLeave = (id, event) => {
  if (!fineMouse(event)) return;
  cancelBreadcrumbOpen();
  if (activeBreadcrumbMenu.value === id) scheduleBreadcrumbMenuClose(id);
};
const breadcrumbMenuProps = (id) => ({
  onMouseenter: () => openBreadcrumbMenu(id),
  onMouseleave: () => scheduleBreadcrumbMenuClose(id),
});
const switchVariant = variant => {
  activeBreadcrumbMenu.value = "";
  navigation.navigate({ sourceName: currentSourceName.value, variant, scope: navigation.scope.value });
};
const switchTopic = (topicId) => {
  activeBreadcrumbMenu.value = "";
  const topic = TOPIC_REGISTRY.find((item) => item.id === topicId);
  if (!topic) return;
  router.push({
    path: buildTopicPath(topic, locale.value),
    query: currentSearchQuery(),
  });
};

onBeforeUnmount(() => { cancelBreadcrumbOpen(); cancelBreadcrumbClose(); });
</script>

<style scoped>
.context-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px 16px;
  flex-wrap: wrap;
  min-width: 0;
  margin: 0 0 12px;
  padding: 0;
  color: inherit;
  background: transparent;
  border: 0;
  box-shadow: none;
  font-size: 12px;
}
.context-toolbar__left {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 10px;
  min-width: 0;
  flex: 1 1 auto;
}
.context-breadcrumb {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px;
  min-width: 0;
}
.context-breadcrumb__home,
.context-breadcrumb__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  min-height: 28px;
  padding: 0 5px;
  border: 0;
  border-radius: 4px;
  color: inherit;
  background: transparent;
  text-decoration: none;
  font: inherit;
  cursor: pointer;
}
.context-breadcrumb__home { padding-left: 0; }
.context-breadcrumb__home svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.3;
  stroke-linejoin: round;
}
.context-breadcrumb__page-title { margin: 0; font-size: inherit; font-weight: inherit; }
.context-breadcrumb__item.is-current { font-weight: 600; }
.context-breadcrumb__separator { opacity: 0.45; padding: 0 2px; }
.context-breadcrumb__section { opacity: 0.7; }
.context-breadcrumb__trigger { display: flex; align-items: center; }
.context-breadcrumb__caret {
  display: block;
  width: 12px;
  height: 12px;
  flex: 0 0 12px;
  align-self:center;
  fill: none;
  stroke: currentColor;
  opacity: 0.66;
  stroke-width: 1.4;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.context-toolbar__clusters {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-left: auto;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
  padding: 3px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--n-border-color, rgba(128, 128, 128, 0.2)) 80%, transparent);
  background: color-mix(in srgb, var(--n-action-color, rgba(128, 128, 128, 0.08)) 65%, transparent);
}
.context-toolbar.is-dark .context-toolbar__clusters {
  border-color: rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
}
.context-toolbar__clusters::-webkit-scrollbar { display: none; }
.context-cluster-tab {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: 0 0 auto;
  min-height: 27px;
  padding: 3px 11px;
  border-radius: 999px;
  border: 1px solid transparent;
  color: var(--n-text-color-2, inherit);
  text-decoration: none;
  font-size: 12px;
  font-weight: 560;
  white-space: nowrap;
  transition: color 0.14s ease, border-color 0.14s ease, background-color 0.14s ease, box-shadow 0.14s ease;
}
.context-cluster-tab__icon {
  --catalog-icon-size: 13px;
  display: block;
  width: 13px;
  height: 13px;
  flex: 0 0 13px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.85;
}
.context-cluster-tab:not(.is-active):hover {
  color: var(--n-text-color, #0f172a);
  background: rgba(255, 255, 255, 0.9);
}
.context-toolbar.is-dark .context-cluster-tab {
  color: rgba(243, 244, 246, 0.78);
}
.context-toolbar.is-dark .context-cluster-tab:not(.is-active):hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.14);
}
.context-cluster-tab.is-active {
  background: color-mix(in srgb, var(--n-primary-color, #ea444d) 11%, var(--n-card-color, #ffffff));
  border-color: color-mix(in srgb, var(--n-primary-color, #ea444d) 34%, transparent);
  color: #cf2c36;
  font-weight: 650;
}
.context-toolbar.is-dark .context-cluster-tab.is-active {
  background: rgba(234, 68, 77, 0.18);
  border-color: rgba(255, 120, 127, 0.42);
  color: #ff8b92;
}
.context-cluster-tab.is-active .context-cluster-tab__icon {
  opacity: 1;
}
.context-cluster-tab.is-cta {
  background: color-mix(in srgb, #10a37f 10%, var(--n-card-color, #fff));
  border-color: color-mix(in srgb, #10a37f 32%, transparent);
  color: #0e8a6b;
  font-weight: 620;
}
.context-toolbar.is-dark .context-cluster-tab.is-cta {
  background: rgba(16, 163, 127, 0.16);
  border-color: rgba(52, 211, 153, 0.34);
  color: #34d399;
}
.context-cluster-tab.is-cta:hover {
  background: color-mix(in srgb, #10a37f 16%, var(--n-card-color, #fff));
  border-color: color-mix(in srgb, #10a37f 52%, transparent);
}
.context-toolbar.is-dark .context-cluster-tab.is-cta:hover {
  background: rgba(16, 163, 127, 0.26);
  border-color: rgba(52, 211, 153, 0.52);
  color: #6ee7b7;
}
.context-cluster-tab__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #10a37f;
}
.context-cluster-tab.is-active .context-cluster-tab__dot {
  background: var(--n-primary-color, #ea444d);
}
.context-toolbar.is-dark .context-cluster-tab.is-active .context-cluster-tab__dot {
  background: #ff8b92;
}
.context-toolbar :is(a, button):focus-visible {
  outline: 2px solid var(--n-primary-color, #ea444d);
  outline-offset: 1px;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
@media (max-width: 768px) {
  .context-toolbar { margin-bottom: 10px; gap: 6px; }
  .context-toolbar__left { width: 100%; }
  .context-breadcrumb__home,
  .context-breadcrumb__item { min-height: 36px; }
  .context-toolbar__clusters {
    width: 100%;
    margin-left: 0;
  }
  .context-cluster-tab { min-height: 32px; padding: 5px 11px; }
}
@media (prefers-reduced-motion: reduce) {
  .context-cluster-tab { transition: none; }
}
</style>
