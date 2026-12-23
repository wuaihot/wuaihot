<template>
  <section class="gta6-radar" :class="{ 'is-dark': isDark }" :aria-label="pageTitle">
    <!-- HEADER HERO + 1+5 NAVIGATION (harmonized with AI Topic editorial header) -->
    <header class="g6-header">
      <div class="g6-brand">
        <Gta6BrandMark brand="gta6" :size="52" />
        <div class="g6-brand__copy">
          <h1>{{ pageTitle }}</h1>
          <p class="g6-hero__sub">{{ pageSubtitle }}</p>
        </div>
      </div>

      <div class="g6-header-right">
        <div class="g6-header-actions">
          <router-link
            v-if="activeSection !== 'overview'"
            :to="buildFixedLocalePath(locale, '/gta6')"
            class="g6-back-link"
          >
            ← {{ copy.backOverview }}
          </router-link>
          <div
            class="g6-header-meta"
            :title="`${sourcesOnlineCount}/${sourcesTotalCount} ${copy.sourcesOnlineUnit} · ${liveFeed.length} ${copy.statusValues.liveUnit}${updatedLabel ? ` · ${copy.metaUpdated} ${updatedLabel}` : ''}`"
          >
            <span>{{ sourcesOnlineCount }}/{{ sourcesTotalCount }} {{ copy.sourcesOnlineUnit }}</span>
            <span aria-hidden="true">·</span>
            <span>{{ liveFeed.length }} {{ copy.statusValues.liveUnit }}</span>
            <template v-if="updatedLabel">
              <span aria-hidden="true">·</span>
              <time>{{ payload?.snapshotStale ? copy.cachedSnapshot + " · " : "" }}{{ updatedLabel }}</time>
            </template>
          </div>
          <button
            type="button"
            class="radar-refresh"
            :class="{ 'is-loading': loading }"
            :disabled="loading"
            :aria-label="copy.refreshNow"
            @click="loadRadar(true)"
          >
            <svg viewBox="0 0 18 18" aria-hidden="true">
              <path d="M14.5 6.1A6 6 0 1 0 15 10.2M14.5 3.5v3.2h-3.2" />
            </svg>
            <span>{{ copy.refreshNow }}</span>
          </button>
        </div>
      </div>

      <nav class="g6-route-pills" :aria-label="copy.overviewKicker">
        <router-link
          :to="buildFixedLocalePath(locale, '/gta6')"
          class="g6-route-pill"
          :class="{ 'is-active': activeSection === 'overview' }"
        >
          {{ copy.sectionMeta.overview.label }}
        </router-link>
        <router-link
          v-for="slug in sectionSlugs"
          :key="slug"
          :to="buildFixedLocalePath(locale, `/gta6/${slug}`)"
          class="g6-route-pill"
          :class="{ 'is-active': activeSection === slug }"
        >
          {{ copy.sectionMeta[slug].label }}
        </router-link>
      </nav>
    </header>

    <!-- OVERVIEW HUB (/gta6) -->
    <template v-if="activeSection === 'overview'">
      <!-- Compact 4-Card Telemetry Snapshot -->
      <section class="g6-kpi-grid" :aria-label="copy.statusBannerTitle">
        <article class="g6-kpi-card">
          <div class="g6-kpi-surface" aria-hidden="true"><div class="g6-kpi-hairline is-cyan" /></div>
          <span class="g6-kpi-label">{{ copy.statusLabels.patch }}</span>
          <strong class="g6-kpi-val">{{ copy.statusValues.patchValue }}</strong>
          <p class="g6-kpi-sub">{{ copy.statusValues.patchSub }}</p>
        </article>
        <article class="g6-kpi-card">
          <div class="g6-kpi-surface" aria-hidden="true"><div class="g6-kpi-hairline is-amber" /></div>
          <span class="g6-kpi-label">{{ copy.statusLabels.pcOfficial }}</span>
          <strong class="g6-kpi-val">{{ copy.statusValues.pcUnannounced }}</strong>
          <p class="g6-kpi-sub">{{ copy.statusValues.pcSub }}</p>
        </article>
        <article class="g6-kpi-card">
          <div class="g6-kpi-surface" aria-hidden="true"><div class="g6-kpi-hairline is-rose" /></div>
          <span class="g6-kpi-label">{{ copy.statusLabels.pcCommunity }}</span>
          <strong class="g6-kpi-val is-warn-ink">{{ copy.statusValues.pcCommunityVal }}</strong>
          <p class="g6-kpi-sub">{{ copy.statusValues.pcCommunitySub }}</p>
        </article>
        <article class="g6-kpi-card">
          <div class="g6-kpi-surface" aria-hidden="true"><div class="g6-kpi-hairline is-violet" /></div>
          <span class="g6-kpi-label">{{ copy.statusLabels.livePulse }}</span>
          <strong class="g6-kpi-val">{{ liveFeed.length }} {{ copy.statusValues.liveUnit }}</strong>
          <p class="g6-kpi-sub">{{ copy.statusValues.liveSub }}</p>
        </article>
      </section>

      <!-- CORE WORKSPACE: Left Cross-Network News & Buzz | Right PC Port Teams & Launchers -->
      <div class="g6-overview-split">
        <!-- Live Feed + Official Bulletins with Quick Tabs & Real Logos -->
        <section class="g6-card" :aria-label="copy.feedSectionTitle">
          <header class="g6-card__head g6-card__head--between">
            <h2>{{ copy.feedSectionTitle }}</h2>
            <router-link :to="buildFixedLocalePath(locale, '/gta6/topics')" class="g6-ext-link">
              {{ copy.viewAllTopics }} ↗
            </router-link>
          </header>

          <div class="g6-tag-pills" role="group">
            <button
              v-for="tagKey in ['all', 'official', 'pc-port', 'fps-unlock', 'guides', 'safety']"
              :key="tagKey"
              type="button"
              class="g6-filter-pill"
              :class="{ 'is-active': overviewTag === tagKey }"
              @click="overviewTag = tagKey"
            >
              {{ copy.tagLabels[tagKey] }}
            </button>
          </div>

          <div v-if="overviewFeed.length" class="g6-feed-list">
            <a
              v-for="(item, idx) in overviewFeed"
              :key="item.id"
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              class="g6-feed-row"
              @click="openGtaFeedItem($event, item, overviewFeed, idx)"
            >
              <Gta6BrandMark
                v-if="item.source === 'rockstar' || item.source === 'milestone'"
                :brand="item.source === 'rockstar' ? 'rockstar' : 'tracker'"
                :size="16"
              />
              <img
                v-else
                :src="getSourceLogo(item.source)"
                alt=""
                class="g6-src-logo"
                loading="lazy"
                @error="applySourceLogoFallbackOnce"
              />
              <span class="g6-src-name">{{ item.sourceLabel }}</span>
              <span class="g6-tag-chip" :class="`is-${item.tag}`">{{ copy.tagLabels[item.tag] || item.tag }}</span>
              <span class="g6-feed-title">{{ item.title }}</span>
              <span v-if="item.hot" class="g6-hot-val">{{ item.hot }}</span>
            </a>
          </div>
          <p v-else class="g6-empty">{{ copy.noFeedItems }}</p>
        </section>

        <!-- Furthest Along Open-Source PC Ports (Top 5) -->
        <section class="g6-card" :aria-label="copy.pcTopProgressTitle">
          <header class="g6-card__head g6-card__head--between g6-card__head--nowrap">
            <div class="g6-title-with-tip">
              <h2>{{ copy.pcTopProgressTitle }}</h2>
              <span
                class="g6-info-tip"
                tabindex="0"
                role="note"
                :aria-label="copy.pcTopProgressSub"
                :title="copy.pcTopProgressSub"
              >
                <span class="g6-info-tip__icon" aria-hidden="true">?</span>
                <span class="g6-info-tip__bubble" role="tooltip">{{ copy.pcTopProgressSub }}</span>
              </span>
            </div>
            <router-link :to="buildFixedLocalePath(locale, '/gta6/pc-port')" class="g6-ext-link">
              {{ copy.pcFullTrackerLink }} ↗
            </router-link>
          </header>

          <div class="g6-no-playable-bar">
            <span class="g6-dot-amber" aria-hidden="true" />
            <span>{{ copy.pcNoPlayableNotice }}</span>
          </div>

          <div class="g6-pc-compact">
            <article v-for="(item, idx) in topProgressProjects" :key="item.id" class="g6-subcard">
              <div class="g6-subcard__top">
                <span class="g6-entity-id-inline">
                  <span class="g6-rank-num">#{{ idx + 1 }}</span>
                  <Gta6BrandMark brand="github" :size="16" />
                  <strong>{{ item.name }}</strong>
                  <span v-if="item.isActive24h" class="g6-active-dot" :title="copy.trackerActive24h" />
                </span>
                <span class="g6-badge is-safe">{{ stageLabelOf(item.stage) }} ({{ item.stage }}/6)</span>
              </div>

              <div class="g6-rail" :aria-label="`${item.stage}/6`">
                <span v-for="n in 6" :key="n" class="g6-rail__seg" :class="{ 'is-on': n <= item.stage }" />
              </div>

              <div class="g6-pc-meta-row">
                <a
                  :href="item.repoUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="g6-build-chip g6-repo-link"
                >
                  {{ item.repo }} ↗
                </a>
                <span class="g6-star-chip">★ {{ formatStarsCount(item.stars) }}</span>
                <span v-if="item.pushedAt" class="g6-age-chip">{{ formatRelativeAge(item.pushedAt, locale) }}</span>
              </div>
              <p class="g6-subcard__body">{{ item.fps }} · {{ item.hw }}</p>
            </article>
          </div>
        </section>
      </div>

      <!-- COMPACT CATEGORIZED QUICK URL DIRECTORY -->
      <section class="g6-card" :aria-label="copy.quickPortalsTitle">
        <header class="g6-card__head g6-card__head--between">
          <h2>{{ copy.quickPortalsTitle }}</h2>
          <router-link :to="buildFixedLocalePath(locale, '/gta6/directory')" class="g6-ext-link">
            {{ copy.sectionMeta.directory.label }} ↗
          </router-link>
        </header>

        <div class="g6-overview-dir-grid">
          <div v-for="col in overviewDirectoryColumns" :key="col.id" class="g6-dir-col">
            <div class="g6-dir-col__head">{{ col.title }}</div>
            <div class="g6-dir-col__list">
              <a
                v-for="link in col.links"
                :key="link.name"
                :href="link.url"
                target="_blank"
                rel="noopener noreferrer"
                class="g6-dir-row"
                :title="link.desc ? `${link.name} — ${link.desc}` : link.name"
                @click="openGtaDirLink($event, link)"
              >
                <span class="g6-dir-row__main">
                  <img
                    v-if="link.sourceLogo"
                    :src="getSourceLogo(link.sourceLogo)"
                    alt=""
                    class="g6-src-logo"
                    loading="lazy"
                    @error="applySourceLogoFallbackOnce"
                  />
                  <Gta6BrandMark v-else :brand="link.brand || 'wiki'" :size="18" />
                  <span class="g6-dir-row__name">{{ link.name }}</span>
                </span>
                <span class="g6-dir-row__tag">{{ link.tag || '↗' }}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- TOPICS SUBVIEW (/gta6/topics) -->
    <template v-else-if="activeSection === 'topics'">
      <section class="g6-card" :aria-label="copy.feedSectionTitle">
        <header class="g6-card__head">
          <h2>{{ copy.feedSectionTitle }}</h2>
          <p class="g6-card__sub">{{ copy.feedSectionSub }}</p>
        </header>

        <div class="g6-toolbar">
          <div class="g6-tag-pills" role="group">
            <button
              v-for="tagKey in ['all', 'official', 'pc-port', 'fps-unlock', 'guides', 'safety', 'general']"
              :key="tagKey"
              type="button"
              class="g6-filter-pill"
              :class="{ 'is-active': selectedTag === tagKey }"
              @click="selectedTag = tagKey"
            >
              {{ copy.tagLabels[tagKey] }}
            </button>
          </div>
          <div class="g6-toolbar-right">
            <button
              v-if="searchQuery"
              type="button"
              class="g6-active-search-chip"
              @click="clearHeaderSearch"
            >
              <span>{{ copy.searchActivePrefix }}: "{{ searchQuery }}"</span>
              <span aria-hidden="true">×</span>
            </button>
            <select v-model="selectedGroup" class="g6-select" :aria-label="copy.groupLabels.all">
              <option value="all">{{ copy.groupLabels.all }}</option>
              <option v-for="gKey in ['official', 'social', 'news', 'tech', 'game']" :key="gKey" :value="gKey">
                {{ copy.groupLabels[gKey] }}
              </option>
            </select>
            <select v-model="selectedSource" class="g6-select" :aria-label="copy.sourceAll">
              <option value="all">{{ copy.sourceAll }}</option>
              <option v-for="src in availableSources" :key="src.id" :value="src.id">
                {{ src.label }} ({{ src.count }})
              </option>
            </select>
            <select v-model="feedSort" class="g6-select">
              <option value="hot">{{ copy.sortHot }}</option>
              <option value="newest">{{ copy.sortNewest }}</option>
            </select>
          </div>
        </div>

        <div v-if="filteredFeed.length" class="g6-feed-list">
          <a
            v-for="(item, idx) in filteredFeed"
            :key="item.id"
            :href="item.url"
            target="_blank"
            rel="noopener noreferrer"
            class="g6-feed-row"
            @click="openGtaFeedItem($event, item, filteredFeed, idx)"
          >
            <Gta6BrandMark
              v-if="item.source === 'rockstar' || item.source === 'milestone'"
              :brand="item.source === 'rockstar' ? 'rockstar' : 'tracker'"
              :size="16"
            />
            <img
              v-else
              :src="getSourceLogo(item.source)"
              alt=""
              class="g6-src-logo"
              loading="lazy"
              @error="applySourceLogoFallbackOnce"
            />
            <span class="g6-src-name">{{ item.sourceLabel }}</span>
            <span class="g6-tag-chip" :class="`is-${item.tag}`">{{ copy.tagLabels[item.tag] || item.tag }}</span>
            <span class="g6-feed-title">{{ item.title }}</span>
            <span v-if="item.hot" class="g6-hot-val">{{ item.hot }}</span>
          </a>
        </div>
        <p v-else class="g6-empty">{{ copy.noFeedItems }}</p>
      </section>
    </template>

    <!-- PC PORT & FPS UNLOCK SUBVIEWS -->
    <Gta6PcFpsPanel
      v-else-if="activeSection === 'pc-port' || activeSection === 'fps-unlock'"
      :section="activeSection"
      :copy="copy"
      :curated="curated"
      :port-tracker="payload?.portTracker || null"
      :locale="locale"
      :is-dark="isDark"
    />

    <!-- GUIDES & DIRECTORY SUBVIEWS -->
    <Gta6GuidesDirectoryPanel
      v-else
      :section="activeSection"
      :copy="copy"
      :curated="curated"
      :is-dark="isDark"
    />

    <!-- QUIET COMPACT POLICY FOOTER (no bulky top banner) -->
    <p class="g6-policy-foot">
      <strong>{{ copy.safetyAlertTitle }}：</strong>{{ copy.safetyAlertBody }}
    </p>
  </section>
