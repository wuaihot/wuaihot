<template>
  <article class="about-page">
    <section class="about-hero">
      <div class="about-hero__copy">
        <div class="about-eyebrow">
          <span class="about-live-dot" />
          <span>wuaihot {{ appVersion }} · MIT Open Source</span>
        </div>
        <h1 class="about-hero__title">{{ copy.heroTitle }}</h1>
        <p class="about-hero__desc">{{ copy.heroDesc }}</p>
        <div class="about-hero__actions">
          <router-link :to="homePath" class="about-btn about-btn--primary">{{ copy.ctaLive }}</router-link>
          <a :href="repoUrl" target="_blank" rel="noopener noreferrer" class="about-btn about-btn--ghost">GitHub · wuaihot</a>
        </div>
      </div>
      <div class="about-hero__bento" aria-label="核心聚合模块入口">
        <router-link v-for="card in bentoCards" :key="card.id" :to="card.to" class="bento-card">
          <div class="bento-card__top">
            <span class="bento-tag" :class="card.tone">{{ card.badge }}</span>
            <span class="bento-arrow">↗</span>
          </div>
          <div class="bento-card__title">{{ card.title }}</div>
          <div class="bento-card__sub">{{ card.sub }}</div>
        </router-link>
      </div>
    </section>

    <dl class="about-kpis">
      <div class="about-kpi"><dt>{{ copy.kpiSources }}</dt><dd>{{ totalSources }}+</dd></div>
      <div class="about-kpi"><dt>{{ copy.kpiCategories }}</dt><dd>{{ sourceGroups.length }}</dd></div>
      <div class="about-kpi"><dt>{{ copy.kpiLocales }}</dt><dd>5 · 简/繁/EN/JA/KO</dd></div>
      <div class="about-kpi"><dt>{{ copy.kpiLicense }}</dt><dd>MIT · {{ copy.kpiNoLogin }}</dd></div>
    </dl>

    <section class="about-section">
      <header class="about-section__head">
        <span class="about-kicker">Features</span>
        <h2>{{ copy.featuresTitle }}</h2>
        <p>{{ copy.featuresSub }}</p>
      </header>
      <div class="about-features">
        <div v-for="feat in copy.features" :key="feat.title" class="feature-card">
          <div class="feature-card__idx">{{ feat.code }}</div>
          <h3>{{ feat.title }}</h3>
          <p>{{ feat.desc }}</p>
        </div>
      </div>
    </section>

    <section class="about-section">
      <header class="about-section__head">
        <span class="about-kicker">Preview</span>
        <h2>{{ copy.previewTitle }}</h2>
        <p>{{ copy.previewSub }}</p>
      </header>
      <div class="preview-tabs" role="tablist">
        <button v-for="tab in previewTabs" :key="tab.id" type="button" role="tab" :aria-selected="activePreview === tab.id" class="preview-pill" :class="{ 'is-active': activePreview === tab.id }" @click="activePreview = tab.id">{{ tab.label }}</button>
      </div>
      <figure class="preview-frame">
        <img :src="currentPreview.src" :alt="currentPreview.caption" loading="lazy" decoding="async" />
        <figcaption>{{ currentPreview.caption }}</figcaption>
      </figure>
    </section>

    <section class="about-section">
      <header class="about-section__head">
        <span class="about-kicker">Sources</span>
        <h2>{{ copy.sourcesTitle }} ({{ totalSources }}+)</h2>
        <p>{{ copy.sourcesSub }}</p>
      </header>
      <div class="source-filters">
        <button type="button" class="preview-pill" :class="{ 'is-active': activeCatId === 'all' }" @click="activeCatId = 'all'">{{ copy.allLabel }} ({{ totalSources }})</button>
        <button v-for="group in sourceGroups" :key="group.id" type="button" class="preview-pill" :class="{ 'is-active': activeCatId === group.id }" @click="activeCatId = group.id">{{ group.label }} ({{ group.items.length }})</button>
      </div>
      <div class="source-groups">
        <div v-for="group in visibleSourceGroups" :key="group.id" class="source-group">
          <div class="source-group__head">
            <router-link :to="group.to" class="source-group__title">{{ group.label }}</router-link>
            <span class="source-group__count">{{ group.items.length }}</span>
          </div>
          <div class="source-chips">
            <router-link v-for="src in group.items" :key="src.name" :to="src.to" class="source-chip">{{ src.label }}</router-link>
          </div>
        </div>
      </div>
    </section>

    <section class="about-section">
      <header class="about-section__head">
        <span class="about-kicker">Self-host</span>
        <h2>{{ copy.deployTitle }}</h2>
        <p>{{ copy.deploySub }}</p>
      </header>
      <div class="deploy-steps">
        <div v-for="step in copy.steps" :key="step.num" class="deploy-step">
          <div class="deploy-step__num">{{ step.num }}</div>
          <h3>{{ step.title }}</h3>
          <p>{{ step.desc }}</p>
          <code v-if="step.cmd">{{ step.cmd }}</code>
        </div>
      </div>
      <div class="about-oss-bar">
        <span>{{ copy.ossNote }}</span>
        <div class="about-oss-links">
          <a :href="repoUrl" target="_blank" rel="noopener noreferrer">GitHub</a>
          <a :href="`${repoUrl}/releases`" target="_blank" rel="noopener noreferrer">Releases</a>
          <a :href="`${repoUrl}/issues`" target="_blank" rel="noopener noreferrer">Issues</a>
          <a :href="`${repoUrl}/discussions`" target="_blank" rel="noopener noreferrer">Discussions</a>
          <a :href="`${repoUrl}/blob/main/LICENSE`" target="_blank" rel="noopener noreferrer">MIT License</a>
        </div>
      </div>
    </section>
  </article>
