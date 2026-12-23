<template>
  <section class="agg-home-hub" :aria-label="copy.hubAria">
    <header class="hub-bar">
      <div class="hub-bar__title">
        <span class="hub-live-dot" aria-hidden="true" />
        <strong>{{ copy.title }}</strong>
        <span class="hub-bar__sub">{{ copy.subtitle }}</span>
      </div>
      <div class="hub-bar__controls">
        <div class="hub-mode-switch" role="group" :aria-label="copy.modeAria">
          <button
            v-for="opt in modeOptions"
            :key="opt.value"
            type="button"
            class="hub-mode-btn"
            :class="{ 'is-active': modelValue === opt.value }"
            :aria-pressed="modelValue === opt.value"
            @click="emit('update:modelValue', opt.value)"
          >{{ opt.label }}</button>
        </div>
        <button
          v-if="modelValue !== 'cards'"
          type="button"
          class="hub-refresh-btn"
          :disabled="loading"
          :aria-label="copy.refresh"
          @click="loadAllPanels(true)"
        >{{ loading ? copy.refreshing : copy.refresh }}</button>
      </div>
    </header>

    <template v-if="modelValue !== 'cards'">
      <nav class="hub-radar-strip" :aria-label="copy.radarsAria">
        <router-link
          v-for="pill in radarPills"
          :key="pill.id"
          :to="pill.to"
          class="hub-radar-pill"
        >
          <span class="hub-radar-tag" :class="pill.tone">{{ pill.tag }}</span>
          <span class="hub-radar-name">{{ pill.label }}</span>
          <span class="hub-radar-arrow" aria-hidden="true">↗</span>
        </router-link>
      </nav>

      <div class="hub-grid">
        <article
          v-for="panel in renderedPanels"
          :key="panel.id"
          class="hub-card"
        >
          <header class="hub-card__head">
            <router-link :to="panel.to" class="hub-card__title">
              <span class="hub-card__badge" :class="panel.tone">{{ panel.badge }}</span>
              <h3>{{ panel.title }}</h3>
            </router-link>
            <router-link :to="panel.to" class="hub-card__more">
              {{ copy.fullBoard }} →
            </router-link>
          </header>

          <div v-if="!panel.items.length && loading" class="hub-card__skeleton">
            <div v-for="n in 5" :key="n" class="hub-skel-row" />
          </div>

          <ol v-else-if="panel.items.length" class="hub-card__list">
            <li
              v-for="(item, idx) in panel.items"
              :key="item.uid"
              class="hub-item"
            >
              <span class="hub-rank" :class="idx < 3 ? `is-top-${idx + 1}` : ''">{{ idx + 1 }}</span>
              <a
                class="hub-link"
                :href="item.url"
                target="_blank"
                rel="noopener noreferrer"
                @click="openHubItem($event, item, panel, idx)"
              >
                <span class="hub-link__title">{{ item.title }}</span>
                <span class="hub-link__meta">
                  <img
                    :src="getSourceLogo(item.source)"
                    :alt="sourceLabel(item.source)"
                    loading="lazy"
                    @error="onLogoError"
                  />
                  <span>{{ sourceLabel(item.source) }}</span>
                  <em v-if="item.sourceCount > 1">{{ item.sourceCount }}{{ copy.resonant }}</em>
                </span>
              </a>
            </li>
          </ol>

          <div v-else class="hub-card__empty">
            <span>{{ copy.empty }}</span>
            <router-link :to="panel.to">{{ copy.openBoard }}</router-link>
          </div>
        </article>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { getHotListsWithFallback } from "@/api";
import { DATA_REFRESH_EVENT } from "@/utils/dataRefresh";
import { buildFixedLocalePath, getLocaleFromRoute, normalizeLocale } from "@/utils/locale";
import { getSourceLabel } from "@/utils/sourceLabels";
import { getSourceLogo, getSourceLogoFallback } from "@/utils/sourceLogos";
import { readSessionSnapshot, writeSessionSnapshot } from "@/utils/sessionSnapshotCache.mjs";
import { useItemMockupTrigger } from "@/composables/useItemMockupTrigger";

