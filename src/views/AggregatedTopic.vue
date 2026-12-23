<template>
  <section class="agg-topic">
    <n-alert v-if="loadError" type="error" :show-icon="false" class="topic-alert">
      {{ loadError }}
    </n-alert>

    <section class="topic-section">
      <div class="topic-workspace-header">
        <div class="topic-workspace-summary">
          <div class="topic-workspace-title">
            <h1>{{ copy.title }}</h1>
            <p>{{ copy.description }}</p>
          </div>
          <div class="hero-stats" :aria-label="ui.stats">
            <strong>{{ allItems.length }}</strong>
            <span>{{ ui.items }}</span>
            <em>{{ activeSourceCount }} / {{ totalConfiguredSources }} {{ ui.sources }}</em>
          </div>
        </div>
      </div>

      <div class="agg-toolbar">
        <div class="toolbar-primary">
          <div class="toolbar-title">
            <h2>{{ copy.feedTitle }}</h2>
            <span v-if="updatedAt">{{ formatUpdated(updatedAt) }}</span>
          </div>
          <div class="toolbar-filters" role="group" :aria-label="ui.filters">
            <CompactFilter v-model="activeLane" :label="ui.lane" :aria-label="ui.lane" :options="laneOptions" />
            <CompactFilter v-model="activeSource" :label="ui.source" :aria-label="ui.source" :options="sourceOptions" />
            <CompactFilter v-model="activeSort" :label="ui.sort" :aria-label="ui.sort" :options="sortOptions" :show-count="false" />
            <CompactFilter v-model="pageSize" :label="ui.perPage" :aria-label="ui.perPage" :options="pageSizeOptions" :show-count="false" :default-value="30" />
            <button v-if="hasFilters" type="button" class="reset-filter" @click="resetFilters">{{ ui.reset }}</button>
          </div>
          <div class="toolbar-actions">
            <PageWidthMenu scope="topic" />
            <div class="result-count"><strong>{{ filteredData.length }}</strong><span>{{ ui.matches }}</span></div>
            <button
              v-if="multiSourceCount > 0"
              type="button"
              class="confirmed-toggle"
              :class="{ active: activeResonant }"
              :aria-pressed="activeResonant"
              @click="activeResonant = !activeResonant"
            >{{ ui.resonant }} <span>{{ multiSourceCount }}</span></button>
            <n-button size="small" tertiary :loading="loading" @click="loadTopic(true)">{{ ui.refresh }}</n-button>
          </div>
        </div>
        <div class="mobile-filter-bar" role="group" :aria-label="ui.filters">
          <div class="mobile-lane-pills">
            <button
              v-for="opt in laneOptions"
              :key="opt.value"
              type="button"
              class="mobile-lane-pill"
              :class="{ 'is-active': activeLane === opt.value }"
              @click="activeLane = opt.value"
            >{{ opt.label }}<span v-if="opt.count"> {{ opt.count }}</span></button>
          </div>
          <button
            type="button"
            class="mobile-filter-trigger"
            :class="{ 'has-active': mobileActiveFilterCount > 0 }"
            @click="mobileFilterOpen = true"
          >
            {{ ui.filters }}<em v-if="mobileActiveFilterCount > 0">{{ mobileActiveFilterCount }}</em>
          </button>
        </div>
      </div>
      <n-drawer v-model:show="mobileFilterOpen" placement="bottom" :height="380" :auto-focus="false">
        <n-drawer-content :title="ui.filters" closable>
          <div class="mobile-sheet-filters">
            <label class="mobile-sheet-row">
              <span>{{ ui.source }}</span>
              <select v-model="activeSource" class="mobile-sheet-select">
                <option v-for="opt in sourceOptions" :key="opt.value" :value="opt.value">
                  {{ opt.label }}{{ opt.count ? ` (${opt.count})` : "" }}
                </option>
              </select>
            </label>
            <label class="mobile-sheet-row">
              <span>{{ ui.sort }}</span>
              <select v-model="activeSort" class="mobile-sheet-select">
                <option v-for="opt in sortOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
              </select>
            </label>
            <label class="mobile-sheet-row">
              <span>{{ ui.perPage }}</span>
              <select v-model.number="pageSize" class="mobile-sheet-select">
                <option v-for="opt in pageSizeOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
              </select>
            </label>
            <div v-if="multiSourceCount > 0" class="mobile-sheet-row">
              <span>{{ ui.resonant }} ({{ multiSourceCount }})</span>
              <button
                type="button"
                class="confirmed-toggle"
                :class="{ active: activeResonant }"
                :aria-pressed="activeResonant"
                @click="activeResonant = !activeResonant"
              >{{ activeResonant ? ui.all : ui.resonant }}</button>
            </div>
            <div class="mobile-sheet-footer">
              <button v-if="hasFilters" type="button" class="reset-filter" @click="resetFilters">{{ ui.reset }}</button>
              <button type="button" class="mobile-sheet-done" @click="mobileFilterOpen = false">{{ ui.open ? "完成" : "Done" }}</button>
            </div>
          </div>
        </n-drawer-content>
      </n-drawer>
      <TopicLaneGrid
        v-if="featuredLanes.length"
        :lanes="featuredLanes"
        :aria-label="copy.feedTitle"
        @select="selectFeaturedLane"
      >
        <template #item="{ lane, item, index }">
          <a
            class="agg-lane-item"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            @click="openAggItem($event, item, lane?.items || [item], index, 'lane')"
          >
            <img
              :src="getSourceLogo(item.primarySource)"
              :alt="sourceLabel(item.primarySource)"
              loading="lazy"
              @error="onLogoError"
            />
            <div>
              <strong>{{ item.title }}</strong>
              <p>
                <span>{{ sourceLabel(item.primarySource) }}</span>
                <b v-if="item.sourceCount > 1">{{ item.sourceCount }}{{ ui.sourceConfirm }}</b>
                <time v-if="item.timestamp">{{ formatShortTime(item.timestamp) }}</time>
              </p>
            </div>
          </a>
        </template>
      </TopicLaneGrid>

      <div v-if="loading && !allItems.length" class="topic-loading">
        <n-skeleton text :repeat="10" />
      </div>
      <div v-else-if="filteredData.length" ref="listRef" class="agg-list">
        <article
          v-for="(item, index) in pagedData"
          :key="item.uid"
          class="agg-item"
          :class="rankClass(index)"
        >
          <span class="agg-rank">{{ String(pageStart + index + 1).padStart(2, "0") }}</span>
          <div class="agg-main">
            <div class="agg-source">
              <img :src="getSourceLogo(item.primarySource)" :alt="sourceLabel(item.primarySource)" @error="onLogoError" />
              <span>{{ sourceLabel(item.primarySource) }}</span>
              <span class="lane-tag">{{ laneLabelByKey(item.laneKey) }}</span>
              <em v-if="item.sourceCount > 1" :title="item.sources.map(sourceLabel).join(' + ')">{{ item.sourceCount }}{{ ui.sourceConfirm }}</em>
              <time v-if="item.timestamp">{{ formatShortTime(item.timestamp) }}</time>
            </div>
            <a
              class="agg-title"
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              @click="openAggItem($event, item, pagedData, index, 'list')"
            ><h3>{{ item.title }}</h3></a>
            <p v-if="item.desc" class="agg-desc">{{ item.desc }}</p>
          </div>
          <a
            class="agg-open"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            @click="openAggItem($event, item, pagedData, index, 'open')"
          >{{ ui.open }}</a>
        </article>
        <div class="agg-pagination">
          <span>{{ pageRangeText }}</span>
          <n-pagination
            v-if="pageCount > 1"
            v-model:page="currentPage"
            :page-count="pageCount"
            :page-slot="7"
            size="small"
            @update:page="handlePageChange"
          />
        </div>
      </div>
      <n-empty v-else :description="copy.empty" class="topic-empty" />
    </section>
  </section>