</template>

<script setup>
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import { mainStore } from "@/store";
import { getDisplayVersion } from "@/utils/cache";
import { getSourceLabel } from "@/utils/sourceLabels";
import shotMainLight from "../../screenshots/main.webp";
import shotMainDark from "../../screenshots/main-dark.webp";
import shotAiTopic from "../../screenshots/ai-topic.webp";
import shotAiQuota from "../../screenshots/ai-quota-radar.webp";
import {
  buildCategoryPath,
  buildFixedLocalePath,
  buildHomePath,
  buildRankPath,
  getCategoryLabel,
  getCategorySlugByName,
} from "@/utils/locale";

const store = mainStore();
const { locale } = useI18n({ useScope: "global" });
const appVersion = getDisplayVersion();
const repoUrl = ["https:", "", "github.com", "wuaihot", "wuaihot"].join("/");
const isEn = computed(() => String(locale.value || "").startsWith("en"));
const homePath = computed(() => buildHomePath(locale.value));

const copyEn = {
  heroTitle: "One Page for Global & AI Real-Time Trends",
  heroDesc: "wuaihot aggregates cross-platform hot rankings, AI model leaderboards, official AI updates, quota reset signals, and global market pulses in a fast, zero-login open-source frontend.",
  ctaLive: "Open Live Trends",
  kpiSources: "Tracked Sources",
  kpiCategories: "Core Domains",
  kpiLocales: "Native Locales",
  kpiLicense: "Open Source",
  kpiNoLogin: "Zero Login",
  featuresTitle: "Why wuaihot",
  featuresSub: "No login walls, no intrusive ad rails—built for fast scanning, deep AI/dev verticals, and independent self-hosting.",
  features: [
    { code: "01", title: "AI Intelligence Suite", desc: "Global AI Model Board, primary official updates, key AI builders, and real-time AI Quota Reset Radar." },
    { code: "02", title: "Vertical Topic Hubs", desc: "Dedicated aggregated hubs for Game Deals, Tech/Dev, Entertainment, Deals, and live Event Centers." },
    { code: "03", title: "Global Media & Markets", desc: "Covers major domestic platforms alongside 15+ international newspapers and global equity indices." },
    { code: "04", title: "5-Locale Native SEO", desc: "Built-in zh-CN, zh-TW, EN, JA, KO routes with static SEO route shells, hreflang, and sitemap." },
    { code: "05", title: "Local-First Ergonomics", desc: "Drag-and-drop ordering, quick preview drawer, dark/compact modes, auto-refresh, and PWA support." },
    { code: "06", title: "Independent & Self-Hostable", desc: "Zero hardcoded private tokens—plug in your own Trends API or build directly with static fallbacks." },
  ],
  previewTitle: "Product Preview",
  previewSub: "Real live captures across light/dark themes and flagship AI verticals.",
  sourcesTitle: "Tracked Sources Directory",
  sourcesSub: "Dynamically derived from the active catalog—click any source to open its real-time ranking.",
  allLabel: "All",
  deployTitle: "Self-Host in 3 Steps",
  deploySub: "Standard Vue 3 + Vite frontend with zero proprietary database lock-in.",
  steps: [
    { num: "01", title: "Clone or Fork", desc: "Fetch the public MIT repo and install dependencies with pnpm.", cmd: `git clone ${repoUrl}.git && cd wuaihot && pnpm install` },
    { num: "02", title: "Configure Env (Optional)", desc: "Copy .env.example to point VITE_GLOBAL_API to your backend, or leave blank for static fallback.", cmd: "cp .env.example .env" },
    { num: "03", title: "Build & Deploy", desc: "Run contract audits + static SEO shell generation, then deploy dist/ to Vercel, EdgeOne, or Nginx.", cmd: "pnpm build" },
  ],
  ossNote: "MIT Licensed · Open-source code & original docs; third-party platform content remains owned by respective publishers.",
};

