<template>
  <main class="search-page" :style="themeStyle">
    <section class="search-page__hero">
      <div class="search-page__head">
        <h1>{{ copy.pageTitle }}</h1>
        <p>{{ copy.pageSubtitle }}</p>
      </div>
      <form class="search-page__form" role="search" @submit.prevent="submitSearch">
        <svg class="search-page__icon" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="8.5" cy="8.5" r="5.5" />
          <path d="m12.5 12.5 4 4" />
        </svg>
        <input
          v-model="draftQuery"
          type="search"
          :placeholder="copy.sitePlaceholder"
          :aria-label="copy.search"
          autocomplete="off"
        />
        <button
          v-if="draftQuery"
          type="button"
          class="search-page__clear"
          :aria-label="copy.clear"
          @click="clearQuery"
        >
          ×
        </button>
        <button type="submit" class="search-page__submit">{{ copy.searchButton }}</button>
      </form>

      <div v-if="historyItems.length" class="search-page__history">
        <span class="search-page__history-label">{{ copy.recentSearches }}:</span>
        <div class="search-page__chip-list">
          <div v-for="entry in historyItems" :key="entry.query" class="search-page__chip">
            <button type="button" @click="applyQuery(entry.query)">{{ entry.query }}</button>
            <button
              type="button"
              class="search-page__chip-del"
              :aria-label="copy.clear"
              @click="removeHistory(entry.query)"
            >
              ×
            </button>
          </div>
          <button type="button" class="search-page__clear-all" @click="clearAllHistory">
            {{ copy.clearHistory }}
          </button>
        </div>
      </div>
    </section>

    <section v-if="!activeQuery" class="search-page__discovery">
      <div class="search-page__discovery-intro">
        <h2>{{ copy.emptyQueryTitle }}</h2>
        <p>{{ copy.emptyQueryDesc }}</p>
      </div>

      <div class="search-page__discover-grid">
        <article class="search-page__card">
          <header class="search-page__card-head">
            <h3>{{ copy.guessSearch }}</h3>
            <button
              v-if="guessPagesCount > 1"
              type="button"
              class="search-page__link-btn"
              @click="rotateGuess"
            >
              ↻ {{ copy.rotateGuess }}
            </button>
          </header>
          <div class="search-page__guess-grid">
            <button
              v-for="item in visibleGuessQueries"
              :key="item.id"
              type="button"
              class="search-page__guess-item"
              @click="applyQuery(item.query)"
            >
              <span>{{ item.label }}</span>
              <span v-if="item.tag" class="search-page__guess-tag" :class="`is-${item.kind}`">
                {{ item.tag }}
              </span>
            </button>
          </div>
        </article>

        <article class="search-page__card">
          <header class="search-page__card-head">
            <h3>{{ copy.guessWatch }}</h3>
          </header>
          <div class="search-page__watch-list">
            <a
              v-for="(item, idx) in guessYouWatchList"
              :key="item.id"
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              class="search-page__watch-row"
              @click="openSearchItem($event, item, guessYouWatchList, idx, 'guess_watch')"
            >
              <strong>{{ item.title }}</strong>
              <small>
                {{ item.sourceName }} #{{ item.bestRank }}
                <template v-if="item.sourceCount > 1">
                  · {{ copy.crossSourceTag.replace('{count}', String(item.sourceCount)) }}
                </template>
              </small>
            </a>
          </div>
        </article>
      </div>

      <article class="search-page__card search-page__boards-card">
        <header class="search-page__card-head">
          <h3>{{ copy.hotBoardsTitle }}</h3>
          <div class="search-page__tabs" role="tablist">
            <button
              type="button"
              role="tab"
              :aria-selected="activeBoardKey === 'global'"
              :class="{ 'is-active': activeBoardKey === 'global' }"
              @click="selectBoardTab('global')"
            >
              {{ copy.globalBoardTab }}
            </button>
            <button
              v-for="board in discoverData.categoryHotBoards || []"
              :key="board.category"
              type="button"
              role="tab"
              :aria-selected="activeBoardKey === board.category"
              :class="{ 'is-active': activeBoardKey === board.category }"
              @click="selectBoardTab(board.category)"
            >
              {{ board.label }}
            </button>
          </div>
        </header>
        <ol v-if="activeBoardItems.length" class="search-page__board-grid">
          <li v-for="(item, idx) in activeBoardItems" :key="item.id">
            <a
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              @click="openSearchItem($event, item, activeBoardItems, idx, 'hot_board')"
            >
              <span class="search-page__rank-num" :class="`is-top-${idx + 1}`">{{ idx + 1 }}</span>
              <span>
                <strong>{{ item.title }}</strong>
                <small>
                  {{ item.sourceName }} #{{ item.bestRank }}
                  <template v-if="item.sourceCount > 1">
                    · {{ copy.crossSourceTag.replace('{count}', String(item.sourceCount)) }}
                  </template>
                </small>
              </span>
            </a>
          </li>
        </ol>
      </article>
    </section>

    <section v-else class="search-page__workspace">
      <div class="search-page__toolbar">
        <div class="search-page__scope-tabs" role="tablist">
          <button
            v-for="tab in scopeTabs"
            :key="tab.value"
            type="button"
            role="tab"
            :aria-selected="scope === tab.value"
            :class="{ 'is-active': scope === tab.value }"
            @click="setScope(tab.value)"
          >
            {{ tab.label }}
            <span class="search-page__count">{{ tab.count }}</span>
          </button>
        </div>

        <div v-if="scope !== 'destinations'" class="search-page__controls">
          <label>
            <span>{{ copy.rangeLabel }}</span>
            <select :value="range" @change="setRange($event.target.value)">
              <option value="24h">{{ copy.range24h }}</option>
              <option value="7d">{{ copy.range7d }}</option>
              <option value="30d">{{ copy.range30d }}</option>
              <option value="all">{{ copy.rangeAll }}</option>
            </select>
          </label>
          <label>
            <span>{{ copy.sortLabel }}</span>
            <select :value="sort" @change="setSort($event.target.value)">
              <option value="relevance">{{ copy.sortRelevance }}</option>
              <option value="recent">{{ copy.sortRecent }}</option>
              <option value="rank">{{ copy.sortRank }}</option>
            </select>
          </label>
        </div>
      </div>

      <div v-if="scope !== 'destinations' && (categoryFacets.length || sourceFacets.length)" class="search-page__facets">
        <div v-if="categoryFacets.length" class="search-page__facet-group">
          <button
            type="button"
            :class="{ 'is-active': !selectedCategory }"
            @click="setCategory('')"
          >
            {{ copy.allCategories }}
          </button>
          <button
            v-for="cat in categoryFacets"
            :key="cat.key"
            type="button"
            :class="{ 'is-active': selectedCategory === cat.key }"
            @click="setCategory(selectedCategory === cat.key ? '' : cat.key)"
          >
            {{ cat.label }} ({{ cat.count }})
          </button>
        </div>
        <div v-if="sourceFacets.length" class="search-page__facet-group">
          <button
            type="button"
            :class="{ 'is-active': !selectedSource }"
            @click="setSource('')"
          >
            {{ copy.allSources }}
          </button>
          <button
            v-for="src in sourceFacets.slice(0, 10)"
            :key="src.key"
            type="button"
            :class="{ 'is-active': selectedSource === src.key }"
            @click="setSource(selectedSource === src.key ? '' : src.key)"
          >
            {{ src.name }} ({{ src.count }})
          </button>
        </div>
      </div>

      <div v-if="scope === 'destinations' || (scope === 'all' && matchedDestinations.length)" class="search-page__dest-block">
        <h3>{{ copy.destinationsTab }} ({{ matchedDestinations.length }})</h3>
        <div class="search-page__dest-grid">
          <div v-for="dest in visibleDestinations" :key="dest.id" class="search-page__dest-item">
            <a
              v-if="dest.externalUrl"
              :href="dest.externalUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="search-page__dest-card"
              @click="openExternalEntry($event, dest)"
            >
              <img v-if="dest.icon" :src="dest.icon" alt="" @error="logoError" />
              <span>
                <strong>{{ dest.label }}</strong>
                <small>{{ dest.detail }}</small>
              </span>
              <span aria-hidden="true">↗</span>
            </a>
            <router-link v-else :to="dest.location" class="search-page__dest-card">
              <img v-if="dest.icon" :src="dest.icon" alt="" @error="logoError" />
              <span v-else class="search-page__kind-icon" aria-hidden="true">
                {{ dest.kind === 'category' ? '#' : dest.kind === 'event' ? '◷' : '◇' }}
              </span>
              <span>
                <strong>{{ dest.label }}</strong>
                <small>{{ dest.detail }}</small>
              </span>
              <span aria-hidden="true">›</span>
            </router-link>
            <router-link
              v-if="dest.locateTarget"
              :to="{ path: dest.locateTarget.path, query: dest.locateTarget.query }"
              class="search-page__dest-locate"
            >
              📍 {{ copy.locateInCategory.replace('{category}', dest.locateTarget.categoryLabel) }}
            </router-link>
          </div>
        </div>
      </div>

      <template v-if="scope !== 'destinations'">
        <p class="search-page__summary">
          {{ copy.totalSummary.replace('{total}', String(searchResult.total || 0)) }}
        </p>

        <div v-if="loading && !items.length" class="search-page__state">
          {{ copy.loadingPreview }}
        </div>

        <div v-else-if="items.length" class="search-page__results-list">
          <article v-for="(item, idx) in items" :key="item.id" class="search-page__result-card">
            <div class="search-page__result-meta">
              <span class="search-page__status-badge" :class="`is-${item.status}`">
                {{ formatStatusTag(item) }}
              </span>
              <span class="search-page__source-pill">{{ formatResultSourceName(item) }}</span>
              <span v-if="item.categoryLabel" class="search-page__cat-pill">
                {{ item.categoryLabel }}
              </span>
              <span class="search-page__time">
                {{ copy.firstSeen }}: {{ formatDateLabel(item.firstSeenAt) }}
                · {{ copy.lastSeen }}: {{ formatRelativeTime(item.lastSeenAt, copy) }}
                <template v-if="item.status === 'history' && item.leftAt">
                  · {{ copy.leftAt }}: {{ formatRelativeTime(item.leftAt, copy) }}
                </template>
              </span>
            </div>

            <h3 class="search-page__result-title">
              <a
                :href="item.url"
                target="_blank"
                rel="noopener noreferrer"
                @click="openSearchItem($event, item, items, idx, 'search_result')"
              >
                <template v-for="(seg, idx) in highlightSegments(item.title, activeQuery)" :key="idx">
                  <mark v-if="seg.match">{{ seg.text }}</mark>
                  <template v-else>{{ seg.text }}</template>
                </template>
              </a>
            </h3>

            <p v-if="item.summary" class="search-page__result-summary">{{ item.summary }}</p>

            <div class="search-page__result-actions">
              <a
                :href="item.url"
                target="_blank"
                rel="noopener noreferrer"
                class="search-page__action-btn"
                @click="openSearchItem($event, item, items, idx, 'search_result_action')"
              >
                {{ copy.openOrigin }} ↗
              </a>
              <router-link
                v-if="hasBoardRoute(item.sourceKey)"
                :to="{ path: buildRankPath(nav.locale.value, item.sourceKey), query: { scope: ALL_SCOPE } }"
                class="search-page__action-btn is-secondary"
              >
                {{ copy.openBoard }} ›
              </router-link>
              <router-link
                v-if="locateTargetForItem(item)"
                :to="{ path: locateTargetForItem(item).path, query: locateTargetForItem(item).query }"
                class="search-page__action-btn is-secondary"
              >
                📍 {{ copy.locateInCategory.replace('{category}', locateTargetForItem(item).categoryLabel) }}
              </router-link>
            </div>
          </article>

          <div v-if="searchResult.hasMore" class="search-page__load-more">
            <button type="button" :disabled="loadingMore" @click="loadMore">
              {{ loadingMore ? copy.loadingMore : copy.loadMore }}
            </button>
          </div>
        </div>

        <p v-else-if="!matchedDestinations.length" class="search-page__state">
          {{ searchResult.degraded ? copy.degradedHint : copy.empty }}
        </p>
      </template>
    </section>
  </main>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useThemeVars } from "naive-ui";
