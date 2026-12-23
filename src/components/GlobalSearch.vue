<template>
  <div
    ref="root"
    class="global-search"
    :style="themeStyle"
    @focusout="leaveFocus"
    @keydown.esc="escapeHandler"
  >
    <form role="search" @submit.prevent="submit">
      <svg class="global-search__icon" viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="8.5" cy="8.5" r="5.5" />
        <path d="m12.5 12.5 4 4" />
      </svg>
      <input
        ref="input"
        v-model="draft"
        type="search"
        :placeholder="placeholder"
        :aria-label="copy.search"
        :aria-expanded="show"
        aria-controls="global-search-panel"
        autocomplete="off"
        @focus="open"
        @click="open"
        @input="queueUpdate"
        @compositionstart="composing=true"
        @compositionend="compositionEnd"
        @keydown.down.prevent="focusResults"
      />
      <button
        v-if="draft"
        type="button"
        class="global-search__clear"
        :aria-label="copy.clear"
        @click="clear"
      >
        <span aria-hidden="true">×</span>
      </button>
      <kbd v-else aria-hidden="true">{{ shortcut }}</kbd>
    </form>

    <section
      v-if="show"
      id="global-search-panel"
      class="global-search__panel"
      :class="{ 'is-default': !draft.trim() }"
      :aria-label="copy.results"
      @pointerdown.capture="markPanelInteraction"
      @touchstart.capture="markPanelInteraction"
    >
      <div class="global-search__topbar">
        <div class="global-search__scopes" role="group" :aria-label="copy.scope">
          <button
            v-if="supportsCurrent"
            type="button"
            :aria-pressed="scope==='current'"
            @click="setScope('current')"
          >
            {{ copy.current }}
          </button>
          <button
            type="button"
            :aria-pressed="scope==='site'"
            @click="setScope('site')"
          >
            {{ copy.site }}
          </button>
        </div>
        <router-link
          class="global-search__hub-link"
          :to="fullSearchLocation"
          @click="handleOpenHub"
        >
          {{ copy.moreResults }} <span aria-hidden="true">↗</span>
        </router-link>
      </div>

      <template v-if="draft.trim()">
        <div class="global-search__actions">
          <button
            v-if="scope==='current' && supportsCurrent"
            type="button"
            class="global-search__apply"
            @click="submit"
          >
            <span>{{ copy.apply.replace('{q}', draft.trim()) }}</span>
            <span aria-hidden="true">↵</span>
          </button>
          <button
            type="button"
            class="global-search__apply is-primary"
            @click="goToFullSearch(draft.trim())"
          >
            <span>{{ copy.searchAllAction.replace('{q}', draft.trim()) }}</span>
            <span aria-hidden="true">{{ scope==='current' ? '↗' : '↵' }}</span>
          </button>
        </div>

        <template v-if="destinationGroups.length">
          <template v-for="group in destinationGroups" :key="group.kind">
            <div class="global-search__group-title">
              <strong>{{ group.label }}</strong>
              <span>{{ group.items.length }}</span>
            </div>
            <ul class="global-search__results">
              <li v-for="item in group.items" :key="item.id" class="global-search__result-row">
                <a
                  v-if="item.externalUrl"
                  :href="item.externalUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="global-search__result-main"
                  @click="handleOverlayExternalClick(item, $event)"
                >
                  <img v-if="item.icon" :src="item.icon" alt="" @error="logoError" />
                  <span>
                    <strong>{{ item.label }}</strong>
                    <small>{{ item.detail }}</small>
                  </span>
                  <span aria-hidden="true">↗</span>
                </a>
                <router-link v-else :to="item.location" :title="item.label" class="global-search__result-main" @click="close()">
                  <img v-if="item.icon" :src="item.icon" alt="" @error="logoError" />
                  <span v-else class="global-search__kind-icon" aria-hidden="true">
                    {{ item.kind==='category' ? '#' : item.kind==='event' ? '◷' : '◇' }}
                  </span>
                  <span>
                    <strong>{{ item.label }}</strong>
                    <small>{{ item.detail }}</small>
                  </span>
                  <span aria-hidden="true">›</span>
                </router-link>
                <button
                  v-if="item.locateTarget"
                  type="button"
                  class="global-search__locate-btn"
                  :title="copy.locateInCategory.replace('{category}', item.locateTarget.categoryLabel)"
                  @click.stop.prevent="locateInCategory(item.locateTarget)"
                >
                  {{ copy.locateInCategory.replace('{category}', item.locateTarget.categoryLabel) }}
                </button>
              </li>
            </ul>
          </template>
        </template>

        <div class="global-search__item-section">
          <div class="global-search__group-title">
            <strong>{{ copy.itemGroup }}</strong>
            <span>{{ previewLoading ? '…' : previewResult.total }}</span>
          </div>
          <p v-if="previewLoading && !previewResult.items.length" class="global-search__loading">
            {{ copy.loadingPreview }}
          </p>
          <ul v-else-if="previewResult.items.length" class="global-search__news-list">
            <li v-for="(item, index) in previewResult.items" :key="item.id" class="global-search__news-row">
              <a
                :href="item.url"
                target="_blank"
                rel="noopener noreferrer"
                class="global-search__news-link"
                @click="
                  handleOverlayItemClick({
                    event: $event,
                    item,
                    items: previewResult.items,
                    index,
                    mode: 'preview_item',
                    recordQuery: draft.trim(),
                  })
                "
              >
                <span
                  class="global-search__status-pill"
                  :class="`is-${item.status}`"
                >
                  {{ formatStatusTag(item) }}
                </span>
                <span class="global-search__news-body">
                  <strong>
                    <template v-for="(seg, idx) in highlightSegments(item.title, draft)" :key="idx">
                      <mark v-if="seg.match">{{ seg.text }}</mark>
                      <template v-else>{{ seg.text }}</template>
                    </template>
                  </strong>
                  <small>
                    {{ formatResultSourceName(item) }}
                    <template v-if="item.lastSeenAt"> · {{ formatRelativeTime(item.lastSeenAt, copy) }}</template>
                  </small>
                </span>
                <span aria-hidden="true">↗</span>
              </a>
              <button
                v-if="locateTargetForItem(item)"
                type="button"
                class="global-search__locate-btn"
                :title="copy.locateInCategory.replace('{category}', locateTargetForItem(item).categoryLabel)"
                @click.stop.prevent="locateInCategory(locateTargetForItem(item), draft.trim())"
              >
                {{ copy.locateBoard }}
              </button>
            </li>
          </ul>
          <p v-else-if="!destinationGroups.length && !previewLoading" class="global-search__empty">
            {{ previewResult.degraded ? copy.degradedHint : copy.empty }}
          </p>
        </div>
      </template>

      <div v-else class="global-search__discovery">
        <div v-if="historyItems.length" class="global-search__section">
          <div class="global-search__section-head">
            <strong>{{ copy.recentSearches }}</strong>
            <button type="button" class="global-search__text-btn" @click="clearAllHistory">
              {{ copy.clearHistory }}
            </button>
          </div>
          <div class="global-search__chip-row">
            <div v-for="entry in historyItems" :key="entry.query" class="global-search__history-chip">
              <button type="button" @click="goToFullSearch(entry.query)">
                {{ entry.query }}
              </button>
              <button
                type="button"
                class="global-search__chip-del"
                :aria-label="copy.clear"
                @click.stop="removeHistory(entry.query)"
              >
                ×
              </button>
            </div>
          </div>
        </div>

        <div class="global-search__discovery-grid">
          <div class="global-search__discovery-left">
            <div class="global-search__section">
              <div class="global-search__section-head">
                <strong>{{ copy.guessSearch }}</strong>
                <button
                  v-if="guessPagesCount > 1"
                  type="button"
                  class="global-search__text-btn"
                  @click="rotateGuess"
                >
                  <span aria-hidden="true">↻</span> {{ copy.rotateGuess }}
                </button>
              </div>
              <div class="global-search__guess-grid">
                <button
                  v-for="item in visibleGuessQueries"
                  :key="item.id"
                  type="button"
                  class="global-search__guess-item"
                  @click="goToFullSearch(item.query)"
                >
                  <span class="global-search__guess-label">{{ item.label }}</span>
                  <span v-if="item.tag" class="global-search__guess-tag" :class="`is-${item.kind}`">
                    {{ item.tag }}
                  </span>
                </button>
              </div>
            </div>

            <div v-if="guessYouWatchList.length" class="global-search__section">
              <div class="global-search__section-head">
                <strong>{{ copy.guessWatch }}</strong>
              </div>
              <div class="global-search__watch-grid">
                <a
                  v-for="(item, index) in guessYouWatchList"
                  :key="item.id"
                  :href="item.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="global-search__watch-card"
                  @click="
                    handleOverlayItemClick({
                      event: $event,
                      item,
                      items: guessYouWatchList,
                      index,
                      mode: 'guess_watch',
                    })
                  "
                >
                  <strong class="global-search__watch-title">{{ item.title }}</strong>
                  <small class="global-search__watch-meta">
                    <span>{{ item.sourceName }} #{{ item.bestRank }}</span>
                    <span v-if="item.sourceCount > 1" class="global-search__resonance-mini">
                      {{ copy.crossSourceTag.replace('{count}', String(item.sourceCount)) }}
                    </span>
                  </small>
                </a>
              </div>
            </div>
          </div>

          <div class="global-search__discovery-right">
            <div class="global-search__section">
              <div class="global-search__section-head">
                <strong>{{ copy.hotBoardsTitle }}</strong>
                <router-link :to="fullSearchLocation" class="global-search__text-link" @click="close()">
                  {{ copy.searchAllShort }} →
                </router-link>
              </div>
              <div class="global-search__board-tabs" role="tablist">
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
                  v-for="board in categoryBoards"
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
              <ol v-if="activeBoardItems.length" class="global-search__board-list">
                <li v-for="(item, index) in activeBoardItems" :key="item.id">
                  <a
                    :href="item.url"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click="
                      handleOverlayItemClick({
                        event: $event,
                        item,
                        items: activeBoardItems,
                        index,
                        mode: 'hot_board',
                      })
                    "
                  >
                    <span class="global-search__rank-num" :class="`is-top-${index + 1}`">
                      {{ index + 1 }}
                    </span>
                    <span class="global-search__board-text">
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
              <ul v-else class="global-search__results">
                <li v-for="item in quickBrowseEntries" :key="item.id">
                  <router-link :to="item.location" @click="close()">
                    <img v-if="item.icon" :src="item.icon" alt="" @error="logoError" />
                    <span v-else class="global-search__kind-icon" aria-hidden="true">◇</span>
                    <span><strong>{{ item.label }}</strong></span>
                  </router-link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <RankingFavorites class="global-search__favorites" @navigate="close()" />
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useThemeVars } from "naive-ui";
import { mainStore } from "@/store";
import RankingFavorites from "@/components/RankingFavorites.vue";
import { useRankingNavigation } from "@/composables/useRankingNavigation";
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
  contextSearchLocation,
  highlightSegments,
  searchLocation,
} from "@/utils/navigationSearch";
import { HOVER_MENU_OPEN_EVENT, announceHoverMenuOpen } from "@/utils/hoverMenu";
import { fetchSearchDiscover, fetchSearchPreview } from "@/api/search";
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
import { useSourceMockupPreview } from "@/composables/useSourceMockupPreview";
import { useItemMockupTrigger } from "@/composables/useItemMockupTrigger";