const copyZh = {
  heroTitle: "一站看全网 · AI 与跨平台实时趋势聚合",
  heroDesc: "wuaihot（吾爱热榜）聚合全网热搜、全球 AI 模型榜、AI 一手动态、AI 额度重置雷达与全球股指，零登录、无干扰、支持 5 语种与独立开源自建。",
  ctaLive: "立即体验实时热榜",
  kpiSources: "覆盖聚合源",
  kpiCategories: "内容频道",
  kpiLocales: "原生多语种",
  kpiLicense: "开源协议",
  kpiNoLogin: "免登录即用",
  featuresTitle: "为什么选择 wuaihot",
  featuresSub: "没有强制登录墙，没有满屏赞助广告，把高信噪比的全网热榜与 AI 垂类情报干净放进同一页。",
  features: [
    { code: "01", title: "AI 垂类全栈雷达", desc: "整合全球 AI 模型榜、官方一手动态、AI 核心人物追踪与四平台 AI 额度重置雷达。" },
    { code: "02", title: "高价值专题聚合", desc: "内置游戏折扣喜加一、吃瓜、羊毛、GTA 6 专题与大型事件聚合中心，一屏直达。" },
    { code: "03", title: "全球股指与国际大报", desc: "国内热搜之外，原生接入华尔街见闻、财联社及 15+ 国际主流媒体头条矩阵。" },
    { code: "04", title: "5 语种与构建期 SEO 壳", desc: "原生支持简中/繁中/EN/JA/KO 独立路由，构建期自动生成静态 SEO 壳、hreflang 与 sitemap。" },
    { code: "05", title: "零登录本地定制与低干扰", desc: "拖拽排序、显示开关、快速预览抽屉、亮暗色与紧凑模式、自动刷新倒计时及 PWA。" },
    { code: "06", title: "开源独立 · 可替换数据源", desc: "公开仓库不绑定私有凭据或专有后端，支持对接任意兼容热榜 API 或静态回退构建。" },
  ],
  previewTitle: "产品实景预览",
  previewSub: "来自线上实例的真实高清界面截图，支持切换亮色、暗色与 AI 旗舰专题。",
  sourcesTitle: "覆盖全网数据源目录",
  sourcesSub: "由当前活跃源目录自动生成，点击任意平台即可直达对应实时榜单。",
  allLabel: "全部",
  deployTitle: "三步自建部署",
  deploySub: "标准 Vue 3 + Vite 纯前端工程，无私有数据库依赖，开箱即用。",
  steps: [
    { num: "01", title: "Fork 或克隆仓库", desc: "拉取开源仓库并使用 pnpm 安装依赖。", cmd: `git clone ${repoUrl}.git && cd wuaihot && pnpm install` },
    { num: "02", title: "配置环境变量（可选）", desc: "复制 .env.example 配置自有热榜 API，留空也可使用静态来源回退运行。", cmd: "cp .env.example .env" },
    { num: "03", title: "构建并上线", desc: "自动执行数据源契约审查并生成 SEO 路由壳，可将 dist/ 部署至 Vercel、EdgeOne 或 Nginx。", cmd: "pnpm build" },
  ],
  ossNote: "基于 MIT License 开源 · 第三方平台数据与商标归属各原发布方，详见仓库数据与内容治理说明。",
};