const props = defineProps({
  modelValue: { type: String, default: "hybrid" },
});
const emit = defineEmits(["update:modelValue"]);

const route = useRoute();
const locale = computed(() => normalizeLocale(getLocaleFromRoute(route)));
const { openItemMockup } = useItemMockupTrigger();

const COPY = {
  "zh-CN": {
    hubAria: "全站跨平台聚合总览",
    modeAria: "首页视图切换",
    radarsAria: "专题聚合雷达直达",
    title: "全网聚合总览",
    subtitle: "AI · 财经 · 开源 · 安全 · 全球头条 · 游戏史低同屏直览",
    modeHybrid: "聚合+热榜",
    modeAgg: "仅聚合",
    modeCards: "经典墙",
    refresh: "刷新聚合",
    refreshing: "刷新中…",
    fullBoard: "完整榜",
    resonant: "源共振",
    empty: "暂未拉取到数据",
    openBoard: "进入专题 →",
  },
  "zh-TW": {
    hubAria: "全站跨平台聚合總覽",
    modeAria: "首頁檢視切換",
    radarsAria: "專題聚合雷達直達",
    title: "全網聚合總覽",
    subtitle: "AI · 財經 · 開源 · 安全 · 全球頭條 · 遊戲史低同屏直覽",
    modeHybrid: "聚合+熱榜",
    modeAgg: "僅聚合",
    modeCards: "經典牆",
    refresh: "重新整理",
    refreshing: "更新中…",
    fullBoard: "完整榜",
    resonant: "源共振",
    empty: "暫無資料",
    openBoard: "進入專題 →",
  },
  en: {
    hubAria: "Cross-platform aggregated overview",
    modeAria: "Homepage view mode",
    radarsAria: "Aggregated radar hubs",
    title: "Live Aggregated Pulse",
    subtitle: "AI · Markets · Dev & OSS · Security · World Headlines · Game Deals",
    modeHybrid: "Hybrid",
    modeAgg: "Aggregated",
    modeCards: "Classic Wall",
    refresh: "Refresh",
    refreshing: "Updating…",
    fullBoard: "Full hub",
    resonant: " sources",
    empty: "No items loaded yet",
    openBoard: "Open hub →",
  },
  ja: {
    hubAria: "クロスプラットフォーム総合ボード",
    modeAria: "ホーム表示切替",
    radarsAria: "特集レーダー",
    title: "リアルタイム総合パルス",
    subtitle: "AI · 金融 · 開発/OSS · セキュリティ · 世界ニュース · ゲームセール",
    modeHybrid: "総合+一覧",
    modeAgg: "総合のみ",
    modeCards: "カード一覧",
    refresh: "更新",
    refreshing: "更新中…",
    fullBoard: "すべて見る",
    resonant: "ソース",
    empty: "データなし",
    openBoard: "特集を開く →",
  },
  ko: {
    hubAria: "크로스 플랫폼 통합 대시보드",
    modeAria: "홈 보기 모드",
    radarsAria: "통합 레이더 허브",
    title: "실시간 통합 펄스",
    subtitle: "AI · 금융 · 개발/OSS · 보안 · 글로벌 뉴스 · 게임 할인",
    modeHybrid: "통합+카드",
    modeAgg: "통합만",
    modeCards: "클래식 월",
    refresh: "새로고침",
    refreshing: "갱신 중…",
    fullBoard: "전체 보기",
    resonant: "출처",
    empty: "데이터 없음",
    openBoard: "허브 열기 →",
  },
};
const copy = computed(() => COPY[locale.value] || COPY["zh-CN"]);

const modeOptions = computed(() => [
  { value: "hybrid", label: copy.value.modeHybrid },
  { value: "aggregated", label: copy.value.modeAgg },
  { value: "cards", label: copy.value.modeCards },
]);