</template>

<script setup>
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { mainStore } from "@/store";
import { buildFixedLocalePath, getLocaleFromRoute } from "@/utils/locale";
import { DATA_REFRESH_EVENT } from "@/utils/dataRefresh";
import { readSessionSnapshot, writeSessionSnapshot } from "@/utils/sessionSnapshotCache.mjs";
import { useContextSearch } from "@/composables/useContextSearch";
import { useItemMockupTrigger } from "@/composables/useItemMockupTrigger";
import { getSourceLogo, applySourceLogoFallbackOnce } from "@/utils/sourceLogos";
import { GTA6_SECTION_SLUGS, getGta6UiCopy } from "@/config/gta6-radar-i18n.mjs";
import { getGta6CuratedSections, getOfficialGta6FeedBulletins } from "@/config/gta6-radar-data.mjs";
import { filterAndSortPortProjects, filterGta6Feed, formatRelativeAge } from "@/utils/gta6RadarTools.mjs";
import Gta6BrandMark from "@/components/Gta6BrandMark.vue";
import Gta6PcFpsPanel from "@/components/Gta6PcFpsPanel.vue";
import Gta6GuidesDirectoryPanel from "@/components/Gta6GuidesDirectoryPanel.vue";

const { openItemMockup } = useItemMockupTrigger();