import { mainStore } from "@/store";
import { useRankingNavigation } from "@/composables/useRankingNavigation";
import { useItemMockupTrigger } from "@/composables/useItemMockupTrigger";
import { buildRankPath } from "@/utils/locale";
import { getSourceDisplayLabel } from "@/utils/sourceLabels";
import { getSourceLogo, applySourceLogoFallbackOnce } from "@/utils/sourceLogos";
import {
  ALL_SCOPE,
  getRankingDestinationLabel,
  getRankingSearchNodes,
  resolveCategoryLocateTarget,
} from "@/utils/rankingNavigation";
import {
  getSourceSearchAliases,
  matchNavigationEntries,
  highlightSegments,
  searchLocation,
} from "@/utils/navigationSearch";
import { fetchSearchDiscover, searchGlobalItems } from "@/api/search";
import {
  BOARD_TAB_CHANGE_EVENT,
  readPreferredBoardTab,
  savePreferredBoardTab,
  readSearchHistory,
  recordSearchHistory,
  removeSearchHistoryItem,
  clearSearchHistory,
} from "@/utils/searchHistory.mjs";
import { getSearchCopy, formatRelativeTime } from "@/config/search-i18n.mjs";

const store = mainStore();
const route = useRoute();
const router = useRouter();
const nav = useRankingNavigation();
const { openItemMockup } = useItemMockupTrigger();
const theme = useThemeVars();