const PANEL_SPECS = [
  {
    id: "ai-hub",
    routePath: "/topic/ai",
    category: "ai",
    tone: "is-red",
    badge: { "zh-CN": "AI 雷达", en: "AI Hub" },
    title: { "zh-CN": "全球 AI 模型榜与一手动态", "zh-TW": "全球 AI 模型榜與一手動態", en: "AI Models & Official Updates", ja: "AI モデル & 公式速報", ko: "AI 모델 & 공식 속보" },
    sources: ["ai-official-intake", "ai-model-board", "openai"],
  },
  {
    id: "finance-pulse",
    routePath: "/topic/finance-pulse",
    category: "finance",
    tone: "is-amber",
    badge: { "zh-CN": "7×24 财经", en: "Markets" },
    title: { "zh-CN": "全球财经快讯与股指脉冲", "zh-TW": "全球財經快訊與股指脈衝", en: "Markets & 24/7 Finance Wires", ja: "金融速報 & 市場パルス", ko: "글로벌 금융 속보 & 증시" },
    sources: ["cls", "jin10", "wallstreetcn"],
  },
  {
    id: "dev-radar",
    routePath: "/topic/dev-radar",
    category: "tech",
    tone: "is-blue",
    badge: { "zh-CN": "开源开发", en: "Dev & OSS" },
    title: { "zh-CN": "开发者与开源趋势雷达", "zh-TW": "開發者與開源趨勢雷達", en: "Developer & Open Source Radar", ja: "開発者・OSS トレンド", ko: "개발자 & 오픈소스 레이더" },
    sources: ["github", "hackernews", "producthunt"],
  },
  {
    id: "security-radar",
    routePath: "/topic/security-radar",
    category: "tech",
    tone: "is-red",
    badge: { "zh-CN": "安全漏洞", en: "SecOps" },
    title: { "zh-CN": "网络安全与漏洞情报雷达", "zh-TW": "網路安全與漏洞情報雷達", en: "Security & Vulnerability Radar", ja: "セキュリティ & 脆弱性情報", ko: "보안 & 취약점 레이더" },
    sources: ["thehackernews", "krebsonsecurity", "google-security"],
  },
  {
    id: "global-news",
    routePath: "/topic/global-news",
    category: "news",
    tone: "is-green",
    badge: { "zh-CN": "全球头条", en: "World Desk" },
    title: { "zh-CN": "全球主流媒体头条对照", "zh-TW": "全球主流媒體頭條對照", en: "Global Headlines Matrix", ja: "世界主要メディア見出し", ko: "글로벌 주요 언론 헤드라인" },
    sources: ["bbc-world", "nytimes", "thepaper"],
  },
  {
    id: "game-deals",
    routePath: "/topic/game-deals",
    category: "games",
    tone: "is-blue",
    badge: { "zh-CN": "史低喜加一", en: "Game Deals" },
    title: { "zh-CN": "游戏折扣与史低喜加一", "zh-TW": "遊戲折扣與史低喜加一", en: "Game Deals & Freebies", ja: "ゲームセール & 無料配布", ko: "게임 할인 & 무료 배포" },
    sources: ["steam", "epic", "xiaoheihe"],
  },
];

const radarPills = computed(() => {
  const loc = locale.value;
  const isEn = loc === "en";
  return [
    { id: "ai-quota", tag: isEn ? "LIVE" : "实时", tone: "is-green", label: isEn ? "AI Quota Reset Radar" : "AI 额度重置雷达", to: buildFixedLocalePath(loc, "/ai-quota-radar") },
    { id: "ai-topic", tag: "AI", tone: "is-red", label: isEn ? "AI Model & Updates" : "AI 模型与一手动态", to: buildFixedLocalePath(loc, "/topic/ai") },
    { id: "finance", tag: isEn ? "FIN" : "财经", tone: "is-amber", label: isEn ? "Finance Pulse" : "全球财经快讯", to: buildFixedLocalePath(loc, "/topic/finance-pulse") },
    { id: "dev", tag: "OSS", tone: "is-blue", label: isEn ? "Dev & OSS Radar" : "开源与开发者", to: buildFixedLocalePath(loc, "/topic/dev-radar") },
    { id: "sec", tag: "SEC", tone: "is-red", label: isEn ? "Security & CVE" : "安全漏洞情报", to: buildFixedLocalePath(loc, "/topic/security-radar") },
    { id: "world", tag: isEn ? "NEWS" : "头条", tone: "is-green", label: isEn ? "Global Headlines" : "全球主流头条", to: buildFixedLocalePath(loc, "/topic/global-news") },
    { id: "deals", tag: isEn ? "DEAL" : "游戏", tone: "is-blue", label: isEn ? "Game Deals" : "游戏折扣喜加一", to: buildFixedLocalePath(loc, "/topic/game-deals") },
  ];
});