const openGtaFeedItem = (event, item, list, idx) => {
  openItemMockup({
    event,
    item,
    items: list,
    activeIndex: idx,
    getSourceName: (entry) => entry?.source || "games",
    getSourceLabel: (entry) => entry?.sourceLabel || "GTA 6",
    getFallbackUrl: (entry) => entry?.url || "",
    category: "games",
    extraMeta: { surface: "gta6-radar" },
  });
};

const openGtaDirLink = (event, link) => {
  if (!link?.url) return;
  openItemMockup({
    event,
    item: { title: link.name, desc: link.desc || "", url: link.url },
    items: [{ title: link.name, desc: link.desc || "", url: link.url }],
    activeIndex: 0,
    sourceName: link.sourceLogo || "games",
    sourceLabel: link.name || "GTA 6",
    getFallbackUrl: () => link.url,
    category: "games",
    extraMeta: { surface: "gta6-directory" },
  });
};

const store = mainStore();
const route = useRoute();
const router = useRouter();
const searchQuery = useContextSearch(route, router);

const isDark = computed(() => store.siteTheme === "dark");
const locale = computed(() => getLocaleFromRoute(route));
const copy = computed(() => getGta6UiCopy(locale.value));
const sectionSlugs = GTA6_SECTION_SLUGS;