const copy = computed(() => (isEn.value ? copyEn : copyZh));

const bentoCards = computed(() => [
  { id: "ai-topic", badge: isEn.value ? "AI Hub" : "AI 聚合", tone: "is-red", title: isEn.value ? "AI Intelligence Hub" : "全球 AI 模型榜与一手动态", sub: isEn.value ? "Models · Official releases · Key builders" : "大模型榜单 · 官方动态 · AI 人物同屏", to: buildFixedLocalePath(locale.value, "/topic/ai") },
  { id: "quota-radar", badge: isEn.value ? "Live Radar" : "实时监测", tone: "is-green", title: isEn.value ? "AI Quota Reset Radar" : "AI 额度重置雷达", sub: isEn.value ? "Claude · Codex · Gemini · Grok resets" : "四平台官网清零公告、重置卡与社区实测", to: buildFixedLocalePath(locale.value, "/ai-quota-radar") },
  { id: "game-deals", badge: isEn.value ? "Topic Hub" : "专题聚合", tone: "is-blue", title: isEn.value ? "Game Deals & Freebies" : "游戏折扣与喜加一", sub: isEn.value ? "Steam · Epic · GOG · Xiaoheihe" : "聚合 Steam / Epic / GOG / 小黑盒史低", to: buildFixedLocalePath(locale.value, "/topic/game-deals") },
  { id: "finance-pulse", badge: isEn.value ? "Markets" : "财经聚合", tone: "is-amber", title: isEn.value ? "Markets & Finance Pulse" : "全球财经快讯与市场聚合榜", sub: isEn.value ? "24/7 Wires · Indices · Polymarket · Fed" : "7×24 电报 · 全球股指 · Polymarket · 央行监管", to: buildFixedLocalePath(locale.value, "/topic/finance-pulse") },
  { id: "dev-radar", badge: isEn.value ? "Open Source" : "开发雷达", tone: "is-blue", title: isEn.value ? "Developer & OSS Radar" : "开发者与开源趋势聚合榜", sub: isEn.value ? "GitHub · HN · Product Hunt · V2EX · Qiita" : "GitHub · HN · Product Hunt · V2EX · 掘金", to: buildFixedLocalePath(locale.value, "/topic/dev-radar") },
  { id: "security-radar", badge: isEn.value ? "SecOps" : "安全情报", tone: "is-red", title: isEn.value ? "Security & CVE Radar" : "网络安全与漏洞情报聚合榜", sub: isEn.value ? "THN · Krebs · Google/MS Security · Talos" : "THN · Krebs · 谷歌/微软安全 · Talos · SANS", to: buildFixedLocalePath(locale.value, "/topic/security-radar") },
  { id: "global-news", badge: isEn.value ? "World Desk" : "全球头条", tone: "is-green", title: isEn.value ? "Global Headlines" : "全球主流媒体头条聚合榜", sub: isEn.value ? "NYT · BBC · Guardian · NHK · Al Jazeera" : "纽约时报 · BBC · 卫报 · NHK · 澎湃同屏对照", to: buildFixedLocalePath(locale.value, "/topic/global-news") },
]);