const panelData = ref({});
const loading = ref(false);
const SNAP_KEY = "wuaihot-home-agg-hub-v1";

const sourceLabel = (src) => getSourceLabel(src, locale.value, src);
const onLogoError = (ev) => { if (ev?.target) ev.target.src = getSourceLogoFallback(); };
const normalizeKey = (title = "") =>
  String(title).toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, "").slice(0, 42);

const mergePanelPayloads = (payloads, maxItems = 5) => {
  const dedup = new Map();
  const out = [];
  for (const { source, items } of payloads) {
    items.forEach((raw, idx) => {
      const title = String(raw?.title || "").trim();
      const url = String(raw?.url || raw?.mobileUrl || "").trim();
      if (!title || !url) return;
      const key = normalizeKey(title);
      const score = Math.max(10, 100 - idx * 8);
      if (key.length >= 8 && dedup.has(key)) {
        const existing = dedup.get(key);
        if (!existing.sources.includes(source)) {
          existing.sources.push(source);
          existing.sourceCount = existing.sources.length;
          existing.score += 55;
        }
        return;
      }
      const entry = {
        uid: `${source}:${raw?.id || idx}:${key.slice(0, 12)}`,
        id: raw?.id || `${source}-${idx}`,
        title,
        desc: String(raw?.desc || "").trim().slice(0, 140),
        url,
        mobileUrl: raw?.mobileUrl || url,
        source,
        sources: [source],
        sourceCount: 1,
        score,
      };
      if (key.length >= 8) dedup.set(key, entry);
      out.push(entry);
    });
  }
  return out.sort((a, b) => b.score - a.score).slice(0, maxItems);
};

const renderedPanels = computed(() =>
  PANEL_SPECS.map((spec) => ({
    ...spec,
    badge: spec.badge[locale.value] || spec.badge["zh-CN"],
    title: spec.title[locale.value] || spec.title["zh-CN"],
    to: buildFixedLocalePath(locale.value, spec.routePath),
    items: panelData.value[spec.id] || [],
  })),
);

const openHubItem = (event, item, panel, index) => {
  openItemMockup({
    event,
    item,
    items: panel.items,
    activeIndex: index,
    getSourceName: (entry) => entry?.source || panel.category,
    getSourceLabel: (entry) => sourceLabel(entry?.source || ""),
    getRank: (_entry, idx) => idx + 1,
    getFallbackUrl: (entry) => entry?.url || "",
    category: panel.category,
    extraMeta: { surface: `home-agg-${panel.id}` },
  });
};