const store = mainStore();
const nav = useRankingNavigation();
const route = useRoute();
const router = useRouter();
const theme = useThemeVars();
const sourceMockupPreview = useSourceMockupPreview();
const { openItemMockup } = useItemMockupTrigger();

const root = ref(null);
const input = ref(null);
const show = ref(false);
const composing = ref(false);
const shortcut = ref("⌘K");

const queryText = (value) => String(Array.isArray(value) ? value[0] || "" : value || "");
const pageKind = computed(() => {
  const n = String(route.name || "");
  if (["home", "home-locale", "category", "category-locale"].includes(n)) return "catalog";
  if (n.startsWith("list")) return "reader";
  if (n.includes("-topic")) return "topic";
  if (n === "event" || n === "event-locale") return "event";
  return "";
});
const supportsCurrent = computed(() => Boolean(pageKind.value));
const defaultScopeForPage = () => (pageKind.value && pageKind.value !== "catalog" ? "current" : "site");

const scope = ref(defaultScopeForPage());
const draft = ref(queryText(route.query.q));

const historyItems = ref([]);
const discoverData = ref({
  suggestedQueries: [],
  guessYouWatch: [],
  globalHotBoard: [],
  categoryHotBoards: [],
});
const guessPage = ref(0);
const activeBoardKey = ref(readPreferredBoardTab("global"));
const previewResult = ref({ total: 0, items: [], degraded: false });
const previewLoading = ref(false);