</template>

<script setup>
import PageWidthMenu from "@/components/PageWidthMenu.vue";
import CompactFilter from "@/components/CompactFilter.vue";
import TopicLaneGrid from "@/components/TopicLaneGrid.vue";
import { getHotListsWithFallback } from "@/api";
import { readSessionSnapshot, writeSessionSnapshot } from "@/utils/sessionSnapshotCache.mjs";
import { getAggregatedTopicConfig, getAggregatedTopicMeta } from "@/config/aggregatedTopics";
import { DATA_REFRESH_EVENT } from "@/utils/dataRefresh";
import { getLocaleFromRoute, normalizeLocale } from "@/utils/locale";
import { getSourceLabel } from "@/utils/sourceLabels";
import { getSourceLogo, getSourceLogoFallback } from "@/utils/sourceLogos";
import { useRoute, useRouter } from "vue-router";
import { useContextSearch } from "@/composables/useContextSearch";
import { useItemMockupTrigger } from "@/composables/useItemMockupTrigger";

const props = defineProps({ topicId: { type: String, default: "" } });
const route = useRoute();
const router = useRouter();
const { openItemMockup } = useItemMockupTrigger();

const resolvedTopicId = computed(() => props.topicId || String(route.meta?.topicId || "finance-pulse"));
const config = computed(() => getAggregatedTopicConfig(resolvedTopicId.value) || getAggregatedTopicConfig("finance-pulse"));
const locale = computed(() => normalizeLocale(getLocaleFromRoute(route)));
const copy = computed(() => getAggregatedTopicMeta(resolvedTopicId.value, locale.value) || { title: "", description: "", feedTitle: "", empty: "" });