const activePreview = ref("home-light");
const previewTabs = computed(() => [
  { id: "home-light", label: isEn.value ? "Home · Light" : "首页 · 亮色模式", src: shotMainLight, caption: isEn.value ? "wuaihot live dashboard — Light theme" : "吾爱热榜首页总览 · 亮色模式实景" },
  { id: "home-dark", label: isEn.value ? "Home · Dark" : "首页 · 暗色模式", src: shotMainDark, caption: isEn.value ? "wuaihot live dashboard — Dark theme" : "吾爱热榜首页总览 · 暗色模式实景" },
  { id: "ai-topic", label: isEn.value ? "AI Hub" : "AI 热点专题", src: shotAiTopic, caption: isEn.value ? "Global AI Model Board, official updates & AI builders" : "全球 AI 模型榜、官方一手动态与 AI 人物同屏" },
  { id: "ai-quota", label: isEn.value ? "AI Quota Radar" : "AI 额度重置雷达", src: shotAiQuota, caption: isEn.value ? "Real-time quota reset & status radar for Claude, Codex, Gemini, Grok" : "AI 额度重置雷达 · 四平台清零公告、重置卡与社区异常线索" },
]);
const currentPreview = computed(
  () => previewTabs.value.find((t) => t.id === activePreview.value) || previewTabs.value[0],
);

const activeCatId = ref("all");
const allSources = computed(() => {
  const list = Array.isArray(store.defaultNewsArr) && store.defaultNewsArr.length ? store.defaultNewsArr : store.newsArr || [];
  return list.filter((item) => item && item.name);
});
const sourceGroups = computed(() => {
  const cats = Array.isArray(store.categories) ? store.categories : [];
  const topCats = cats
    .filter((c) => c && !c.parentId && c.id !== "all" && c.name !== "全部")
    .sort((a, b) => (a.navOrder ?? a.order ?? 999) - (b.navOrder ?? b.order ?? 999));
  const catById = new Map(cats.map((c) => [c.id, c]));
  const catByName = new Map(cats.map((c) => [c.name, c]));
  const resolveTop = (item) => {
    const ids = Array.isArray(item.categoryIds) ? item.categoryIds : [];
    let c = (ids.length ? catById.get(ids[0]) : null) || catByName.get(item.category);
    while (c && c.parentId && catById.has(c.parentId)) c = catById.get(c.parentId);
    return c && c.id !== "all" ? c : null;
  };
  const bucket = new Map();
  topCats.forEach((c) => {
    const label = getCategoryLabel(c.name || c.id, locale.value) || c.name;
    bucket.set(c.id, {
      id: c.id,
      name: c.name,
      label,
      to: buildCategoryPath(locale.value, getCategorySlugByName(c.name, cats)),
      items: [],
    });
  });
  const seen = new Set();
  allSources.value.forEach((src) => {
    if (seen.has(src.name)) return;
    seen.add(src.name);
    const top = resolveTop(src);
    const target = top && bucket.has(top.id) ? bucket.get(top.id) : bucket.get("general");
    if (!target) return;
    target.items.push({
      name: src.name,
      label: getSourceLabel(src.name, locale.value, src.label || src.name),
      to: buildRankPath(locale.value, src.name),
    });
  });
  return Array.from(bucket.values()).filter((g) => g.items.length > 0);
});

const totalSources = computed(() =>
  sourceGroups.value.reduce((sum, g) => sum + g.items.length, 0) || allSources.value.length,
);

const visibleSourceGroups = computed(() =>
  activeCatId.value === "all" ? sourceGroups.value : sourceGroups.value.filter((g) => g.id === activeCatId.value),
);
</script>

<style lang="scss" scoped>
.about-page {
  --ab-accent: #ea3323;
  --ab-accent-hover: #cc2416;
  --ab-accent-soft: rgba(234, 51, 35, 0.1);
  --ab-green: #177245;
  --ab-green-soft: rgba(23, 114, 69, 0.12);
  --ab-blue: #1d4ed8;
  --ab-blue-soft: rgba(29, 78, 216, 0.11);
  --ab-amber: #b45309;
  --ab-amber-soft: rgba(217, 119, 6, 0.12);
  display: flex;
  flex-direction: column;
  gap: 28px;
  padding-bottom: 24px;
}