const queryFirst = (v, fallback = "") => String(Array.isArray(v) ? v[0] ?? fallback : v ?? fallback).trim();

const draftQuery = ref(queryFirst(route.query.q));
const historyItems = ref([]);
const discoverData = ref({
  suggestedQueries: [],
  guessYouWatch: [],
  globalHotBoard: [],
  categoryHotBoards: [],
});
const guessPage = ref(0);
const activeBoardKey = ref(readPreferredBoardTab("global"));

const loading = ref(false);
const loadingMore = ref(false);
const items = ref([]);
const searchResult = ref({
  total: 0,
  hasMore: false,
  degraded: false,
  facets: { counts: { live: 0, history: 0, topics: 0 }, categories: [], sources: [] },
});

const copy = computed(() => getSearchCopy(nav.locale.value));
const activeQuery = computed(() => queryFirst(route.query.q));
const scope = computed(() => queryFirst(route.query.scope, "all") || "all");
const range = computed(() => queryFirst(route.query.range, "7d") || "7d");
const sort = computed(() => queryFirst(route.query.sort, "relevance") || "relevance");
const selectedCategory = computed(() => queryFirst(route.query.category));
const selectedSource = computed(() => queryFirst(route.query.source));

const themeStyle = computed(() => ({
  "--sp-bg": theme.value.cardColor,
  "--sp-fg": theme.value.textColor1,
  "--sp-muted": theme.value.textColor3,
  "--sp-border": theme.value.borderColor,
  "--sp-hover": theme.value.hoverColor,
  "--sp-primary": theme.value.primaryColor,
}));