const UI_COPY = {
  "zh-CN": { stats: "专题统计", items: "条实时聚合", sources: "个信源在线", filters: "聚合筛选", lane: "分区", source: "来源", sort: "排序", perPage: "每页", smart: "综合热度", latest: "最新发布", resonantSort: "多源共振", reset: "清除筛选", all: "全部", matches: "条结果", resonant: "多源共振", sourceConfirm: "源共振", refresh: "刷新", open: "查看原文", viewAll: "查看全部" },
  en: { stats: "Board stats", items: "live items", sources: "sources live", filters: "Board filters", lane: "Lane", source: "Source", sort: "Sort", perPage: "Per page", smart: "Top ranked", latest: "Latest", resonantSort: "Multi-source", reset: "Reset", all: "All", matches: "results", resonant: "Cross-source", sourceConfirm: " sources", refresh: "Refresh", open: "Open", viewAll: "View all" },
  "zh-TW": { stats: "專題統計", items: "筆即時聚合", sources: "個信源在線", filters: "聚合篩選", lane: "分區", source: "來源", sort: "排序", perPage: "每頁", smart: "綜合熱度", latest: "最新發布", resonantSort: "多源共振", reset: "清除篩選", all: "全部", matches: "筆結果", resonant: "多源共振", sourceConfirm: "源共振", refresh: "重新整理", open: "查看原文", viewAll: "查看全部" },
  ja: { stats: "統計", items: "件集約", sources: "ソース稼働", filters: "絞り込み", lane: "区分", source: "情報源", sort: "並び順", perPage: "件数", smart: "総合順", latest: "新着順", resonantSort: "複数ソース", reset: "解除", all: "すべて", matches: "件", resonant: "複数ソース", sourceConfirm: "ソース", refresh: "更新", open: "開く", viewAll: "すべて見る" },
  ko: { stats: "통계", items: "건 통합", sources: "개 소스", filters: "필터", lane: "섹션", source: "출처", sort: "정렬", perPage: "페이지당", smart: "종합순", latest: "최신순", resonantSort: "다중 출처", reset: "초기화", all: "전체", matches: "건", resonant: "다중 출처", sourceConfirm: "개 출처", refresh: "새로고침", open: "원문 보기", viewAll: "전체 보기" },
};
const ui = computed(() => UI_COPY[locale.value] || UI_COPY["zh-CN"]);

const allItems = ref([]);
const activeSourceCount = ref(0);
const updatedAt = ref(0);
const loading = ref(false);
const loadError = ref("");
const listRef = ref(null);
const searchQuery = useContextSearch(route, router);
const activeLane = ref("all");
const activeSource = ref("all");
const activeSort = ref("smart");
const activeResonant = ref(false);
const currentPage = ref(1);
const pageSize = ref(30);
const PAGE_SIZE_VALUES = [20, 30, 50, 100];
const mobileFilterOpen = ref(false);
const mobileActiveFilterCount = computed(() =>
  (activeSource.value !== "all" ? 1 : 0) +
  (activeSort.value !== "smart" ? 1 : 0) +
  (activeResonant.value ? 1 : 0) +
  (pageSize.value !== 30 ? 1 : 0),
);