let filterTimer;
let previewTimer;
let previewSeq = 0;
let pendingQuery;

const copy = computed(() => getSearchCopy(nav.locale.value));
const currentHint = computed(() => copy.value[pageKind.value] || copy.value.siteHint);
const placeholder = computed(() =>
  scope.value === "current" ? currentHint.value : copy.value.sitePlaceholder,
);

const themeStyle = computed(() => ({
  "--search-bg": theme.value.cardColor,
  "--search-fg": theme.value.textColor1,
  "--search-muted": theme.value.textColor3,
  "--search-border": theme.value.borderColor,
  "--search-hover": theme.value.hoverColor,
  "--search-primary": theme.value.primaryColor,
}));

const fullSearchLocation = computed(() =>
  searchLocation(nav.locale.value, draft.value.trim() ? { q: draft.value.trim() } : {}),
);

const toEntry = (node) => {
  const location = node.externalUrl ? undefined : nav.nodeLocation(node);
  const resolvedLabel =
    node.kind === "source"
      ? getRankingDestinationLabel(node, nav.locale.value)
      : node.label;
  const aliases =
    node.aliases ||
    (node.sourceName ? getSourceSearchAliases(node.sourceName) : []);
  const aliasPreview = aliases.find(
    (alias) =>
      alias &&
      !String(resolvedLabel).toLowerCase().includes(String(alias).toLowerCase()),
  );
  const locateTarget =
    node.kind === "source" && node.sourceName
      ? resolveCategoryLocateTarget({
          sourceName: node.sourceName,
          variant: node.variant || "",
          sources: store.newsArr,
          categories: store.categories,
          locale: nav.locale.value,
        })
      : null;
  const baseDetail =
    node.kind === "source"
      ? copy.value.sourceDetail
      : node.kind === "category"
        ? copy.value.categoryDetail
        : node.kind === "topic"
          ? copy.value.topicGroup
          : copy.value.eventGroup;
  return {
    ...node,
    label: resolvedLabel,
    aliases,
    locateTarget,
    icon: node.kind === "source" ? getSourceLogo(node.sourceName) : undefined,
    location: location
      ? {
          path: location.path,
          query: node.kind === "source" ? { scope: ALL_SCOPE } : undefined,
        }
      : undefined,
    detail: aliasPreview ? `${aliasPreview} · ${baseDetail}` : baseDetail,
    name: node.name || node.sourceName || node.scope || node.id,
  };
};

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
  if (!key) return null;
  const exists = store.newsArr.some((src) => src.name === key && src.show !== false);
  if (!exists) return null;
  return resolveCategoryLocateTarget({
    sourceName: key,
    sources: store.newsArr,
    categories: store.categories,
    locale: nav.locale.value,
  });
};