const entries = computed(() => {
  const result = [];
  const seen = new Set();
  const visit = (node) => {
    if (node.kind === "category" && node.scope !== ALL_SCOPE && !seen.has(node.id)) {
      seen.add(node.id);
      result.push({
        ...node,
        location: node.externalUrl ? undefined : nav.nodeLocation(node),
        detail: copy.value.categoryDetail,
      });
    }
    node.children?.filter((child) => child.kind === "category").forEach(visit);
  };
  nav.tree.value.forEach(visit);
  for (const node of nav.tree.value.find((item) => item.scope === ALL_SCOPE)?.children || []) {
    if (node.kind !== "source" || seen.has(node.sourceName)) continue;
    seen.add(node.sourceName);
    result.push(
      ...getRankingSearchNodes(node, nav.locale.value).map((entry) => {
        const label = getRankingDestinationLabel(entry, nav.locale.value);
        const aliases = entry.aliases || getSourceSearchAliases(entry.sourceName);
        const aliasPreview = aliases.find(
          (alias) =>
            alias &&
            !String(label).toLowerCase().includes(String(alias).toLowerCase()),
        );
        const locateTarget = resolveCategoryLocateTarget({
          sourceName: entry.sourceName,
          variant: entry.variant || "",
          sources: store.newsArr,
          categories: store.categories,
          locale: nav.locale.value,
        });
        return {
          ...entry,
          label,
          aliases,
          locateTarget,
          icon: getSourceLogo(entry.sourceName),
          location: { path: nav.nodeLocation(entry).path, query: { scope: ALL_SCOPE } },
          detail: aliasPreview ? `${aliasPreview} · ${copy.value.sourceDetail}` : copy.value.sourceDetail,
          name: entry.name || entry.sourceName,
        };
      }),
    );
  }
  result.push(
    ...nav.topicNodes.value.map((entry) => ({
      ...entry,
      location: entry.externalUrl ? undefined : nav.nodeLocation(entry),
      detail: copy.value.topicGroup,
    })),
    ...nav.eventNodes.value.map((entry) => ({
      ...entry,
      location: entry.externalUrl ? undefined : nav.nodeLocation(entry),
      detail: copy.value.eventGroup,
    })),
  );
  return result;
});

const knownBoardSet = computed(() => {
  const set = new Set();
  for (const node of nav.tree.value.find((item) => item.scope === ALL_SCOPE)?.children || []) {
    if (node.sourceName) set.add(node.sourceName);
  }
  return set;
});

const hasBoardRoute = (sourceKey) => Boolean(sourceKey && knownBoardSet.value.has(sourceKey));

const formatResultSourceName = (item) => {
  const key = String(item?.sourceKey || "").trim();
  if (!key) return item?.sourceName || "";
  const matched = store.newsArr.find((src) => src.name === key);
  return getSourceDisplayLabel(
    key,
    nav.locale.value,
    matched?.label || item?.sourceName || key,
  );
};