let reqSeq = 0;
const loadAllPanels = async (force = false) => {
  if (props.modelValue === "cards") return;
  const seq = ++reqSeq;
  if (!force) {
    const cached = readSessionSnapshot(SNAP_KEY, {
      validate: (d) => d && typeof d === "object" && Object.keys(d).length > 0,
    });
    if (cached) panelData.value = cached;
  }
  loading.value = true;
  // Round-robin across panels so all 6 cards paint their first items almost immediately
  const tasks = [];
  const maxSources = Math.max(...PANEL_SPECS.map((p) => p.sources.length));
  for (let i = 0; i < maxSources; i++) {
    for (const spec of PANEL_SPECS) {
      if (spec.sources[i]) tasks.push({ panelId: spec.id, source: spec.sources[i] });
    }
  }
  const buckets = new Map();
  let cursor = 0;
  let flushTimer = null;
  const flush = () => {
    flushTimer = null;
    if (seq !== reqSeq) return;
    const next = { ...panelData.value };
    for (const [panelId, payloads] of buckets.entries()) {
      next[panelId] = mergePanelPayloads(payloads, 5);
    }
    panelData.value = next;
  };
  const scheduleFlush = () => {
    if (!flushTimer) flushTimer = setTimeout(flush, 140);
  };
  const isMobile = typeof window !== "undefined" && window.innerWidth <= 768;
  const workerCount = isMobile ? 3 : 6;
  try {
    const worker = async () => {
      while (cursor < tasks.length && seq === reqSeq) {
        const { panelId, source } = tasks[cursor++];
        try {
          const res = await getHotListsWithFallback(source, force, undefined, {
            forceNoCache: force,
            timeout: 6500,
          });
          const items = Array.isArray(res?.result?.data) ? res.result.data.slice(0, 8) : [];
          if (seq === reqSeq && items.length > 0) {
            if (!buckets.has(panelId)) buckets.set(panelId, []);
            buckets.get(panelId).push({ source, items });
            scheduleFlush();
          }
        } catch {}
      }
    };
    await Promise.all(Array.from({ length: Math.min(workerCount, tasks.length) }, () => worker()));
    clearTimeout(flushTimer);
    flush();
    if (seq === reqSeq && Object.keys(panelData.value).length > 0) {
      writeSessionSnapshot(SNAP_KEY, panelData.value);
    }
  } finally {
    if (seq === reqSeq) loading.value = false;
  }
};

const onGlobalRefresh = (ev) => void loadAllPanels(Boolean(ev?.detail?.force));
onMounted(() => {
  window.addEventListener(DATA_REFRESH_EVENT, onGlobalRefresh);
  void loadAllPanels(false);
});
onBeforeUnmount(() => window.removeEventListener(DATA_REFRESH_EVENT, onGlobalRefresh));
</script>