const totalConfiguredSources = computed(() =>
  (config.value?.lanes || []).reduce((acc, l) => acc + (l.sources?.length || 0), 0),
);
const sourceLabel = (src) => getSourceLabel(src, locale.value, src);
const laneLabelByKey = (key) => {
  const lane = (config.value?.lanes || []).find((l) => l.key === key);
  return lane?.labels?.[locale.value] || lane?.labels?.["zh-CN"] || key;
};
const laneSubtitleByKey = (key) => {
  const lane = (config.value?.lanes || []).find((l) => l.key === key);
  return lane?.subtitles?.[locale.value] || lane?.subtitles?.["zh-CN"] || "";
};

const normalizeTitleKey = (title = "") =>
  String(title)
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, "")
    .slice(0, 48);

const parseTimestamp = (item) => {
  const raw = item?.timestamp ?? item?.time ?? item?.pubDate ?? item?.publishedAt;
  if (!raw) return 0;
  if (typeof raw === "number") return raw > 1e12 ? raw : raw > 1e9 ? raw * 1000 : 0;
  const parsed = Date.parse(String(raw));
  return Number.isFinite(parsed) ? parsed : 0;
};

const mergeSourcePayloads = (payloads) => {
  const dedup = new Map();
  const out = [];
  for (const { source, laneKey, items } of payloads) {
    items.forEach((raw, idx) => {
      const title = String(raw?.title || "").trim();
      const url = String(raw?.url || raw?.mobileUrl || "").trim();
      if (!title || !url) return;
      const key = normalizeTitleKey(title);
      const rankScore = Math.max(10, 100 - idx * 3.5);
      const ts = parseTimestamp(raw);
      if (key && key.length >= 8 && dedup.has(key)) {
        const existing = dedup.get(key);
        if (!existing.sources.includes(source)) {
          existing.sources.push(source);
          existing.sourceCount = existing.sources.length;
          existing.score += 45 + rankScore * 0.35;
        }
        if (!existing.desc && raw?.desc) existing.desc = String(raw.desc).trim().slice(0, 180);
        if (ts > existing.timestamp) existing.timestamp = ts;
        return;
      }
      const entry = {
        uid: `${source}:${raw?.id || idx}:${key.slice(0, 16)}`,
        id: raw?.id || `${source}-${idx}`,
        title,
        desc: String(raw?.desc || "").trim().slice(0, 180),
        url,
        mobileUrl: raw?.mobileUrl || url,
        cover: raw?.cover || "",
        hot: Number(raw?.hot || 0) || 0,
        timestamp: ts,
        primarySource: source,
        sources: [source],
        sourceCount: 1,
        laneKey,
        rankInSource: idx + 1,
        score: rankScore + (ts > Date.now() - 6 * 3600 * 1000 ? 15 : 0),
      };
      if (key && key.length >= 8) dedup.set(key, entry);
      out.push(entry);
    });
  }
  return out;
};

const laneOptions = computed(() => [
  { value: "all", label: ui.value.all, count: allItems.value.length },
  ...(config.value?.lanes || []).map((l) => ({
    value: l.key,
    label: laneLabelByKey(l.key),
    count: allItems.value.filter((i) => i.laneKey === l.key).length,
  })),
]);

const sourceOptions = computed(() => {
  const counts = new Map();
  for (const item of allItems.value) {
    for (const s of item.sources) counts.set(s, (counts.get(s) || 0) + 1);
  }
  return [
    { value: "all", label: ui.value.all, count: allItems.value.length },
    ...[...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([src, count]) => ({ value: src, label: sourceLabel(src), count })),
  ];
});

const sortOptions = computed(() => [
  { value: "smart", label: ui.value.smart },
  { value: "latest", label: ui.value.latest },
  { value: "resonant", label: ui.value.resonantSort },
]);
const pageSizeOptions = computed(() => PAGE_SIZE_VALUES.map((v) => ({ value: v, label: String(v) })));
const multiSourceCount = computed(() => allItems.value.filter((i) => i.sourceCount > 1).length);