const locateInCategory = (target, recordQuery = "") => {
  if (!target?.path) return;
  if (recordQuery) historyItems.value = recordSearchHistory(recordQuery);
  wasOpenForMockup.value = false;
  close();
  void router.push({ path: target.path, query: target.query });
};

const entries = computed(() => {
  const result = [];
  const seen = new Set();
  const visit = (node) => {
    if (node.kind === "category" && node.scope !== ALL_SCOPE && !seen.has(node.id)) {
      seen.add(node.id);
      result.push(toEntry(node));
    }
    node.children?.filter((child) => child.kind === "category").forEach(visit);
  };
  nav.tree.value.forEach(visit);
  for (const node of nav.tree.value.find((item) => item.scope === ALL_SCOPE)?.children || []) {
    if (node.kind !== "source" || seen.has(node.sourceName)) continue;
    seen.add(node.sourceName);
    result.push(...getRankingSearchNodes(node, nav.locale.value).map(toEntry));
  }
  result.push(...nav.topicNodes.value.map(toEntry), ...nav.eventNodes.value.map(toEntry));
  return result;
});

const destinationGroups = computed(() => {
  const q = draft.value.trim();
  if (!q) return [];
  return [
    { kind: "source", label: copy.value.source, limit: 6 },
    { kind: "category", label: copy.value.category, limit: 4 },
    { kind: "topic", label: copy.value.topicGroup, limit: 4 },
    { kind: "event", label: copy.value.eventGroup, limit: 3 },
  ]
    .map((group) => ({
      ...group,
      items: matchNavigationEntries(
        entries.value.filter((item) => item.kind === group.kind),
        q,
        group.limit,
      ),
    }))
    .filter((group) => group.items.length);
});

const quickBrowseEntries = computed(() =>
  [
    ...nav.tree.value.filter((node) => node.kind === "category" && node.scope !== ALL_SCOPE).slice(0, 4),
    ...nav.topicNodes.value.slice(0, 4),
    ...nav.eventNodes.value.slice(0, 2),
  ].map(toEntry),
);

const guessPool = computed(() => {
  const pool = [];
  const seen = new Set();
  const pushItem = (item) => {
    const key = String(item?.query || "").trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    pool.push(item);
  };

  for (const s of discoverData.value.suggestedQueries || []) {
    pushItem(s);
  }
  for (const t of nav.topicNodes.value || []) {
    pushItem({
      id: `nav-topic:${t.id}`,
      query: t.label,
      label: t.label,
      kind: "topic",
      tag: copy.value.tagTopic,
    });
  }
  for (const e of entries.value.filter((item) => item.kind === "source").slice(0, 8)) {
    pushItem({
      id: `nav-src:${e.id}`,
      query: e.label,
      label: e.label,
      kind: "source",
      tag: copy.value.tagBoard,
    });
  }
  return pool;
});

const GUESS_PAGE_SIZE = 8;
const guessPagesCount = computed(() =>
  Math.max(1, Math.ceil(guessPool.value.length / GUESS_PAGE_SIZE)),
);
const visibleGuessQueries = computed(() => {
  const total = guessPool.value.length;
  if (!total) return [];
  const pageIdx = guessPage.value % guessPagesCount.value;
  const start = pageIdx * GUESS_PAGE_SIZE;
  const slice = guessPool.value.slice(start, start + GUESS_PAGE_SIZE);
  if (slice.length < GUESS_PAGE_SIZE && total > GUESS_PAGE_SIZE) {
    return [...slice, ...guessPool.value.slice(0, GUESS_PAGE_SIZE - slice.length)];
  }
  return slice;
});

const rotateGuess = () => {
  if (guessPagesCount.value <= 1) return;
  guessPage.value = (guessPage.value + 1) % guessPagesCount.value;
};