<style scoped>
.agg-home-hub {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 18px;
}
.hub-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 14px;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid var(--n-border-color, rgba(128, 128, 128, 0.18));
  background: var(--n-color, #ffffff);
}
.hub-bar__title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-wrap: wrap;
}
.hub-live-dot {
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: #177245;
  flex: 0 0 auto;
}
.hub-bar__title strong {
  font-size: 15px;
  font-weight: 800;
  letter-spacing: -0.01em;
}
.hub-bar__sub {
  font-size: 12px;
  color: var(--n-text-color-3);
}
.hub-bar__controls {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}
.hub-mode-switch {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: 8px;
  border: 1px solid var(--n-border-color, rgba(128, 128, 128, 0.2));
  background: var(--n-action-color, rgba(128, 128, 128, 0.06));
}
.hub-mode-btn {
  min-height: 28px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--n-text-color-2);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: none;
  touch-action: manipulation;
  transition: background-color 0.14s ease, color 0.14s ease, border-color 0.14s ease;
}
.hub-mode-btn.is-active {
  background: var(--n-color, #ffffff);
  border-color: var(--n-border-color, rgba(128, 128, 128, 0.22));
  color: var(--n-primary-color, #ea444d);
  font-weight: 700;
  box-shadow: none;
}
.hub-refresh-btn {
  min-height: 30px;
  padding: 0 10px;
  border-radius: 7px;
  border: 1px solid var(--n-border-color, rgba(128, 128, 128, 0.22));
  background: transparent;
  color: var(--n-text-color-2);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  box-shadow: none;
  touch-action: manipulation;
}
.hub-refresh-btn:hover:not(:disabled) {
  border-color: var(--n-primary-color, #ea444d);
  color: var(--n-primary-color, #ea444d);
}
.hub-refresh-btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.hub-radar-strip {
  display: flex;
  align-items: center;
  gap: 8px;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 2px;
}
.hub-radar-strip::-webkit-scrollbar { display: none; }
.hub-radar-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: 0 0 auto;
  min-height: 32px;
  padding: 0 11px;
  border-radius: 999px;
  border: 1px solid var(--n-border-color, rgba(128, 128, 128, 0.2));
  background: var(--n-color, #ffffff);
  color: var(--n-text-color);
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  box-shadow: none;
  touch-action: manipulation;
  transition: border-color 0.14s ease, color 0.14s ease;
}
.hub-radar-pill:hover {
  border-color: var(--n-primary-color, #ea444d);
  color: var(--n-primary-color, #ea444d);
}
.hub-radar-tag,
.hub-card__badge {
  font-size: 10.5px;
  font-weight: 750;
  padding: 1px 6px;
  border-radius: 4px;
  line-height: 1.4;
}
.is-red { background: rgba(234, 51, 35, 0.1); color: #d03050; }
.is-green { background: rgba(23, 114, 69, 0.12); color: #177245; }
.is-blue { background: rgba(29, 78, 216, 0.11); color: #1d4ed8; }
.is-amber { background: rgba(217, 119, 6, 0.12); color: #b45309; }
.hub-radar-arrow {
  font-size: 11px;
  color: var(--n-text-color-3);
}

.hub-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}
.hub-card {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 13px 14px;
  border-radius: 12px;
  border: 1px solid var(--n-border-color, rgba(128, 128, 128, 0.18));
  background: var(--n-color, #ffffff);
}
.hub-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 9px;
  margin-bottom: 6px;
  border-bottom: 1px solid var(--n-border-color, rgba(128, 128, 128, 0.14));
}
.hub-card__title {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
.hub-card__title h3 {
  margin: 0;
  font-size: 13.5px;
  font-weight: 750;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.hub-card__more {
  flex: 0 0 auto;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--n-text-color-3);
  text-decoration: none;
  white-space: nowrap;
}
.hub-card__more:hover {
  color: var(--n-primary-color, #ea444d);
}

.hub-card__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
}
.hub-item {
  display: grid;
  grid-template-columns: 20px minmax(0, 1fr);
  gap: 7px;
  align-items: start;
  padding: 6px 0;
  border-bottom: 1px solid color-mix(in srgb, var(--n-border-color, rgba(128, 128, 128, 0.15)) 65%, transparent);
}
.hub-item:last-child { border-bottom: 0; padding-bottom: 0; }
.hub-rank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-top: 1px;
  border-radius: 5px;
  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--n-text-color-3);
  background: var(--n-action-color, rgba(128, 128, 128, 0.08));
}
.hub-rank.is-top-1 { background: #ea444d; color: #ffffff; }
.hub-rank.is-top-2 { background: #f0883e; color: #ffffff; }
.hub-rank.is-top-3 { background: #e3b341; color: #ffffff; }

.hub-link {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  color: inherit;
  text-decoration: none;
}
.hub-link__title {
  font-size: 13px;
  font-weight: 550;
  line-height: 1.38;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.hub-link:hover .hub-link__title {
  color: var(--n-primary-color, #ea444d);
}
.hub-link__meta {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  color: var(--n-text-color-3);
}
.hub-link__meta img {
  width: 13px;
  height: 13px;
  border-radius: 3px;
  object-fit: contain;
}
.hub-link__meta em {
  font-style: normal;
  font-weight: 700;
  color: #d03050;
}

.hub-card__skeleton {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 6px 0;
}
.hub-skel-row {
  height: 28px;
  border-radius: 6px;
  background: var(--n-action-color, rgba(128, 128, 128, 0.1));
}
.hub-card__empty {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 4px;
  font-size: 12px;
  color: var(--n-text-color-3);
}
.hub-card__empty a {
  color: var(--n-primary-color, #ea444d);
  text-decoration: none;
  font-weight: 600;
}

@media (max-width: 1100px) {
  .hub-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 768px) {
  .agg-home-hub { gap: 10px; margin-bottom: 14px; }
  .hub-bar { padding: 10px 12px; gap: 8px; }
  .hub-bar__sub { display: none; }
  .hub-bar__controls { width: 100%; justify-content: space-between; margin-left: 0; }
  .hub-mode-btn { min-height: 32px; padding: 0 9px; font-size: 12px; }
  .hub-refresh-btn { min-height: 34px; }
  .hub-radar-pill { min-height: 36px; padding: 0 12px; }
  .hub-grid { grid-template-columns: minmax(0, 1fr); gap: 10px; }
  .hub-card { padding: 12px; }
  .hub-item { padding: 8px 0; }
  .hub-link__title { font-size: 13.5px; }
}
</style>