const featuredLanes = computed(() =>
  (config.value?.lanes || [])
    .map((lane) => {
      const items = allItems.value
        .filter((i) => i.laneKey === lane.key)
        .slice()
        .sort((a, b) => b.score - a.score);
      return {
        key: lane.key,
        label: laneLabelByKey(lane.key),
        subtitle: laneSubtitleByKey(lane.key),
        count: items.length,
        items: items.slice(0, 4),
        actionLabel: `${ui.value.viewAll} ${items.length}`,
      };
    })
    .filter((l) => l.items.length > 0),
);

const selectFeaturedLane = (lane) => {
  activeLane.value = lane?.key || "all";
  activeSource.value = "all";
  currentPage.value = 1;
  nextTick(() => listRef.value?.scrollIntoView({ behavior: "smooth", block: "start" }));
};

const filteredData = computed(() => {
  const q = searchQuery.value.trim().toLowerCase();
  const rows = allItems.value.filter((item) => {
    if (q && !`${item.title} ${item.desc}`.toLowerCase().includes(q)) return false;
    if (activeLane.value !== "all" && item.laneKey !== activeLane.value) return false;
    if (activeSource.value !== "all" && !item.sources.includes(activeSource.value)) return false;
    if (activeResonant.value && item.sourceCount < 2) return false;
    return true;
  });
  return [...rows].sort((a, b) => {
    if (activeSort.value === "latest") return (b.timestamp || 0) - (a.timestamp || 0) || b.score - a.score;
    if (activeSort.value === "resonant") return b.sourceCount - a.sourceCount || b.score - a.score;
    return b.score - a.score || (b.timestamp || 0) - (a.timestamp || 0);
  });
});

const pageCount = computed(() => Math.max(1, Math.ceil(filteredData.value.length / pageSize.value)));
const pageStart = computed(() => (currentPage.value - 1) * pageSize.value);
const pagedData = computed(() => filteredData.value.slice(pageStart.value, pageStart.value + pageSize.value));
const pageRangeText = computed(() => {
  if (!filteredData.value.length) return "0 / 0";
  return `${pageStart.value + 1}–${Math.min(pageStart.value + pageSize.value, filteredData.value.length)} / ${filteredData.value.length}`;
});
const rankClass = (idx) => {
  const r = pageStart.value + idx + 1;
  return r <= 3 ? ["is-top-item", `is-top-${r}`] : [];
};
const hasFilters = computed(() => Boolean(searchQuery.value || activeLane.value !== "all" || activeSource.value !== "all" || activeSort.value !== "smart" || activeResonant.value));
const resetFilters = () => { searchQuery.value = ""; activeLane.value = "all"; activeSource.value = "all"; activeSort.value = "smart"; activeResonant.value = false; currentPage.value = 1; };
const handlePageChange = () => nextTick(() => listRef.value?.scrollIntoView({ behavior: "smooth", block: "start" }));