const locateTargetForItem = (item) => {
  const key = String(item?.sourceKey || "").trim();
  if (!key || !hasBoardRoute(key)) return null;
  return resolveCategoryLocateTarget({
    sourceName: key,
    sources: store.newsArr,
    categories: store.categories,
    locale: nav.locale.value,
  });
};

const matchedDestinations = computed(() =>
  activeQuery.value ? matchNavigationEntries(entries.value, activeQuery.value, 24) : [],
);

const visibleDestinations = computed(() =>
  scope.value === "destinations"
    ? matchedDestinations.value
    : matchedDestinations.value.slice(0, 6),
);

const scopeTabs = computed(() => {
  const counts = searchResult.value.facets?.counts || { live: 0, history: 0, topics: 0 };
  const totalItems = counts.live + counts.history + counts.topics;
  return [
    { value: "all", label: copy.value.allTab, count: totalItems + matchedDestinations.value.length },
    { value: "live", label: copy.value.liveTab, count: counts.live },
    { value: "history", label: copy.value.historyTab, count: counts.history },
    { value: "topics", label: copy.value.topicsTab, count: counts.topics },
    { value: "destinations", label: copy.value.destinationsTab, count: matchedDestinations.value.length },
  ];
});

const categoryFacets = computed(() => searchResult.value.facets?.categories || []);
const sourceFacets = computed(() => searchResult.value.facets?.sources || []);

const guessPool = computed(() => {
  const pool = [];
  const seen = new Set();
  const push = (item) => {
    const key = String(item?.query || "").trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    pool.push(item);
  };
  for (const s of discoverData.value.suggestedQueries || []) push(s);
  for (const t of nav.topicNodes.value || []) {
    push({ id: `t:${t.id}`, query: t.label, label: t.label, kind: "topic", tag: copy.value.tagTopic });
  }
  return pool;
});

const GUESS_SIZE = 10;
const guessPagesCount = computed(() => Math.max(1, Math.ceil(guessPool.value.length / GUESS_SIZE)));
const visibleGuessQueries = computed(() => {
  const start = (guessPage.value % guessPagesCount.value) * GUESS_SIZE;
  return guessPool.value.slice(start, start + GUESS_SIZE);
});
const rotateGuess = () => {
  guessPage.value = (guessPage.value + 1) % guessPagesCount.value;
};

const selectBoardTab = (tabKey) => {
  activeBoardKey.value = savePreferredBoardTab(tabKey);
};

const handleBoardTabSync = (event) => {
  const nextTab = String(event?.detail?.tab || "").trim();
  if (nextTab) {
    activeBoardKey.value = nextTab;
  }
};

const openSearchItem = (event, item, list, index, mode = "search_result") => {
  openItemMockup({
    event,
    item,
    items: list,
    activeIndex: index,
    sourceName: item?.sourceKey || item?.sourceName || "",
    sourceLabel: formatResultSourceName(item) || item?.sourceName || item?.sourceKey || "",
    getSourceName: (entry) => entry?.sourceKey || entry?.sourceName || "",
    getSourceLabel: (entry) =>
      formatResultSourceName(entry) || entry?.sourceName || entry?.sourceKey || "",
    getRank: (entry, idx) =>
      entry?.currentRank ?? entry?.bestRank ?? entry?.rank ?? idx + 1,
    eventName: "search_item_click",
    extraMeta: { surface: "search-page", mode, query: activeQuery.value || undefined },
  });
};

const openExternalEntry = (event, dest) => {
  const fakeItem = {
    id: dest?.id,
    title: dest?.label || dest?.detail || "",
    desc: dest?.detail || "",
    url: dest?.externalUrl || "",
    sourceName: dest?.sourceName || dest?.id || "",
    sourceLabel: dest?.label || "",
  };
  openItemMockup({
    event,
    item: fakeItem,
    items: [fakeItem],
    activeIndex: 0,
    sourceName: fakeItem.sourceName,
    sourceLabel: fakeItem.sourceLabel,
    getFallbackUrl: () => fakeItem.url,
    eventName: "search_destination_click",
    extraMeta: { surface: "search-page", mode: "external_entry" },
  });
};

const guessYouWatchList = computed(() => (discoverData.value.guessYouWatch || []).slice(0, 6));
const activeBoardItems = computed(() => {
  if (activeBoardKey.value === "global") return discoverData.value.globalHotBoard || [];
  const found = (discoverData.value.categoryHotBoards || []).find(
    (b) => b.category === activeBoardKey.value,
  );
  return found?.items || [];
});