const guessYouWatchList = computed(() => (discoverData.value.guessYouWatch || []).slice(0, 4));
const categoryBoards = computed(() => discoverData.value.categoryHotBoards || []);
const activeBoardItems = computed(() => {
  if (activeBoardKey.value === "global") {
    return (discoverData.value.globalHotBoard || []).slice(0, 8);
  }
  const found = categoryBoards.value.find((b) => b.category === activeBoardKey.value);
  return (found?.items || discoverData.value.globalHotBoard || []).slice(0, 8);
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

const logoError = (event) => {
  applySourceLogoFallbackOnce(event);
};

const loadDiscoverIfNeeded = async () => {
  const data = await fetchSearchDiscover({ suggestLimit: 24, boardLimit: 12, categoryLimit: 8 });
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

const runPreviewQuery = async (queryTextVal) => {
  const trimmed = String(queryTextVal || "").trim();
  const token = ++previewSeq;
  if (!trimmed) {
    previewLoading.value = false;
    previewResult.value = { total: 0, items: [], degraded: false };
    return;
  }
  previewLoading.value = true;
  const res = await fetchSearchPreview(trimmed, 8);
  if (token !== previewSeq) return;
  previewLoading.value = false;
  previewResult.value = res;
};

const cancelUpdate = () => {
  clearTimeout(filterTimer);
  filterTimer = undefined;
  clearTimeout(previewTimer);
  previewTimer = undefined;
};

const applyCurrent = () => {
  cancelUpdate();
  if (scope.value !== "current" || composing.value) return;
  pendingQuery = draft.value.trim();
  router.replace(contextSearchLocation(route, draft.value));
};

const queueUpdate = () => {
  open();
  cancelUpdate();
  if (composing.value) return;
  const path = route.path;
  if (scope.value === "current") {
    filterTimer = setTimeout(() => {
      if (route.path === path) applyCurrent();
    }, 180);
  }
  const currentDraft = draft.value;
  previewTimer = setTimeout(() => {
    void runPreviewQuery(currentDraft);
  }, 220);
};

const compositionEnd = () => {
  composing.value = false;
  queueUpdate();
};

const open = () => {
  show.value = true;
  announceHoverMenuOpen("global-search");
  historyItems.value = readSearchHistory();
  void loadDiscoverIfNeeded();
  if (draft.value.trim() && !previewResult.value.items.length && !previewLoading.value) {
    void runPreviewQuery(draft.value);
  }
};

const close = (focus = false) => {
  if (focus) input.value?.focus();
  show.value = false;
};

const escapeHandler = (event) => {
  if (event.isComposing || composing.value) return;
  if (sourceMockupPreview?.show?.value || wasOpenForMockup.value) return;
  event.preventDefault();
  event.stopPropagation();
  close(true);
};

const setScope = (value) => {
  cancelUpdate();
  scope.value = value;
  draft.value = value === "current" ? queryText(route.query.q) : draft.value;
};

const clear = () => {
  draft.value = "";
  previewSeq++;
  previewLoading.value = false;
  previewResult.value = { total: 0, items: [], degraded: false };
  if (scope.value === "current") applyCurrent();
  input.value?.focus();
};

const removeHistory = (q) => {
  historyItems.value = removeSearchHistoryItem(q);
};

const clearAllHistory = () => {
  historyItems.value = clearSearchHistory();
};

const recordHistoryAndClose = (q) => {
  if (q) historyItems.value = recordSearchHistory(q);
  close();
};

const goToFullSearch = (q) => {
  const clean = String(q || "").trim();
  if (clean) {
    historyItems.value = recordSearchHistory(clean);
  }
  close();
  void router.push(searchLocation(nav.locale.value, clean ? { q: clean } : {}));
};

const handleOpenHub = () => {
  const clean = draft.value.trim();
  if (clean) historyItems.value = recordSearchHistory(clean);
  close();
};

const focusResults = async () => {
  if (!show.value) open();
  await nextTick();
  root.value
    ?.querySelector(
      ".global-search__apply,.global-search__results a,.global-search__news-link,.global-search__guess-item",
    )
    ?.focus();
};

const submit = () => {
  if (composing.value) return;
  const trimmed = draft.value.trim();
  if (scope.value === "current" && supportsCurrent.value) {
    applyCurrent();
    if (trimmed) historyItems.value = recordSearchHistory(trimmed);
    close();
    return;
  }
  goToFullSearch(trimmed);
};

const wasOpenForMockup = ref(false);
let lastMockupTriggerEl = null;

const handleOverlayItemClick = ({
  event,
  item,
  items = [item],
  index = 0,
  mode = "search_overlay",
  recordQuery = "",
}) => {
  if (recordQuery) {
    historyItems.value = recordSearchHistory(recordQuery);
  }
  lastMockupTriggerEl =
    event?.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  const opened = openItemMockup({
    event,
    item,
    items,
    activeIndex: index,
    sourceName: item?.sourceKey || item?.sourceName || "",
    sourceLabel: formatResultSourceName(item) || item?.sourceName || item?.sourceKey || "",
    getSourceName: (entry) => entry?.sourceKey || entry?.sourceName || "",
    getSourceLabel: (entry) =>
      formatResultSourceName(entry) || entry?.sourceName || entry?.sourceKey || "",
    getRank: (entry, idx) =>
      entry?.currentRank ?? entry?.bestRank ?? entry?.rank ?? idx + 1,
    eventName: "search_item_click",
    extraMeta: {
      surface: "global-search",
      mode,
      query: recordQuery || undefined,
    },
    onOpened: () => {
      // Keep the search overlay alive behind the preview modal so closing the modal returns right back to search.
      wasOpenForMockup.value = true;
    },
  });
  if (!opened) {
    lastMockupTriggerEl = null;
    close();
  }
};

const handleOverlayExternalClick = (entry, event) => {
  lastMockupTriggerEl =
    event?.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  const fakeItem = {
    id: entry?.id,
    title: entry?.label || entry?.detail || "",
    desc: entry?.detail || "",
    url: entry?.externalUrl || "",
    sourceName: entry?.sourceName || entry?.id || "",
    sourceLabel: entry?.label || "",
  };
  const opened = openItemMockup({
    event,
    item: fakeItem,
    items: [fakeItem],
    activeIndex: 0,
    sourceName: fakeItem.sourceName,
    sourceLabel: fakeItem.sourceLabel,
    getFallbackUrl: () => fakeItem.url,
    eventName: "search_destination_click",
    extraMeta: { surface: "global-search", mode: "external_entry" },
    onOpened: () => {
      wasOpenForMockup.value = true;
    },
  });
  if (!opened) {
    lastMockupTriggerEl = null;
    close();
  }
};

let panelInteracting = false;
let panelInteractionTimer;
let blurCloseTimer;

const isMockupActiveOrTarget = (target) =>
  Boolean(
    sourceMockupPreview?.show?.value ||
      wasOpenForMockup.value ||
      target?.closest?.(".source-mockup-stage, .n-modal-container, .n-modal-mask"),
  );

const clearFocusTimers = () => {
  clearTimeout(panelInteractionTimer);
  panelInteractionTimer = undefined;
  clearTimeout(blurCloseTimer);
  blurCloseTimer = undefined;
};

const markPanelInteraction = () => {
  panelInteracting = true;
  clearTimeout(panelInteractionTimer);
  clearTimeout(blurCloseTimer);
  blurCloseTimer = undefined;
  panelInteractionTimer = setTimeout(() => {
    panelInteracting = false;
  }, 450);
};

const leaveFocus = (event) => {
  // iPadOS/iOS WebKit fires focusout with relatedTarget === null before click on links inside panels.
  if (root.value?.contains(event.relatedTarget)) return;
  if (panelInteracting) return;
  if (isMockupActiveOrTarget(event.relatedTarget)) return;
  if (event.relatedTarget) {
    close();
    return;
  }
  clearTimeout(blurCloseTimer);
  blurCloseTimer = setTimeout(() => {
    if (panelInteracting || isMockupActiveOrTarget(document.activeElement)) return;
    const activeEl = typeof document !== "undefined" ? document.activeElement : null;
    if (!root.value?.contains(activeEl)) close();
  }, 180);
};

const outside = (event) => {
  if (isMockupActiveOrTarget(event.target)) return;
  if (!root.value?.contains(event.target)) close();
};

const foreignMenu = (event) => {
  if (sourceMockupPreview?.show?.value || wasOpenForMockup.value) return;
  if (event.detail?.id !== "global-search") close();
};

watch(
  () => sourceMockupPreview?.show?.value,
  (nextShow, prevShow) => {
    if (prevShow && !nextShow && wasOpenForMockup.value) {
      wasOpenForMockup.value = false;
      clearFocusTimers();
      show.value = true;
      nextTick(() => {
        const target = lastMockupTriggerEl?.isConnected ? lastMockupTriggerEl : input.value;
        target?.focus?.({ preventScroll: true });
        lastMockupTriggerEl = null;
      });
    }
  },
);

const shortcutHandler = (event) => {
  if (event.isComposing) return;
  const editable = event.target?.closest?.('input,textarea,select,[contenteditable="true"]');
  if (
    ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") ||
    (!editable && event.key === "/" && !event.metaKey && !event.ctrlKey)
  ) {
    event.preventDefault();
    input.value?.focus();
    input.value?.select();
    open();
  }
};

watch(
  () => route.query.q,
  (value) => {
    const next = queryText(value);
    if (next === pendingQuery) {
      pendingQuery = undefined;
      return;
    }
    if (!composing.value && (scope.value === "current" || String(route.name || "").startsWith("search"))) {
      draft.value = next;
    }
  },
);

watch(
  () => [route.path, pageKind.value],
  () => {
    cancelUpdate();close();
    scope.value = defaultScopeForPage();
    draft.value = queryText(route.query.q);
  },
  { immediate: true },
);

onMounted(() => {
  shortcut.value = /Mac|iPhone|iPad/i.test(navigator.platform || "") ? "⌘K" : "Ctrl K";
  historyItems.value = readSearchHistory();
  activeBoardKey.value = readPreferredBoardTab("global");
  document.addEventListener("pointerdown", outside);
  window.addEventListener("keydown", shortcutHandler);
  window.addEventListener(HOVER_MENU_OPEN_EVENT, foreignMenu);
  window.addEventListener(BOARD_TAB_CHANGE_EVENT, handleBoardTabSync);
});

onBeforeUnmount(() => {
  cancelUpdate();
  clearFocusTimers();
  document.removeEventListener("pointerdown", outside);
  window.removeEventListener("keydown", shortcutHandler);
  window.removeEventListener(HOVER_MENU_OPEN_EVENT, foreignMenu);
  window.removeEventListener(BOARD_TAB_CHANGE_EVENT, handleBoardTabSync);
});
</script>

<style scoped>
.global-search {
  position: relative;
  min-width: 100px;
  width: clamp(148px, 14.5vw, 220px);
  color: var(--search-fg);
}
.global-search form {
  display: flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 9px;
  border: 1px solid var(--search-border);
  border-radius: 8px;
  background: var(--search-hover);
  box-sizing: border-box;
}
.global-search form:focus-within {
  border-color: var(--search-primary);
  outline: 2px solid color-mix(in srgb, var(--search-primary) 18%, transparent);
}
.global-search__icon {
  flex: 0 0 15px;
  width: 15px;
  height: 15px;
  fill: none;
  stroke: var(--search-muted);
  stroke-width: 1.5;
  stroke-linecap: round;
}
.global-search input {
  flex: 1;
  min-width: 0;
  width: 100%;
  padding: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 12px;
}
.global-search input::-webkit-search-cancel-button {
  display: none;
}
.global-search input::placeholder {
  color: var(--search-muted);
}
.global-search kbd {
  font: inherit;
  font-size: 10px;
  white-space: nowrap;
  color: var(--search-muted);
}
.global-search__clear {
  border: 0;
  background: transparent;
  color: var(--search-muted);
  padding: 0 3px;
  font-size: 19px;
  cursor: pointer;
}
.global-search__panel {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  z-index: 1300;
  width: min(760px, calc(100vw - 32px));
  max-height: calc(100dvh - var(--site-header-height, 64px) - 24px);
  overflow: auto;
  -webkit-overflow-scrolling: touch;
  touch-action: manipulation;
  box-sizing: border-box;
  padding: 16px;
  border: 1px solid var(--search-border);
  border-radius: 12px;
  background: var(--search-bg);
  box-shadow: 0 18px 48px rgba(0, 0, 0, 0.18);
}
.global-search__topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;
}
.global-search__scopes {
  display: flex;
  gap: 4px;
}
.global-search__scopes button {
  min-height: 30px;
  padding: 0 11px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--search-muted);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.global-search__scopes button[aria-pressed="true"] {
  background: var(--search-hover);
  color: var(--search-primary);
  font-weight: 600;
}
.global-search__hub-link {
  font-size: 12px;
  color: var(--search-primary);
  text-decoration: none;
  font-weight: 500;
}
.global-search__actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 10px;
}
.global-search__apply {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 38px;
  padding: 8px 12px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: var(--search-hover);
  color: inherit;
  text-align: left;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.global-search__apply.is-primary {
  border-color: color-mix(in srgb, var(--search-primary) 28%, transparent);
  background: color-mix(in srgb, var(--search-primary) 10%, transparent);
}
.global-search__apply span:last-child {
  color: var(--search-muted);
}
.global-search__section {
  margin-bottom: 14px;
}
.global-search__section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 12px;
}
.global-search__section-head strong {
  font-weight: 600;
  color: var(--search-fg);
}
.global-search__text-btn,
.global-search__text-link {
  border: 0;
  background: transparent;
  color: var(--search-muted);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
  text-decoration: none;
}
.global-search__text-btn:hover,
.global-search__text-link:hover {
  color: var(--search-primary);
}
.global-search__chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.global-search__history-chip {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  background: var(--search-hover);
  border: 1px solid var(--search-border);
  overflow: hidden;
}
.global-search__history-chip button {
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 12px;
  padding: 4px 10px;
  cursor: pointer;
}
.global-search__history-chip .global-search__chip-del {
  padding: 4px 8px 4px 2px;
  color: var(--search-muted);
  font-size: 14px;
}
.global-search__discovery-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 16px;
  margin-top: 6px;
}
.global-search__guess-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px 10px;
}
.global-search__guess-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 6px 8px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: inherit;
  text-align: left;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.global-search__guess-item:hover {
  background: var(--search-hover);
}
.global-search__guess-label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.global-search__guess-tag {
  flex: 0 0 auto;
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  background: color-mix(in srgb, #f59e0b 16%, transparent);
  color: #d97706;
}
.global-search__guess-tag.is-topic {
  background: color-mix(in srgb, #8b5cf6 16%, transparent);
  color: #7c3aed;
}
.global-search__guess-tag.is-source {
  background: color-mix(in srgb, var(--search-primary) 14%, transparent);
  color: var(--search-primary);
}
.global-search__watch-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.global-search__watch-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 5px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--search-border);
  background: color-mix(in srgb, var(--search-hover) 55%, transparent);
  color: inherit;
  text-decoration: none;
}
.global-search__watch-card:hover {
  border-color: color-mix(in srgb, var(--search-primary) 45%, var(--search-border));
}
.global-search__watch-title {
  font-size: 12px;
  font-weight: 550;
  line-height: 1.35;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.global-search__watch-meta {
  display: flex;
  justify-content: space-between;
  gap: 4px;
  font-size: 10px;
  color: var(--search-muted);
}
.global-search__resonance-mini {
  color: #d97706;
  font-weight: 600;
}
.global-search__board-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-bottom: 8px;
}
.global-search__board-tabs button {
  border: 1px solid var(--search-border);
  border-radius: 999px;
  padding: 3px 9px;
  background: transparent;
  color: var(--search-muted);
  font: inherit;
  font-size: 11px;
  cursor: pointer;
}
.global-search__board-tabs button.is-active {
  background: var(--search-primary);
  border-color: var(--search-primary);
  color: #fff;
  font-weight: 600;
}
.global-search__board-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.global-search__board-list a {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  gap: 8px;
  align-items: start;
  padding: 6px 6px;
  border-radius: 6px;
  color: inherit;
  text-decoration: none;
}
.global-search__board-list a:hover {
  background: var(--search-hover);
}
.global-search__rank-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  color: var(--search-muted);
  background: var(--search-hover);
}
.global-search__rank-num.is-top-1 {
  background: #ea444d;
  color: #fff;
}
.global-search__rank-num.is-top-2 {
  background: #ed702d;
  color: #fff;
}
.global-search__rank-num.is-top-3 {
  background: #eead3f;
  color: #fff;
}
.global-search__board-text strong {
  display: block;
  font-size: 12px;
  font-weight: 520;
  line-height: 1.35;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.global-search__board-text small {
  display: block;
  margin-top: 2px;
  font-size: 10px;
  color: var(--search-muted);
}
.global-search__group-title {
  display: flex;
  justify-content: space-between;
  padding: 8px 4px 4px;
  font-size: 11px;
  color: var(--search-muted);
}
.global-search__group-title strong {
  font-weight: 600;
}
.global-search__results,
.global-search__news-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.global-search__results a {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr) auto;
  gap: 10px;
  align-items: center;
  min-height: 44px;
  padding: 6px 8px;
  border-radius: 6px;
  color: inherit;
  text-decoration: none;
  box-sizing: border-box;
}
.global-search__result-row,
.global-search__news-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.global-search__result-main,
.global-search__news-row > .global-search__news-link {
  flex: 1 1 auto;
  min-width: 0;
}
.global-search__locate-btn {
  flex: 0 0 auto;
  border: 1px solid var(--search-border);
  border-radius: 6px;
  background: transparent;
  color: var(--search-muted);
  padding: 5px 8px;
  font: inherit;
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  touch-action: manipulation;
}
.global-search__locate-btn:hover {
  border-color: var(--search-primary);
  color: var(--search-primary);
  background: var(--search-hover);
}
.global-search__results a:hover,
.global-search__news-link:hover {
  background: var(--search-hover);
}
.global-search__results img {
  display: block;
  width: 22px;
  height: 22px;
  object-fit: contain;
}
.global-search__kind-icon {
  color: var(--search-muted);
  font-size: 16px;
  text-align: center;
}
.global-search__results strong,
.global-search__results small {
  display: block;
}
.global-search__results strong {
  font-size: 13px;
  font-weight: 550;
}
.global-search__results small {
  color: var(--search-muted);
  font-size: 11px;
  margin-top: 2px;
}
.global-search__news-link {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 9px;
  align-items: center;
  padding: 8px 8px;
  border-radius: 6px;
  color: inherit;
  text-decoration: none;
}
.global-search__status-pill {
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
}
.global-search__status-pill.is-live {
  background: color-mix(in srgb, #10b981 16%, transparent);
  color: #059669;
}
.global-search__status-pill.is-history {
  background: color-mix(in srgb, #f59e0b 16%, transparent);
  color: #b45309;
}
.global-search__status-pill.is-topic {
  background: color-mix(in srgb, #8b5cf6 16%, transparent);
  color: #6d28d9;
}
.global-search__news-body strong {
  display: block;
  font-size: 13px;
  font-weight: 520;
  line-height: 1.35;
}
.global-search__news-body mark {
  background: color-mix(in srgb, var(--search-primary) 22%, transparent);
  color: inherit;
  border-radius: 2px;
  padding: 0 2px;
}
.global-search__news-body small {
  display: block;
  margin-top: 2px;
  font-size: 11px;
  color: var(--search-muted);
}
.global-search__favorites {
  margin: 10px 0 0;
  padding-top: 10px;
  border-top: 1px solid var(--search-border);
}
.global-search__favorites :deep(.ranking-favorites__items) {
  max-height: 130px;
  overflow: auto;
  padding: 2px;
  box-sizing: border-box;
}
.global-search__empty,
.global-search__loading {
  padding: 16px 4px;
  margin: 0;
  font-size: 12px;
  color: var(--search-muted);
}
.global-search :is(button, a):focus-visible {
  outline: 2px solid var(--search-primary);
  outline-offset: 1px;
}
@media (max-width: 1100px) {
  .global-search {
    width: clamp(136px, 18vw, 188px);
  }
}
@media (max-width: 768px) {
  .global-search {
    width: auto;
    flex: 1;
  }
  .global-search kbd {
    display: none;
  }
  .global-search__panel {
    position: fixed;
    top: var(--site-header-height, 96px);
    left: 10px;
    right: 10px;
    width: auto;
    max-height: calc(100dvh - var(--site-header-height, 96px) - 16px);
  }
  .global-search__discovery-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .global-search__scopes button {
    min-height: 36px;
  }
  .global-search__clear {
    min-width: 24px;
  }
  .global-search input {
    font-size: 16px;
  }
}
</style>