const formatUpdated = (v) => v ? new Intl.DateTimeFormat(locale.value, { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(v)) : "";
const formatShortTime = (ts) => {
  if (!ts) return "";
  const diff = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return new Intl.DateTimeFormat(locale.value, { month: "2-digit", day: "2-digit" }).format(new Date(ts));
};
const onLogoError = (ev) => { if (ev?.target) ev.target.src = getSourceLogoFallback(); };
const openAggItem = (event, item, list, index, mode = "list") => {
  openItemMockup({
    event,
    item,
    items: list,
    activeIndex: index,
    getSourceName: (entry) => entry?.primarySource || config.value?.category || "tech",
    getSourceLabel: (entry) => sourceLabel(entry?.primarySource || ""),
    getRank: (_entry, idx) => (mode === "lane" ? idx + 1 : pageStart.value + idx + 1),
    getFallbackUrl: (entry) => entry?.url || "",
    category: config.value?.category || "tech",
    extraMeta: { surface: `aggregated-${resolvedTopicId.value}`, mode },
  });
};

let reqSeq = 0;
const loadTopic = async (force = false) => {
  const seq = ++reqSeq;
  const tid = resolvedTopicId.value;
  const snapKey = `wuaihot-agg-topic-v1:${tid}`;
  if (!force) {
    const cached = readSessionSnapshot(snapKey, { validate: (d) => Array.isArray(d?.items) && d.items.length > 0 });
    if (cached) {
      allItems.value = cached.items;
      activeSourceCount.value = cached.activeSourceCount || 0;
      updatedAt.value = cached.updatedAt || Date.now();
    }
  }
  loading.value = true;
  loadError.value = "";
  // Interleave sources round-robin across lanes so all 3 lanes populate on first paint
  const lanes = config.value?.lanes || [];
  const maxLen = Math.max(0, ...lanes.map((l) => (l.sources || []).length));
  const tasks = [];
  for (let idx = 0; idx < maxLen; idx++) {
    for (const lane of lanes) {
      const source = lane.sources?.[idx];
      if (source) tasks.push({ source, laneKey: lane.key });
    }
  }
  const collected = [];
  let cursor = 0;
  let flushTimer = null;
  const flush = () => {
    flushTimer = null;
    if (seq !== reqSeq || !collected.length) return;
    allItems.value = mergeSourcePayloads(collected);
    activeSourceCount.value = collected.length;
    updatedAt.value = Date.now();
  };
  const scheduleFlush = () => { if (!flushTimer) flushTimer = setTimeout(flush, 120); };
  try {
    const worker = async () => {
      while (cursor < tasks.length && seq === reqSeq) {
        const { source, laneKey } = tasks[cursor++];
        try {
          const res = await getHotListsWithFallback(source, force, undefined, { forceNoCache: force, timeout: 7000 });
          const items = Array.isArray(res?.result?.data) ? res.result.data.slice(0, 20) : [];
          if (seq === reqSeq && items.length > 0) {
            collected.push({ source, laneKey, items });
            scheduleFlush();
          }
        } catch {}
      }
    };
    const workerCap = typeof window !== "undefined" && window.innerWidth <= 768 ? 4 : 8;
    await Promise.all(Array.from({ length: Math.min(workerCap, tasks.length) }, () => worker()));
    clearTimeout(flushTimer);
    flush();
    if (seq !== reqSeq) return;
    if (allItems.value.length > 0) {
      writeSessionSnapshot(snapKey, { items: allItems.value, activeSourceCount: activeSourceCount.value, updatedAt: updatedAt.value });
    } else {
      loadError.value = "Failed to load upstream sources";
    }
  } catch (err) {
    if (seq === reqSeq && !allItems.value.length) loadError.value = err?.message || "Failed to load";
  } finally {
    if (seq === reqSeq) loading.value = false;
  }
};

watch([searchQuery, activeLane, activeSource, activeSort, activeResonant, pageSize], () => { currentPage.value = 1; });
watch(pageCount, (c) => { if (currentPage.value > c) currentPage.value = c; });
watch(resolvedTopicId, () => { allItems.value = []; activeSourceCount.value = 0; resetFilters(); void loadTopic(false); });
const onGlobalRefresh = (ev) => void loadTopic(Boolean(ev?.detail?.force));
onMounted(() => { window.addEventListener(DATA_REFRESH_EVENT, onGlobalRefresh); void loadTopic(false); });
onActivated(() => { window.removeEventListener(DATA_REFRESH_EVENT, onGlobalRefresh); window.addEventListener(DATA_REFRESH_EVENT, onGlobalRefresh); });
onDeactivated(() => window.removeEventListener(DATA_REFRESH_EVENT, onGlobalRefresh));
onBeforeUnmount(() => window.removeEventListener(DATA_REFRESH_EVENT, onGlobalRefresh));
</script>

<style scoped>
.agg-topic { display: grid; gap: 14px; width: 100%; margin: 0 auto; }
.topic-alert { border-radius: 12px; }
.topic-section { min-width: 0; padding: 16px; border: 1px solid var(--n-border-color, rgba(127, 127, 127, 0.18)); background: var(--n-color, #fff); border-radius: 16px; }
.topic-workspace-header { display: grid; gap: 10px; padding-bottom: 10px; margin-bottom: 10px; border-bottom: 1px solid var(--n-border-color, rgba(127, 127, 127, 0.18)); }
.topic-workspace-summary { display: flex; align-items: center; justify-content: space-between; gap: 18px; }
.topic-workspace-title { min-width: 0; }
.topic-workspace-title h1 { margin: 0; font-size: clamp(20px, 2vw, 26px); line-height: 1.2; }
.topic-workspace-title p { max-width: 960px; margin: 4px 0 0; color: var(--n-text-color-3); font-size: 12px; line-height: 1.45; }
.hero-stats { display: grid; min-width: 108px; justify-items: end; flex: 0 0 auto; }
.hero-stats strong { font-size: 28px; line-height: 1; font-variant-numeric: tabular-nums; }
.hero-stats span, .hero-stats em { color: var(--n-text-color-3); font-size: 11px; font-style: normal; }
.agg-toolbar { margin-bottom: 8px; }
.toolbar-primary { display: flex; align-items: center; gap: 7px; min-width: 0; flex-wrap: wrap; }
.toolbar-title { display: flex; align-items: baseline; gap: 7px; flex: 0 0 auto; white-space: nowrap; }
.toolbar-title h2 { margin: 0; font-size: 15px; }
.toolbar-title span { color: var(--n-text-color-3); font-size: 10px; }
.toolbar-filters { display: flex; align-items: center; gap: 6px; flex: 1 1 auto; min-width: 0; flex-wrap: wrap; }
.toolbar-filters :deep(.compact-filter) { max-width: 168px; }
.toolbar-actions { display: flex; align-items: center; justify-content: flex-end; gap: 6px; flex: 0 0 auto; white-space: nowrap; }
.result-count { display: flex; align-items: baseline; gap: 3px; white-space: nowrap; }
.result-count strong { font-size: 16px; font-variant-numeric: tabular-nums; }
.result-count span { color: var(--n-text-color-3); font-size: 10px; }
.confirmed-toggle, .reset-filter { min-height: 30px; padding: 0 8px; border: 1px solid var(--n-border-color); border-radius: 7px; background: transparent; color: var(--n-text-color-2); font-size: 11px; cursor: pointer; white-space: nowrap; box-shadow: none; }
.confirmed-toggle:hover, .reset-filter:hover, .confirmed-toggle.active { border-color: currentColor; color: var(--n-text-color); background: var(--n-action-color); box-shadow: none; }
.agg-lane-item { display: grid; grid-template-columns: 20px minmax(0, 1fr); gap: 8px; align-items: start; min-width: 0; padding: 7px 1px; border-bottom: 1px solid var(--n-border-color); color: inherit; text-decoration: none; }
.agg-lane-item:last-child { border-bottom: 0; }
.agg-lane-item:hover strong { text-decoration: underline; }
.agg-lane-item > img { width: 18px; height: 18px; margin-top: 2px; border-radius: 4px; object-fit: contain; }
.agg-lane-item > div { min-width: 0; }
.agg-lane-item strong { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 12px; line-height: 1.38; font-weight: 600; }
.agg-lane-item p { display: flex; align-items: center; gap: 6px; margin: 3px 0 0; color: var(--n-text-color-3); font-size: 10px; white-space: nowrap; overflow: hidden; }
.agg-lane-item b { color: #d03050; font-weight: 600; }
.agg-list { display: grid; scroll-margin-top: 74px; }
.agg-item { display: grid; grid-template-columns: 30px minmax(0, 1fr) auto; gap: 12px; align-items: center; min-width: 0; padding: 11px 2px; border-top: 1px solid var(--n-border-color); }
.agg-rank { align-self: start; padding-top: 3px; color: var(--n-text-color-3); font-size: 11px; font-variant-numeric: tabular-nums; }
.agg-item.is-top-item { margin-inline: -6px; padding-inline: 8px; border-radius: 9px; background: color-mix(in srgb, var(--n-action-color) 72%, transparent); }
.agg-item.is-top-item + .agg-item { border-top-color: transparent; }
.agg-item.is-top-item .agg-rank { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; padding: 0; border: 1px solid var(--n-border-color); border-radius: 7px; color: var(--n-text-color); background: var(--n-color); font-weight: 800; }
.agg-main { min-width: 0; }
.agg-source { display: flex; align-items: center; gap: 6px; min-width: 0; color: var(--n-text-color-3); font-size: 11px; flex-wrap: wrap; }
.agg-source img { width: 14px; height: 14px; border-radius: 3px; object-fit: contain; }
.agg-source .lane-tag { padding: 1px 6px; border-radius: 999px; background: var(--n-action-color); color: var(--n-text-color-2); font-size: 10px; }
.agg-source em { padding: 1px 6px; border: 1px solid var(--n-border-color); border-radius: 999px; color: #d03050; font-style: normal; font-size: 10px; font-weight: 600; }
.agg-title { color: inherit; text-decoration: none; }
.agg-title h3 { margin: 4px 0 0; font-size: 14px; line-height: 1.42; font-weight: 600; }
.agg-title:hover h3, .agg-open:hover { text-decoration: underline; }
.agg-desc { margin: 4px 0 0; color: var(--n-text-color-3); font-size: 12px; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.agg-open { min-width: 68px; padding: 6px 10px; border: 1px solid var(--n-border-color); border-radius: 7px; color: var(--n-text-color); font-size: 11px; text-align: center; text-decoration: none; white-space: nowrap; }
.agg-pagination { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 2px 2px; border-top: 1px solid var(--n-border-color); color: var(--n-text-color-3); font-size: 11px; }
.topic-loading { padding: 10px 2px; }
.topic-empty { padding: 36px 0; }
.mobile-filter-bar { display: none; }
.mobile-sheet-filters { display: flex; flex-direction: column; gap: 14px; }
.mobile-sheet-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 13.5px; color: var(--n-text-color-2); }
.mobile-sheet-select { min-height: 38px; min-width: 170px; padding: 0 10px; border: 1px solid var(--n-border-color); border-radius: 8px; background: var(--n-color); color: var(--n-text-color); font-size: 13.5px; }
.mobile-sheet-footer { display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding-top: 8px; border-top: 1px solid var(--n-border-color); }
.mobile-sheet-done { min-height: 38px; padding: 0 18px; border: 1px solid var(--n-primary-color, #ea444d); border-radius: 8px; background: var(--n-primary-color, #ea444d); color: #ffffff; font-size: 13.5px; font-weight: 700; cursor: pointer; box-shadow: none; touch-action: manipulation; }
@media (max-width: 720px) {
  .topic-section { padding: 12px; border-radius: 12px; }
  .topic-workspace-summary { flex-direction: column; align-items: flex-start; gap: 8px; }
  .hero-stats { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
  .hero-stats strong { font-size: 22px; }
  .toolbar-filters { display: none; }
  .toolbar-actions :deep(.page-width-menu) { display: none; }
  .mobile-filter-bar { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
  .mobile-lane-pills { display: flex; align-items: center; gap: 6px; flex: 1 1 auto; min-width: 0; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; }
  .mobile-lane-pills::-webkit-scrollbar { display: none; }
  .mobile-lane-pill { flex: 0 0 auto; min-height: 34px; padding: 0 11px; border: 1px solid var(--n-border-color); border-radius: 999px; background: transparent; color: var(--n-text-color-2); font-size: 12.5px; font-weight: 600; white-space: nowrap; cursor: pointer; box-shadow: none; touch-action: manipulation; }
  .mobile-lane-pill.is-active { border-color: var(--n-primary-color, #ea444d); background: rgba(234, 68, 77, 0.1); color: var(--n-primary-color, #ea444d); }
  .mobile-filter-trigger { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 4px; min-height: 34px; padding: 0 11px; border: 1px solid var(--n-border-color); border-radius: 999px; background: transparent; color: var(--n-text-color); font-size: 12.5px; font-weight: 650; cursor: pointer; white-space: nowrap; box-shadow: none; touch-action: manipulation; }
  .mobile-filter-trigger.has-active { border-color: var(--n-primary-color, #ea444d); color: var(--n-primary-color, #ea444d); }
  .mobile-filter-trigger em { display: inline-flex; align-items: center; justify-content: center; min-width: 16px; height: 16px; padding: 0 4px; border-radius: 999px; background: var(--n-primary-color, #ea444d); color: #fff; font-style: normal; font-size: 10px; font-weight: 700; }
  .agg-item { grid-template-columns: 24px minmax(0, 1fr); padding: 12px 2px; }
  .agg-open { display: none; }
}
</style>