const formatStatusTag = (item) => {
  if (item.status === "topic") {
    return item.sourceCount > 1
      ? copy.value.topicBadge.replace("{count}", String(item.sourceCount))
      : copy.value.tagTopic;
  }
  if (item.status === "history") {
    return item.bestRank
      ? copy.value.historyBadge.replace("{rank}", String(item.bestRank))
      : copy.value.historyPlain;
  }
  return item.currentRank
    ? copy.value.liveBadge.replace("{rank}", String(item.currentRank))
    : copy.value.livePlain;
};

const formatDateLabel = (iso) => {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return "";
    return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  } catch {
    return "";
  }
};

const logoError = (event) => applySourceLogoFallbackOnce(event);

const updateRouteQuery = (overrides = {}) => {
  const next = {
    q: activeQuery.value,
    scope: scope.value,
    range: range.value,
    sort: sort.value,
    category: selectedCategory.value,
    source: selectedSource.value,
    ...overrides,
  };
  void router.replace(searchLocation(nav.locale.value, next));
};

const applyQuery = (q) => {
  const clean = String(q || "").trim();
  draftQuery.value = clean;
  if (clean) historyItems.value = recordSearchHistory(clean);
  updateRouteQuery({ q: clean, category: "", source: "" });
};

const submitSearch = () => applyQuery(draftQuery.value);

const clearQuery = () => {
  draftQuery.value = "";
  updateRouteQuery({ q: "", scope: "all", category: "", source: "" });
};

const setScope = (val) => updateRouteQuery({ scope: val });
const setRange = (val) => updateRouteQuery({ range: val });
const setSort = (val) => updateRouteQuery({ sort: val });
const setCategory = (val) => updateRouteQuery({ category: val });
const setSource = (val) => updateRouteQuery({ source: val });

const removeHistory = (q) => {
  historyItems.value = removeSearchHistoryItem(q);
};
const clearAllHistory = () => {
  historyItems.value = clearSearchHistory();
};

const runSearch = async (offset = 0) => {
  if (!activeQuery.value || scope.value === "destinations") return;
  if (offset === 0) loading.value = true;
  else loadingMore.value = true;

  const result = await searchGlobalItems({
    q: activeQuery.value,
    scope: scope.value === "destinations" ? "all" : scope.value,
    range: range.value,
    sort: sort.value,
    category: selectedCategory.value,
    source: selectedSource.value,
    limit: 24,
    offset,
  });

  if (offset === 0) {
    items.value = result.items || [];
    loading.value = false;
  } else {
    items.value = [...items.value, ...(result.items || [])];
    loadingMore.value = false;
  }
  searchResult.value = result;
};

const loadMore = () => {
  if (loadingMore.value || !searchResult.value.hasMore) return;
  void runSearch(items.value.length);
};

watch(
  () => [
    route.query.q,
    route.query.scope,
    route.query.range,
    route.query.sort,
    route.query.category,
    route.query.source,
  ],
  () => {
    draftQuery.value = activeQuery.value;
    if (activeQuery.value) {
      historyItems.value = recordSearchHistory(activeQuery.value);
      void runSearch(0);
    } else {
      items.value = [];
      searchResult.value = {
        total: 0,
        hasMore: false,
        degraded: false,
        facets: { counts: { live: 0, history: 0, topics: 0 }, categories: [], sources: [] },
      };
    }
  },
  { immediate: true },
);

onMounted(async () => {
  historyItems.value = readSearchHistory();
  activeBoardKey.value = readPreferredBoardTab("global");
  window.addEventListener(BOARD_TAB_CHANGE_EVENT, handleBoardTabSync);
  const data = await fetchSearchDiscover({ suggestLimit: 24, boardLimit: 15, categoryLimit: 10 });
  if (data && !data.degraded) {
    discoverData.value = data;
    const validCategories = new Set(
      (data.categoryHotBoards || []).map((board) => board.category),
    );
    if (
      activeBoardKey.value !== "global" &&
      validCategories.size &&
      !validCategories.has(activeBoardKey.value)
    ) {
      activeBoardKey.value = "global";
    }
  }
});

onBeforeUnmount(() => {
  window.removeEventListener(BOARD_TAB_CHANGE_EVENT, handleBoardTabSync);
});
</script>