const activeSection = computed(() => {
  const raw = String(route.params?.sectionSlug || "").trim().toLowerCase();
  return sectionSlugs.includes(raw) ? raw : "overview";
});

const pageTitle = computed(() =>
  activeSection.value === "overview"
    ? copy.value.heroTitle
    : copy.value.sectionMeta[activeSection.value]?.label || copy.value.heroTitle,
);

const pageSubtitle = computed(() =>
  activeSection.value === "overview"
    ? copy.value.heroSubtitle
    : copy.value.sectionMeta[activeSection.value]?.subtitle || copy.value.heroSubtitle,
);

const loading = ref(false);
const payload = ref(null);
const curated = computed(() => payload.value?.sections || getGta6CuratedSections(locale.value));
const liveFeed = computed(() =>
  Array.isArray(payload.value?.feed) && payload.value.feed.length
    ? payload.value.feed
    : getOfficialGta6FeedBulletins(locale.value),
);

const sourcesTotalCount = computed(() =>
  Array.isArray(payload.value?.sourcesChecked) ? payload.value.sourcesChecked.length : 28,
);
const sourcesOnlineCount = computed(() =>
  Number.isFinite(payload.value?.sourcesHealthy) ? payload.value.sourcesHealthy : sourcesTotalCount.value,
);