.about-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 20px;
  padding: 24px;
  border-radius: 14px;
  border: 1px solid var(--n-border-color);
  background: var(--n-color);
}
.about-hero__copy { display: flex; flex-direction: column; justify-content: center; gap: 12px; }
.about-eyebrow {
  display: inline-flex; align-items: center; gap: 8px; width: fit-content;
  font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 999px;
  border: 1px solid var(--n-border-color); color: var(--n-text-color-2);
}
.about-live-dot { width: 7px; height: 7px; border-radius: 999px; background: var(--ab-green); }
.about-hero__title { margin: 0; font-size: clamp(24px, 2.5vw, 34px); font-weight: 800; line-height: 1.22; letter-spacing: -0.02em; }
.about-hero__desc { margin: 0; font-size: 14px; line-height: 1.65; color: var(--n-text-color-3); }
.about-hero__actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 4px; }
.about-btn {
  display: inline-flex; align-items: center; justify-content: center;
  padding: 9px 18px; border-radius: 8px; font-size: 13.5px; font-weight: 700;
  text-decoration: none; border: 1px solid transparent; transition: background 0.15s ease, border-color 0.15s ease;
}
.about-btn--primary { background: var(--ab-accent); color: #fff; border-color: var(--ab-accent); }
.about-btn--primary:hover { background: var(--ab-accent-hover); border-color: var(--ab-accent-hover); }
.about-btn--ghost { background: transparent; color: var(--n-text-color); border-color: var(--n-border-color); }
.about-btn--ghost:hover { border-color: var(--ab-accent); color: var(--ab-accent); }

.about-hero__bento { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.bento-card {
  display: flex; flex-direction: column; gap: 6px; padding: 14px; border-radius: 10px;
  border: 1px solid var(--n-border-color); text-decoration: none; color: inherit;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.bento-card:hover { border-color: var(--ab-accent); transform: translateY(-1px); }
.bento-card__top { display: flex; align-items: center; justify-content: space-between; }
.bento-tag { font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 4px; }
.bento-tag.is-red { background: var(--ab-accent-soft); color: var(--ab-accent); }
.bento-tag.is-green { background: var(--ab-green-soft); color: var(--ab-green); }
.bento-tag.is-blue { background: var(--ab-blue-soft); color: var(--ab-blue); }
.bento-tag.is-amber { background: var(--ab-amber-soft); color: var(--ab-amber); }
.bento-arrow { font-size: 12px; color: var(--n-text-color-3); }
.bento-card__title { font-size: 14px; font-weight: 750; line-height: 1.3; }
.bento-card__sub { font-size: 12px; line-height: 1.45; color: var(--n-text-color-3); }

.about-kpis {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1px; margin: 0;
  border: 1px solid var(--n-border-color); border-radius: 12px; overflow: hidden; background: var(--n-border-color);
}
.about-kpi { background: var(--n-color); padding: 14px 18px; display: flex; flex-direction: column; gap: 4px; }
.about-kpi dt { font-size: 12px; color: var(--n-text-color-3); font-weight: 600; }
.about-kpi dd { margin: 0; font-size: 20px; font-weight: 800; font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }

.about-section { display: flex; flex-direction: column; gap: 14px; }
.about-section__head { display: flex; flex-direction: column; gap: 4px; }
.about-kicker { font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: var(--ab-accent); }
.about-section__head h2 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.015em; }
.about-section__head p { margin: 0; font-size: 13.5px; color: var(--n-text-color-3); }

.about-features { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.feature-card {
  padding: 16px; border-radius: 12px; border: 1px solid var(--n-border-color); background: var(--n-color);
  display: flex; flex-direction: column; gap: 6px; transition: border-color 0.15s ease;
}
.feature-card:hover { border-color: var(--ab-accent); }
.feature-card__idx { font-size: 11px; font-weight: 800; color: var(--ab-accent); font-variant-numeric: tabular-nums; }
.feature-card h3 { margin: 0; font-size: 15px; font-weight: 750; }
.feature-card p { margin: 0; font-size: 13px; line-height: 1.55; color: var(--n-text-color-3); }

.preview-tabs, .source-filters { display: flex; flex-wrap: wrap; gap: 6px; }
.preview-pill {
  padding: 5px 12px; border-radius: 999px; border: 1px solid var(--n-border-color);
  background: transparent; color: var(--n-text-color-2); font-size: 12.5px; font-weight: 650;
  cursor: pointer; transition: border-color 0.14s ease, background 0.14s ease, color 0.14s ease;
}
.preview-pill:hover { border-color: var(--ab-accent); color: var(--n-text-color); }
.preview-pill.is-active { background: var(--ab-accent-soft); border-color: var(--ab-accent); color: var(--ab-accent); }

.preview-frame {
  margin: 0; border-radius: 12px; border: 1px solid var(--n-border-color); background: var(--n-color); overflow: hidden;
}
.preview-frame img { display: block; width: 100%; height: auto; aspect-ratio: 16 / 10; object-fit: cover; object-position: top; }
.preview-frame figcaption { padding: 10px 14px; font-size: 12.5px; color: var(--n-text-color-3); border-top: 1px solid var(--n-border-color); }

.source-groups { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.source-group { padding: 14px 16px; border-radius: 12px; border: 1px solid var(--n-border-color); background: var(--n-color); display: flex; flex-direction: column; gap: 10px; }
.source-group__head { display: flex; align-items: center; justify-content: space-between; }
.source-group__title { font-size: 14px; font-weight: 750; color: inherit; text-decoration: none; }
.source-group__title:hover { color: var(--ab-accent); }
.source-group__count { font-size: 11.5px; font-weight: 700; color: var(--n-text-color-3); }
.source-chips { display: flex; flex-wrap: wrap; gap: 6px; }
.source-chip {
  font-size: 12px; padding: 3px 9px; border-radius: 6px; border: 1px solid var(--n-border-color);
  color: var(--n-text-color-2); text-decoration: none; transition: border-color 0.14s ease, color 0.14s ease;
}
.source-chip:hover { border-color: var(--ab-accent); color: var(--ab-accent); }

.deploy-steps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
.deploy-step {
  padding: 16px; border-radius: 12px; border: 1px solid var(--n-border-color); background: var(--n-color);
  display: flex; flex-direction: column; gap: 6px;
}
.deploy-step__num { font-size: 12px; font-weight: 800; color: var(--ab-accent); font-family: ui-monospace, SFMono-Regular, monospace; }
.deploy-step h3 { margin: 0; font-size: 15px; font-weight: 750; }
.deploy-step p { margin: 0; font-size: 13px; line-height: 1.5; color: var(--n-text-color-3); }
.deploy-step code {
  margin-top: 6px; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--n-border-color);
  font-size: 11.5px; font-family: ui-monospace, SFMono-Regular, monospace; word-break: break-all;
}

.about-oss-bar {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
  padding: 12px 16px; border-radius: 10px; border: 1px solid var(--n-border-color); background: var(--n-color);
  font-size: 12.5px; color: var(--n-text-color-3);
}
.about-oss-links { display: flex; flex-wrap: wrap; gap: 14px; }
.about-oss-links a { color: var(--n-text-color); font-weight: 650; text-decoration: none; }
.about-oss-links a:hover { color: var(--ab-accent); }

@media (max-width: 960px) {
  .about-hero, .about-features, .source-groups, .deploy-steps { grid-template-columns: minmax(0, 1fr); }
  .about-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 600px) {
  .about-page { gap: 20px; padding-bottom: 12px; }
  .about-hero { padding: 16px; }
  .about-hero__bento { grid-template-columns: minmax(0, 1fr); }
  .preview-tabs, .source-filters {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    -webkit-overflow-scrolling: touch;
    padding-bottom: 2px;
  }
  .preview-tabs::-webkit-scrollbar, .source-filters::-webkit-scrollbar { display: none; }
  .preview-pill { flex: 0 0 auto; min-height: 36px; padding: 6px 13px; touch-action: manipulation; }
  .source-chip { min-height: 32px; display: inline-flex; align-items: center; touch-action: manipulation; }
  .about-btn { min-height: 42px; flex: 1 1 auto; touch-action: manipulation; }
}
</style>