<style scoped>
.search-page {
  max-width: 1120px;
  margin: 0 auto;
  padding: 20px 16px 48px;
  color: var(--sp-fg);
}
.search-page__head h1 {
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 700;
}
.search-page__head p {
  margin: 0 0 16px;
  font-size: 13px;
  color: var(--sp-muted);
}
.search-page__form {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px 6px 14px;
  border: 1px solid var(--sp-border);
  border-radius: 12px;
  background: var(--sp-bg);
}
.search-page__form:focus-within {
  border-color: var(--sp-primary);
}
.search-page__icon {
  width: 18px;
  height: 18px;
  fill: none;
  stroke: var(--sp-muted);
  stroke-width: 1.6;
}
.search-page__form input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 15px;
}
.search-page__clear {
  border: 0;
  background: transparent;
  color: var(--sp-muted);
  font-size: 20px;
  padding: 0 6px;
  cursor: pointer;
}
.search-page__submit {
  border: 0;
  border-radius: 8px;
  padding: 8px 18px;
  background: var(--sp-primary);
  color: #fff;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.search-page__history {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
}
.search-page__history-label {
  font-size: 12px;
  color: var(--sp-muted);
}
.search-page__chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.search-page__chip {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  border: 1px solid var(--sp-border);
  background: var(--sp-bg);
}
.search-page__chip button {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 12px;
  padding: 4px 10px;
  cursor: pointer;
}
.search-page__chip-del {
  padding: 4px 8px 4px 2px !important;
  color: var(--sp-muted) !important;
}
.search-page__clear-all {
  border: 0;
  background: transparent;
  color: var(--sp-muted);
  font-size: 12px;
  cursor: pointer;
}
.search-page__discovery {
  margin-top: 24px;
}
.search-page__discovery-intro h2 {
  margin: 0 0 4px;
  font-size: 18px;
}
.search-page__discovery-intro p {
  margin: 0 0 16px;
  font-size: 13px;
  color: var(--sp-muted);
}
.search-page__discover-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
.search-page__card {
  padding: 16px;
  border: 1px solid var(--sp-border);
  border-radius: 12px;
  background: var(--sp-bg);
}
.search-page__boards-card {
  margin-top: 16px;
}
.search-page__card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}
.search-page__card-head h3 {
  margin: 0;
  font-size: 15px;
}
.search-page__link-btn {
  border: 0;
  background: transparent;
  color: var(--sp-muted);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.search-page__guess-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.search-page__guess-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--sp-border);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 13px;
  text-align: left;
  cursor: pointer;
}
.search-page__guess-item:hover {
  background: var(--sp-hover);
}
.search-page__guess-tag {
  padding: 1px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  background: color-mix(in srgb, #f59e0b 16%, transparent);
  color: #d97706;
}
.search-page__guess-tag.is-topic {
  background: color-mix(in srgb, #8b5cf6 16%, transparent);
  color: #7c3aed;
}
.search-page__watch-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.search-page__watch-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 10px;
  border-radius: 8px;
  background: var(--sp-hover);
  color: inherit;
  text-decoration: none;
}
.search-page__watch-row strong {
  font-size: 13px;
  font-weight: 550;
}
.search-page__watch-row small {
  font-size: 11px;
  color: var(--sp-muted);
}
.search-page__tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.search-page__tabs button {
  border: 1px solid var(--sp-border);
  border-radius: 999px;
  padding: 4px 12px;
  background: transparent;
  color: var(--sp-muted);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}
.search-page__tabs button:not(.is-active):hover {
  color: var(--sp-fg);
  background: var(--sp-hover);
}
.search-page__tabs button.is-active {
  background: color-mix(in srgb, var(--sp-primary) 12%, transparent);
  border-color: color-mix(in srgb, var(--sp-primary) 38%, transparent);
  color: var(--sp-primary);
  font-weight: 650;
}
.search-page__board-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 18px;
  list-style: none;
  margin: 0;
  padding: 0;
}
.search-page__board-grid a {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
  padding: 6px 8px;
  border-radius: 8px;
  color: inherit;
  text-decoration: none;
}
.search-page__board-grid a:hover {
  background: var(--sp-hover);
}
.search-page__rank-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 700;
  background: var(--sp-hover);
  color: var(--sp-muted);
}
.search-page__rank-num.is-top-1 {
  background: #ea444d;
  color: #fff;
}
.search-page__rank-num.is-top-2 {
  background: #ed702d;
  color: #fff;
}
.search-page__rank-num.is-top-3 {
  background: #eead3f;
  color: #fff;
}
.search-page__board-grid strong {
  display: block;
  font-size: 13px;
  font-weight: 530;
}
.search-page__board-grid small {
  display: block;
  font-size: 11px;
  color: var(--sp-muted);
}
.search-page__workspace {
  margin-top: 20px;
}
.search-page__toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--sp-border);
}
.search-page__scope-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.search-page__scope-tabs button {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  border-radius: 8px;
  padding: 7px 12px;
  background: transparent;
  color: var(--sp-muted);
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.search-page__scope-tabs button.is-active {
  background: var(--sp-hover);
  color: var(--sp-primary);
  font-weight: 600;
}
.search-page__count {
  font-size: 11px;
  opacity: 0.85;
}
.search-page__controls {
  display: flex;
  gap: 10px;
}
.search-page__controls label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--sp-muted);
}
.search-page__controls select {
  padding: 5px 8px;
  border: 1px solid var(--sp-border);
  border-radius: 6px;
  background: var(--sp-bg);
  color: var(--sp-fg);
  font: inherit;
  font-size: 12px;
}
.search-page__facets {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}
.search-page__facet-group {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.search-page__facet-group button {
  border: 1px solid var(--sp-border);
  border-radius: 999px;
  padding: 3px 10px;
  background: transparent;
  color: var(--sp-muted);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.search-page__facet-group button.is-active {
  background: color-mix(in srgb, var(--sp-primary) 11%, transparent);
  border-color: color-mix(in srgb, var(--sp-primary) 38%, transparent);
  color: var(--sp-primary);
  font-weight: 650;
}
.search-page__dest-block {
  margin-top: 16px;
}
.search-page__dest-block h3 {
  margin: 0 0 10px;
  font-size: 14px;
}
.search-page__dest-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 10px;
}
.search-page__dest-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.search-page__dest-card {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
  padding: 10px 12px;
  border: 1px solid var(--sp-border);
  border-radius: 10px;
  background: var(--sp-bg);
  color: inherit;
  text-decoration: none;
}
.search-page__dest-card:hover {
  border-color: var(--sp-primary);
}
.search-page__dest-card img {
  width: 24px;
  height: 24px;
  object-fit: contain;
}
.search-page__dest-card strong,
.search-page__dest-card small {
  display: block;
}
.search-page__dest-card strong {
  font-size: 13px;
}
.search-page__dest-card small {
  font-size: 11px;
  color: var(--sp-muted);
}
.search-page__dest-locate {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 9px;
  border-radius: 6px;
  border: 1px solid var(--sp-border);
  font-size: 11px;
  color: var(--sp-muted);
  text-decoration: none;
}
.search-page__dest-locate:hover {
  border-color: var(--sp-primary);
  color: var(--sp-primary);
}
.search-page__summary {
  margin: 16px 0 10px;
  font-size: 12px;
  color: var(--sp-muted);
}
.search-page__results-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.search-page__result-card {
  padding: 14px 16px;
  border: 1px solid var(--sp-border);
  border-radius: 10px;
  background: var(--sp-bg);
}
.search-page__result-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 11px;
}
.search-page__status-badge {
  padding: 2px 7px;
  border-radius: 4px;
  font-weight: 600;
}
.search-page__status-badge.is-live {
  background: color-mix(in srgb, #10b981 16%, transparent);
  color: #059669;
}
.search-page__status-badge.is-history {
  background: color-mix(in srgb, #f59e0b 16%, transparent);
  color: #b45309;
}
.search-page__status-badge.is-topic {
  background: color-mix(in srgb, #8b5cf6 16%, transparent);
  color: #6d28d9;
}
.search-page__source-pill,
.search-page__cat-pill {
  padding: 2px 7px;
  border-radius: 4px;
  background: var(--sp-hover);
  color: var(--sp-fg);
}
.search-page__time {
  color: var(--sp-muted);
}
.search-page__result-title {
  margin: 0 0 6px;
  font-size: 16px;
  line-height: 1.45;
}
.search-page__result-title a {
  color: inherit;
  text-decoration: none;
}
.search-page__result-title a:hover {
  color: var(--sp-primary);
}
.search-page__result-title mark {
  background: color-mix(in srgb, var(--sp-primary) 22%, transparent);
  color: inherit;
  border-radius: 2px;
  padding: 0 2px;
}
.search-page__result-summary {
  margin: 0 0 10px;
  font-size: 13px;
  color: var(--sp-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.search-page__result-actions {
  display: flex;
  gap: 8px;
}
.search-page__action-btn {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid var(--sp-border);
  font-size: 12px;
  color: inherit;
  text-decoration: none;
}
.search-page__action-btn:hover {
  border-color: var(--sp-primary);
  color: var(--sp-primary);
}
.search-page__load-more {
  display: flex;
  justify-content: center;
  padding: 12px 0;
}
.search-page__load-more button {
  padding: 8px 24px;
  border-radius: 8px;
  border: 1px solid var(--sp-border);
  background: var(--sp-bg);
  color: inherit;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.search-page__state {
  padding: 36px 0;
  text-align: center;
  color: var(--sp-muted);
  font-size: 13px;
}
@media (max-width: 768px) {
  .search-page__discover-grid,
  .search-page__board-grid,
  .search-page__guess-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