const updatedLabel = computed(() => {
  const ts = payload.value?.generatedAt;
  if (!ts) return "";
  try {
    return new Intl.DateTimeFormat(locale.value === "en" ? "en-US" : "zh-CN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date(ts));
  } catch {
    return "";
  }
});

const overviewTag = ref("all");
const selectedTag = ref("all");
const selectedGroup = ref("all");
const selectedSource = ref("all");
const feedSort = ref("hot");

const clearHeaderSearch = () => {
  searchQuery.value = "";
};

const availableSources = computed(() => {
  const counts = new Map();
  liveFeed.value.forEach((item) => {
    if (!item.source) return;
    const prev = counts.get(item.source) || { id: item.source, label: item.sourceLabel || item.source, count: 0 };
    prev.count += 1;
    counts.set(item.source, prev);
  });
  return [...counts.values()];
});

const filteredFeed = computed(() =>
  filterGta6Feed(liveFeed.value, {
    tag: selectedTag.value,
    group: selectedGroup.value,
    source: selectedSource.value,
    query: searchQuery.value,
    sort: feedSort.value,
  }),
);

const overviewFeed = computed(() =>
  filterGta6Feed(liveFeed.value, { tag: overviewTag.value, sort: "hot" }).slice(0, 10),
);

const topProgressProjects = computed(() => {
  const baseline = curated.value.portTrackerProjects || [];
  const liveRepos = payload.value?.portTracker?.repos || {};
  const merged = baseline.map((item) => {
    const live = liveRepos[String(item.repo || "").toLowerCase()];
    return {
      ...item,
      stars: live?.stars ?? item.snapStars ?? 0,
      forks: live?.forks ?? item.snapForks ?? 0,
      pushedAt: live?.pushedAt || "",
      isActive24h: Boolean(live?.isActive24h),
      removed: live?.removed !== undefined ? Boolean(live.removed) : Boolean(item.removed),
    };
  });
  return filterAndSortPortProjects(merged, { sort: "stage" })
    .filter((item) => !item.removed)
    .slice(0, 5);
});

const stageLabelOf = (stageNum) => {
  const stageDef = (curated.value.portStages || []).find((s) => s.stage === stageNum);
  return stageDef?.label || `Stage ${stageNum}`;
};

const formatStarsCount = (n) => {
  const num = Number(n || 0);
  if (!Number.isFinite(num)) return "0";
  return num >= 1000 ? `${(num / 1000).toFixed(1)}k` : String(num);
};

const overviewDirectoryColumns = computed(() => {
  const groups = curated.value.directoryGroups || [];
  const maps = curated.value.interactiveMaps || [];
  const official = groups.find((g) => g.id === "official");
  const pcHubs = groups.find((g) => g.id === "pc-port-hubs");
  const cnLinks = groups.find((g) => g.id === "chinese")?.links || [];
  const globalLinks = groups.find((g) => g.id === "global-guides")?.links || [];
  const communityLinks = [cnLinks[0], cnLinks[1], cnLinks[4], globalLinks[0]].filter(Boolean);

  return [
    {
      id: "official",
      title: official?.title || "Rockstar",
      links: (official?.links || []).slice(0, 4),
    },
    {
      id: "pc-port-hubs",
      title: pcHubs?.title || "PC Trackers",
      links: (pcHubs?.links || []).slice(0, 4),
    },
    {
      id: "interactive-maps",
      title: copy.value.directoryMapsGroup,
      links: maps.slice(0, 4).map((m) => ({
        name: m.name,
        brand: m.brand || "wiki",
        url: m.url,
        desc: m.scope,
        tag: "Map",
      })),
    },
    {
      id: "community-guides",
      title: copy.value.directoryCommunityGroup,
      links: communityLinks,
    },
  ].filter((col) => col.links.length > 0);
});

let activeAbort = null;

async function loadRadar(force = false, targetLocale = locale.value) {
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
  const snapshotKey = `wuaihot-radar-snapshot-v1:gta6:${targetLocale}`;
  if (!force && !payload.value) {
    const cached = readSessionSnapshot(snapshotKey, {
      validate: (d) => Array.isArray(d?.feed),
    });
    if (cached) payload.value = cached;
  }
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  activeAbort = controller;
  loading.value = true;
  try {
    const qs = new URLSearchParams({ locale: targetLocale });
    if (force) qs.set("cache", "false");
    const response = await fetch(`/api/gta6-radar?${qs.toString()}`, {
      signal: controller ? controller.signal : undefined,
    });
    if (!response.ok) throw Error(`http_${response.status}`);
    const data = await response.json();
    if (controller && controller.signal.aborted) return;
    payload.value = data;
    writeSessionSnapshot(snapshotKey, data);
  } catch (err) {
    if (err?.name === "AbortError") return;
  } finally {
    if (activeAbort === controller) {
      activeAbort = null;
      loading.value = false;
    }
  }
}

function handleGlobalDataRefresh(event) {
  loadRadar(event?.detail?.force !== false, locale.value);
}

watch(locale, (nextLocale, prevLocale) => {
  if (nextLocale && nextLocale !== prevLocale) {
    loadRadar(false, nextLocale);
  }
});

onMounted(() => {
  loadRadar(false);
  window.addEventListener(DATA_REFRESH_EVENT, handleGlobalDataRefresh);
});

onActivated(() => {
  window.removeEventListener(DATA_REFRESH_EVENT, handleGlobalDataRefresh);
  window.addEventListener(DATA_REFRESH_EVENT, handleGlobalDataRefresh);
});

onDeactivated(() => {
  window.removeEventListener(DATA_REFRESH_EVENT, handleGlobalDataRefresh);
});

onBeforeUnmount(() => {
  window.removeEventListener(DATA_REFRESH_EVENT, handleGlobalDataRefresh);
  if (activeAbort) activeAbort.abort();
});
</script>

<style scoped>
.gta6-radar {
  --g6-surface: #ffffff;
  --g6-well: #f8fafc;
  --g6-border: rgba(15, 23, 42, 0.1);
  --g6-text: #0f172a;
  --g6-muted: #64748b;
  --g6-accent: #7c3aed;
  --g6-accent-strong: #6d28d9;
  --g6-accent-fill: #7c3aed;
  --g6-accent-soft: rgba(124, 58, 237, 0.1);
  --g6-accent-gradient: linear-gradient(90deg, #7c3aed, #db2777);
  --g6-mono-filter: none;
  width: 100%;
  max-width: 100%;
  margin: 0;
  padding: 0 0 24px;
  display: flex;
  flex-direction: column;
  align-content: start;
  gap: 14px;
  min-width: 0;
  color: var(--g6-text);
}

.gta6-radar.is-dark {
  --g6-surface: #18181c;
  --g6-well: #222228;
  --g6-border: rgba(255, 255, 255, 0.12);
  --g6-text: #f3f4f6;
  --g6-muted: #a1a1aa;
  --g6-accent: #a78bfa;
  --g6-accent-strong: #c4b5fd;
  --g6-accent-fill: #7c3aed;
  --g6-accent-soft: rgba(167, 139, 250, 0.16);
  --g6-accent-gradient: linear-gradient(90deg, #8b5cf6, #ec4899);
  --g6-mono-filter: invert(1);
}

.g6-header {
  background: radial-gradient(620px 180px at 6% 0%, rgba(124, 58, 237, 0.08), transparent 72%), var(--g6-surface);
  border: 1px solid var(--g6-border);
  border-radius: 16px;
  padding: 14px 18px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  align-content: start;
  gap: 10px 16px;
}

.g6-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.g6-brand__copy {
  display: grid;
  gap: 3px;
  min-width: 0;
}

.g6-brand__copy h1 {
  margin: 0;
  font-size: clamp(20px, 1.8vw, 24px);
  font-weight: 800;
  line-height: 1.25;
}

.g6-hero__sub {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.45;
  color: var(--g6-muted);
}

.g6-header-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 8px;
  min-width: 0;
}

.g6-header-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}

.g6-header-meta {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  color: var(--g6-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.g6-back-link {
  display: inline-flex;
  align-items: center;
  height: 30px;
  padding: 0 10px;
  border-radius: 8px;
  border: 1px solid var(--g6-border);
  background: var(--g6-well);
  color: var(--g6-text);
  font-size: 12px;
  font-weight: 600;
  text-decoration: none;
}

.g6-back-link:hover {
  border-color: var(--g6-accent);
}

/* Harmonized directly with AiTopic.vue .radar-refresh */
.radar-refresh {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 30px;
  padding: 0 11px;
  border: 1px solid rgba(124, 58, 237, 0.28);
  border-radius: 8px;
  background: rgba(124, 58, 237, 0.07);
  color: var(--g6-accent);
  font: inherit;
  font-size: 12px;
  font-weight: 680;
  cursor: pointer;
}

.radar-refresh:disabled {
  cursor: wait;
  opacity: 0.65;
}

.radar-refresh svg {
  width: 14px;
  height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.radar-refresh.is-loading svg {
  animation: g6-refresh-spin 0.8s linear infinite;
}

@keyframes g6-refresh-spin {
  to {
    transform: rotate(360deg);
  }
}

.g6-route-pills {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  align-content: start;
  flex-wrap: wrap;
  gap: 8px;
  padding-top: 10px;
  border-top: 1px solid var(--g6-border);
}

.g6-route-pill {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  height: 32px;
  line-height: 1;
  padding: 0 13px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  color: var(--g6-muted);
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  white-space: nowrap;
  transition: border-color 0.15s ease, color 0.15s ease;
}

.g6-route-pill:hover {
  color: var(--g6-text);
  border-color: var(--g6-accent);
}

.g6-route-pill.is-active {
  color: #fff;
  background: var(--g6-accent-fill);
  border-color: var(--g6-accent-fill);
}

.g6-kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.g6-kpi-card {
  position: relative;
  min-width: 0;
  background: var(--g6-surface);
  border: 1px solid var(--g6-border);
  border-radius: 14px;
  padding: 13px 14px 12px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 4px;
}

.g6-kpi-surface {
  position: absolute;
  inset: 0;
  border-radius: 13px;
  overflow: hidden;
  pointer-events: none;
}

.g6-kpi-hairline {
  height: 3px;
  width: 100%;
}

.g6-kpi-hairline.is-cyan { background: #7c3aed; }
.g6-kpi-hairline.is-violet { background: #db2777; }
.g6-kpi-hairline.is-amber { background: #d97706; }
.g6-kpi-hairline.is-rose { background: #e11d48; }

.g6-kpi-label {
  font-size: 11.5px;
  color: var(--g6-muted);
}

.g6-kpi-val {
  font-size: 15px;
  font-weight: 800;
  color: var(--g6-text);
}

.g6-kpi-val.is-warn-ink {
  color: #be123c;
}

.gta6-radar.is-dark .g6-kpi-val.is-warn-ink {
  color: #fb7185;
}

.g6-kpi-sub {
  margin: 0;
  font-size: 11.5px;
  line-height: 1.4;
  color: var(--g6-muted);
}

.g6-overview-split {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.g6-card {
  min-width: 0;
  background: var(--g6-surface);
  border: 1px solid var(--g6-border);
  border-radius: 14px;
  padding: 18px 20px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 12px;
}

.g6-card__head {
  min-width: 0;
  display: grid;
  gap: 4px;
}

.g6-card__head--between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.g6-card__head--nowrap {
  flex-wrap: nowrap;
}

.g6-title-with-tip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.g6-title-with-tip h2 {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.g6-info-tip {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  outline: none;
}

.g6-info-tip__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 17px;
  height: 17px;
  border-radius: 999px;
  border: 1px solid var(--g6-border);
  background: var(--g6-well);
  color: var(--g6-muted);
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
  cursor: help;
  transition: border-color 0.14s ease, color 0.14s ease, background-color 0.14s ease;
}

.g6-info-tip:hover .g6-info-tip__icon,
.g6-info-tip:focus-visible .g6-info-tip__icon {
  border-color: var(--g6-accent);
  color: var(--g6-accent);
  background: var(--g6-accent-soft);
}

.g6-info-tip__bubble {
  position: absolute;
  top: calc(100% + 7px);
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: 260px;
  padding: 8px 10px;
  border-radius: 9px;
  background: #0f172a;
  color: #f8fafc;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.45;
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.24);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  z-index: 30;
  transition: opacity 0.14s ease, visibility 0.14s ease;
}

.gta6-radar.is-dark .g6-info-tip__bubble {
  background: #27272a;
  color: #f4f4f5;
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.g6-info-tip:hover .g6-info-tip__bubble,
.g6-info-tip:focus-visible .g6-info-tip__bubble {
  opacity: 1;
  visibility: visible;
}

.g6-card__head h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
}

.g6-card__sub {
  margin: 0;
  font-size: 12.5px;
  color: var(--g6-muted);
}

.g6-ext-link {
  flex: 0 0 auto;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--g6-accent);
  text-decoration: none;
  white-space: nowrap;
}

.g6-ext-link:hover {
  color: var(--g6-accent-strong);
  text-decoration: underline;
}

.g6-ext-link--sm {
  font-size: 11.5px;
}

.g6-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.g6-tag-pills {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.g6-filter-pill {
  flex: 0 0 auto;
  border: 1px solid var(--g6-border);
  background: var(--g6-well);
  color: var(--g6-muted);
  border-radius: 999px;
  padding: 5px 11px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.g6-filter-pill.is-active {
  background: var(--g6-accent-fill);
  border-color: var(--g6-accent-fill);
  color: #fff;
}

.g6-toolbar-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.g6-active-search-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(124, 58, 237, 0.35);
  background: rgba(124, 58, 237, 0.08);
  color: var(--g6-accent);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.g6-select {
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--g6-border);
  background: var(--g6-well);
  color: var(--g6-text);
  font: inherit;
  font-size: 12.5px;
}

.g6-feed-list,
.g6-pc-compact {
  min-width: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}

.g6-feed-row {
  min-width: 0;
  max-width: 100%;
  box-sizing: border-box;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 11px;
  border-radius: 10px;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  text-decoration: none;
  color: var(--g6-text);
  font-size: 13px;
}

.g6-feed-row:hover {
  border-color: var(--g6-accent);
}

.g6-src-logo {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  object-fit: contain;
  flex: 0 0 auto;
}

.g6-src-name {
  flex: 0 0 auto;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--g6-muted);
  white-space: nowrap;
}

.g6-tag-chip,
.g6-build-chip {
  flex: 0 0 auto;
  font-size: 11px;
  padding: 2px 7px;
  border-radius: 999px;
  border: 1px solid var(--g6-border);
  background: var(--g6-surface);
  color: var(--g6-muted);
  white-space: nowrap;
}

.g6-tag-chip.is-official {
  color: var(--g6-accent);
  border-color: rgba(124, 58, 237, 0.3);
  background: var(--g6-accent-soft);
}

.g6-tag-chip.is-safety {
  color: #be123c;
  border-color: rgba(244, 63, 94, 0.3);
}

.gta6-radar.is-dark .g6-tag-chip.is-safety {
  color: #fb7185;
}

.g6-feed-title {
  flex: 1 1 0%;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.g6-hot-val {
  flex: 0 0 auto;
  font-size: 11.5px;
  color: var(--g6-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.g6-subcard {
  min-width: 0;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  border-radius: 10px;
  padding: 11px 12px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
}

.g6-subcard__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 13px;
}

.g6-entity-id-inline {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.g6-pc-meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.g6-stage-txt {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--g6-accent);
}

.g6-badge {
  flex: 0 0 auto;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid var(--g6-border);
  white-space: nowrap;
}

.g6-badge.is-safe { color: #047857; background: rgba(16, 185, 129, 0.12); }
.g6-badge.is-caution { color: #b45309; background: rgba(245, 158, 11, 0.12); }
.g6-badge.is-dmca,
.g6-badge.is-warning { color: #be123c; background: rgba(244, 63, 94, 0.12); }

.gta6-radar.is-dark .g6-badge.is-safe { color: #34d399; }
.gta6-radar.is-dark .g6-badge.is-caution { color: #fbbf24; }
.gta6-radar.is-dark .g6-badge.is-dmca,
.gta6-radar.is-dark .g6-badge.is-warning { color: #fb7185; }

.g6-subcard__body,
.g6-empty {
  margin: 0;
  font-size: 12px;
  line-height: 1.5;
  color: var(--g6-muted);
}

.g6-no-playable-bar {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(245, 158, 11, 0.1);
  border: 1px solid rgba(245, 158, 11, 0.25);
  font-size: 12px;
  font-weight: 600;
  color: var(--g6-text);
}

.g6-dot-amber {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #f59e0b;
  flex: 0 0 auto;
}

.g6-rank-num {
  font-size: 11px;
  font-weight: 700;
  color: var(--g6-muted);
  font-variant-numeric: tabular-nums;
}

.g6-active-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #10b981;
  flex: 0 0 auto;
}

.g6-rail {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 4px;
}

.g6-rail__seg {
  height: 5px;
  border-radius: 999px;
  background: var(--g6-border);
}

.g6-rail__seg.is-on {
  background: var(--g6-accent-gradient);
}

.g6-repo-link {
  text-decoration: none;
  color: var(--g6-accent);
}

.g6-repo-link:hover {
  color: var(--g6-accent-strong);
  border-color: var(--g6-accent);
  text-decoration: underline;
}

.g6-star-chip,
.g6-age-chip {
  font-size: 11px;
  font-weight: 600;
  color: var(--g6-muted);
  font-variant-numeric: tabular-nums;
}

.g6-overview-dir-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.g6-dir-col {
  min-width: 0;
  background: var(--g6-well);
  border: 1px solid var(--g6-border);
  border-radius: 10px;
  padding: 10px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-content: start;
  gap: 6px;
}

.g6-dir-col__head {
  font-size: 11.5px;
  font-weight: 700;
  color: var(--g6-accent);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-bottom: 4px;
  border-bottom: 1px solid var(--g6-border);
}

.g6-dir-col__list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}

.g6-dir-row {
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 7px;
  border-radius: 7px;
  border: 1px solid transparent;
  background: var(--g6-surface);
  color: var(--g6-text);
  text-decoration: none;
  font-size: 12px;
  transition: border-color 0.14s ease, color 0.14s ease;
}

.g6-dir-row:hover {
  border-color: var(--g6-accent);
  color: var(--g6-accent);
}

.g6-dir-row__main {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.g6-dir-row__name {
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.g6-dir-row__tag {
  flex: 0 0 auto;
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 999px;
  border: 1px solid var(--g6-border);
  color: var(--g6-muted);
  white-space: nowrap;
}

.g6-policy-foot {
  margin: 0;
  padding: 2px 4px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--g6-muted);
  opacity: 0.88;
}

@media (max-width: 1100px) {
  .g6-kpi-grid,
  .g6-overview-dir-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 820px) {
  .gta6-radar {
    padding: 0 0 20px;
  }
  .g6-info-tip__bubble {
    left: auto;
    right: -8px;
    transform: none;
  }
  .g6-header {
    grid-template-columns: minmax(0, 1fr);
  }
  .g6-header-right {
    align-items: flex-start;
  }
  .g6-header-actions {
    justify-content: flex-start;
  }
  .g6-kpi-grid,
  .g6-overview-dir-grid,
  .g6-overview-split {
    grid-template-columns: 1fr;
  }
  .g6-feed-row {
    flex-wrap: wrap;
  }
  .g6-feed-title {
    flex-basis: 100%;
    white-space: normal;
  }
}
</style>
