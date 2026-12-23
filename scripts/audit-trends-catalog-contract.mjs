import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import assert from "node:assert/strict";
import { isTrendsExplicitReadDenial, isTrendsTransportOutage, mayUseVerifiedLegacyOnDisplayOutage } from "../src/api/trendsOutageRecovery.mjs";
import {
  catalogMatchesSurfaceStatus,
  mergedCatalogSurfaceMatchesStatus,
  mergeDirectoryAndReadCatalogs,
} from "../src/utils/trendsCatalogSurfaceMerge.mjs";
import {
  applyTrendsSourceCatalog,
  buildSourceSubtypeParams,
  canFallbackTrendsCatalogVariant,
  filterReadableTrendsCatalogManagedSources,
  getDefaultSourceSubtype,
  getSourceSubtypeGroups,
  getSourceSubtypeStorageKey,
  readSourceSubtype,
  persistSourceSubtype,
  getTrendsCatalogReadSurface,
  getTrendsSourceCatalogRevision,
  getTrendsCatalogSources,
  hasTrendsCatalogSource,
  hasTrendsDisplayCatalogSource,
  hasTrendsPublicCatalogSource,
  getSourceSubtypeControlGroups,
  getSourceVariantOption,
  getSourceVariantOptions,
  resolveLegacySourceProjection,
  resolveTrendsCatalogVariant,
  subscribeTrendsSourceCatalog,
} from "../src/utils/sourceSubtypes.js";

// The live catalogue is optional during initial render: a cold-cache
// network stall must not keep the entire Vue app unmounted.
const mainEntry = fs.readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
assert.match(mainEntry, /void preloadTrendsSourceCatalog\(\);/);
assert.doesNotMatch(mainEntry, /await preloadTrendsSourceCatalog\(\);/);

const recentTrendsFrontendSources = [
  "apple-app-store",
  "apple-podcasts",
  "autohome-sales",
  "antutu-rankings",
  "zol-phone-rankings",
  "zol-tech-rankings",
  "bilibili-live",
  "huya-live",
  "huya-video-rankings",
  "bilibili-ai-arena",
  "bilibili-game-rankings",
  "bilibili-manga",
  "china-film-boxoffice",
  "chrome-web-store",
  "greasy-fork",
  "douyin-live",
  "fanqie-books",
  "hongguo-rank",
  "iqiyi-rank",
  "jjwxc-books",
  "kuaikan-comics",
  "kugou-music",
  "kuwo-music",
  "lanren-audio",
  "ludashi-rankings",
  "maoer-drama",
  "netease-music",
  "oppo-app-store",
  "pconline-rankings",
  "qidian-books",
  "qimao-books",
  "qingting-audio",
  "qq-music",
  "taptap-games",
  "xiaomi-app-store",
  "yingyongbao-store",
  "youku-rank",
  "lol-top-canyon",
  "modeldial-radar",
  "steam",
  "epic-free-games",
  "gog-deals",
  "sonkwo-deals",
  "xiaoheihe-deals",
  "qbitai-ai",
];

const catalog = {
  sources: [
    {
      key: "weibo",
      defaultVariant: "hot",
      variantGroups: [
        {
          key: "ranking",
          label: "榜单",
          options: [
            { key: "hot", label: "热搜" },
            { key: "entertainment", label: "文娱榜" },
            { key: "life", label: "生活榜" },
            { key: "social", label: "社会榜" },
          ],
        },
      ],
    },
    {
      key: "google-trends",
      defaultVariant: "us",
      variantGroups: [
        {
          key: "ranking",
          label: "地区",
          options: [
            ["us", "美国"], ["jp", "日本"], ["gb", "英国"], ["kr", "韩国"], ["in", "印度"],
            ["de", "德国"], ["fr", "法国"], ["br", "巴西"], ["ca", "加拿大"], ["au", "澳大利亚"],
          ].map(([key, label]) => ({ key, label })),
        },
      ],
    },
    {
      key: "modeldial-radar",
      name: "ModelDial Radar",
      category: "ai",
      priorityTier: "B",
      rankingLabel: "AI Coding 模型实测榜",
      defaultVariant: "",
      variantSelectorEnabled: false,
      variantGroups: [],
      publicAvailable: true,
      displayAvailable: true,
    },
    {
      key: "bilibili-ai-arena",
      name: "B站 AI 无限竞技场",
      category: "ai",
      priorityTier: "A",
      rankingLabel: "模型竞技榜",
      defaultVariant: "",
      variantSelectorEnabled: false,
      variantGroups: [],
      publicAvailable: false,
      displayAvailable: true,
    },
    {
      key: "qq-music",
      name: "QQ音乐",
      category: "culture",
      priorityTier: "A",
      rankingLabel: "飙升榜",
      defaultVariant: "rising",
      variantSelectorEnabled: true,
      variantGroups: [
        {
          key: "ranking",
          label: "榜单",
          options: [
            { key: "rising", label: "飙升榜" },
            { key: "hot", label: "热歌榜" },
          ],
        },
      ],
      publicAvailable: false,
      displayAvailable: false,
    },
    {
      key: "xiaohongshu",
      defaultVariant: "hot",
      variantSelectorEnabled: false,
      variantGroups: [
        {
          key: "ranking",
          label: "榜单",
          options: [
            { key: "hot", label: "热搜", recommendedRefreshIntervalSeconds: 180 },
          ],
        },
      ],
    },
    {
      key: "douyin-live",
      name: "抖音直播",
      defaultVariant: "hot",
      variantSelectorEnabled: false,
      variantGroups: [
        {
          key: "ranking",
          label: "榜单",
          options: [
            { key: "hot", label: "热门直播榜" },
          ],
        },
      ],
      displayAvailable: true,
    },
  ],
};

const revisionBeforeInitialCatalog = getTrendsSourceCatalogRevision();
const initialProjectedSourceCount = applyTrendsSourceCatalog(catalog);
assert.equal(
  initialProjectedSourceCount,
  catalog.sources.filter((source) => source.key !== "bilibili").length,
  "every non-local Catalog source must project, including selector-disabled and variantless sources",
);
assert.equal(
  getTrendsSourceCatalogRevision(),
  revisionBeforeInitialCatalog + 1,
  "a changed remote Catalog must advance the global revision exactly once",
);
const revisionAfterInitialCatalog = getTrendsSourceCatalogRevision();
assert.equal(applyTrendsSourceCatalog(catalog), initialProjectedSourceCount);
assert.equal(
  getTrendsSourceCatalogRevision(),
  revisionAfterInitialCatalog,
  "reapplying an identical remote Catalog must not create a phantom revision",
);
assert.equal(hasTrendsCatalogSource("modeldial-radar"), true);
assert.deepEqual(
  getTrendsCatalogSources().find((source) => source.key === "modeldial-radar"),
  {
    key: "modeldial-radar",
    name: "ModelDial Radar",
    category: "ai",
    priorityTier: "B",
    rankingLabel: "AI Coding 模型实测榜",
    defaultVariant: "",
    publicAvailable: true,
    displayAvailable: true,
  },
);
assert.equal(hasTrendsPublicCatalogSource("modeldial-radar"), true);
assert.equal(hasTrendsDisplayCatalogSource("modeldial-radar"), true);
assert.equal(getTrendsCatalogReadSurface("modeldial-radar"), "public");
assert.deepEqual(
  getSourceVariantOption("douyin-live", "hot"),
  { value: "hot", label: "热门直播榜" },
  "single-variant sources must preserve their canonical Catalog label for card subtitles",
);
assert.equal(hasTrendsCatalogSource("bilibili-ai-arena"), true);
assert.equal(hasTrendsPublicCatalogSource("bilibili-ai-arena"), false);
assert.equal(hasTrendsDisplayCatalogSource("bilibili-ai-arena"), true);
assert.equal(getTrendsCatalogReadSurface("bilibili-ai-arena"), "display");
assert.equal(hasTrendsCatalogSource("qq-music"), true);
assert.equal(hasTrendsPublicCatalogSource("qq-music"), false);
assert.equal(hasTrendsDisplayCatalogSource("qq-music"), false);
assert.equal(getTrendsCatalogReadSurface("qq-music"), null);
assert.equal(hasTrendsPublicCatalogSource("not-in-catalog"), false);
assert.equal(hasTrendsDisplayCatalogSource("not-in-catalog"), false);
assert.equal(getTrendsCatalogReadSurface("not-in-catalog"), null);
assert.deepEqual(
  filterReadableTrendsCatalogManagedSources([
    { name: "weibo", show: true },
    { name: "modeldial-radar", catalogManaged: true, show: true },
    { name: "bilibili-ai-arena", catalogManaged: true, show: true },
    { name: "qq-music", catalogManaged: true, directoryOnly: true, show: true },
    { name: "qq-music", catalogManaged: true, show: true },
    { name: "stale-catalog-source", catalogManaged: true, directoryOnly: true, show: true },
  ]).map((item) => [item.name, Boolean(item.directoryOnly)]),
  [
    ["weibo", false],
    ["modeldial-radar", false],
    ["bilibili-ai-arena", false],
    ["qq-music", true],
  ],
);
assert.deepEqual(
  getSourceSubtypeGroups("weibo").flatMap((group) => group.items.map((item) => item.value)),
  ["hot", "entertainment", "life", "social"],
);
assert.equal(getDefaultSourceSubtype("weibo"), "hot");
assert.equal(resolveTrendsCatalogVariant("weibo", { type: "life" }), "life");
assert.equal(resolveTrendsCatalogVariant("weibo", { type: "invalid" }), null);
assert.equal(canFallbackTrendsCatalogVariant("weibo", "hot"), true);
assert.equal(canFallbackTrendsCatalogVariant("weibo", "entertainment"), false);
assert.deepEqual(getSourceSubtypeGroups("xiaohongshu"), []);
assert.equal(getDefaultSourceSubtype("xiaohongshu"), "hot");
assert.equal(getSourceVariantOption("xiaohongshu", "hot")?.recommendedRefreshIntervalSeconds, 180);
assert.equal(resolveTrendsCatalogVariant("xiaohongshu", {}), "hot");
assert.equal(resolveTrendsCatalogVariant("xiaohongshu", { type: "hot" }), "hot");
assert.equal(resolveTrendsCatalogVariant("xiaohongshu", { type: "read-3d" }), null);
assert.equal(canFallbackTrendsCatalogVariant("xiaohongshu", "hot"), true);
assert.equal(canFallbackTrendsCatalogVariant("xiaohongshu", "read-3d"), false);

const zeroOverlapCatalog = {
  version: 1,
  sources: [
    {
      key: "acfun",
      name: "AcFun",
      defaultVariant: "all-day",
      variantSelectorEnabled: true,
      variantGroups: [
        {
          key: "ranking",
          label: "榜单",
          options: [
            { key: "all-day", label: "综合日榜" },
            { key: "all-week", label: "综合周榜" },
            { key: "anime-day", label: "番剧日榜" },
          ],
        },
      ],
      displayAvailable: true,
    },
  ],
};
applyTrendsSourceCatalog(zeroOverlapCatalog);
assert.deepEqual(
  getSourceVariantOptions("acfun").map((item) => item.value),
  ["all-day", "all-week", "anime-day"],
  "remote Catalog variants must replace a fully disjoint legacy static variant namespace",
);
assert.deepEqual(
  getSourceSubtypeGroups("acfun").flatMap((group) => group.items.map((item) => item.value)),
  ["all-day", "all-week", "anime-day"],
  "remote selector controls must remain authoritative even when legacy values have zero overlap",
);
assert.equal(getDefaultSourceSubtype("acfun"), "all-day");

const implicitDefaultCatalog = {
  version: 1,
  sources: [
    {
      key: "qq-news",
      name: "腾讯新闻",
      rankingLabel: "热点榜",
      defaultVariant: "hot",
      variantSelectorEnabled: false,
      variantGroups: [],
      publicAvailable: true,
    },
  ],
};
applyTrendsSourceCatalog(implicitDefaultCatalog);
assert.deepEqual(
  getSourceVariantOptions("qq-news").map((item) => item.value),
  ["hot"],
  "a non-empty remote defaultVariant must remain as the implicit single readable variant",
);
assert.deepEqual(
  getSourceSubtypeGroups("qq-news"),
  [],
  "an implicit single variant must not create a selector control",
);
assert.equal(getDefaultSourceSubtype("qq-news"), "hot");
assert.equal(resolveTrendsCatalogVariant("qq-news", {}), "hot");
assert.equal(
  resolveTrendsCatalogVariant("qq-news", { type: "entertainment" }),
  null,
  "unadvertised static variants must not leak through an implicit single-variant Catalog contract",
);

const variantlessCatalog = {
  version: 1,
  sources: [
    {
      key: "aicpb-rankings",
      name: "AICPB",
      defaultVariant: "",
      variantSelectorEnabled: false,
      variantGroups: [],
      displayAvailable: true,
    },
  ],
};
applyTrendsSourceCatalog(variantlessCatalog);
assert.deepEqual(
  getSourceVariantOptions("aicpb-rankings"),
  [],
  "a variantless remote Catalog source must clear stale static variants",
);
assert.deepEqual(
  getSourceSubtypeGroups("aicpb-rankings"),
  [],
  "a selector-disabled variantless source must not leak historical controls",
);
assert.equal(getDefaultSourceSubtype("aicpb-rankings"), null);
assert.equal(
  resolveTrendsCatalogVariant("aicpb-rankings", { type: "global-web" }),
  null,
  "stale historical variants must fail closed once the remote Catalog removes them",
);

const transportMetadataCatalog = {
  version: 1,
  sources: [
    {
      key: "miyoushe",
      name: "米游社",
      defaultVariant: "genshin-news",
      variantSelectorEnabled: true,
      variantGroups: [
        {
          key: "game",
          label: "游戏动态",
          options: [
            { key: "genshin-news", label: "原神 · 资讯" },
            { key: "starrail-news", label: "星穹铁道 · 资讯" },
          ],
        },
      ],
      displayAvailable: true,
    },
  ],
};
applyTrendsSourceCatalog(transportMetadataCatalog);
assert.deepEqual(
  buildSourceSubtypeParams("miyoushe", "genshin-news"),
  { game: "2", type: "3" },
  "Catalog-owned visibility must preserve matching legacy transport metadata",
);
assert.deepEqual(
  buildSourceSubtypeParams("miyoushe", "starrail-news"),
  { game: "6", type: "3" },
  "transport metadata must survive remote projection for every matching visible variant",
);

applyTrendsSourceCatalog(catalog);
assert.deepEqual(resolveLegacySourceProjection("douban-wool", "buy"), {
  sourceName: "douban-group",
  variant: "buy",
});
assert.deepEqual(resolveLegacySourceProjection("douban-wool", "groupbuy"), {
  sourceName: "douban-group",
  variant: "groupbuy",
});
assert.deepEqual(resolveLegacySourceProjection("douban-pet-wool", "dog"), {
  sourceName: "douban-group",
  variant: "dog",
});
assert.deepEqual(resolveLegacySourceProjection("douban-pet-wool", ""), {
  sourceName: "douban-group",
  variant: "catlife",
});
assert.deepEqual(resolveLegacySourceProjection("steam-deals", "discount90"), {
  sourceName: "steam",
  variant: "discount90",
});
assert.deepEqual(resolveLegacySourceProjection("steam-deals", ""), {
  sourceName: "steam",
  variant: "featured",
});

const subtypeStorage = new Map();
globalThis.localStorage = {
  getItem: (key) => subtypeStorage.get(key) ?? null,
  setItem: (key, value) => subtypeStorage.set(key, String(value)),
  removeItem: (key) => subtypeStorage.delete(key),
};
localStorage.setItem(getSourceSubtypeStorageKey("steam-deals"), "discount90");
assert.equal(readSourceSubtype("steam"), "discount90");
persistSourceSubtype("steam", "under10");
assert.equal(localStorage.getItem(getSourceSubtypeStorageKey("steam")), "under10");
assert.equal(localStorage.getItem(getSourceSubtypeStorageKey("steam-deals")), null);
persistSourceSubtype("steam", null);
assert.equal(localStorage.getItem(getSourceSubtypeStorageKey("steam")), null);
assert.deepEqual(
  getSourceSubtypeGroups("sonkwo-deals").flatMap((group) =>
    group.items.map((item) => item.value),
  ),
  ["popular", "lowest", "newlowest", "discount90", "under10", "under30", "sales"],
);

const steamDirectoryCatalog = {
  version: 1,
  sources: [
    {
      key: "steam",
      name: "Steam",
      category: "culture",
      defaultVariant: "topselling",
      variantSelectorEnabled: true,
      variantGroups: [
        {
          key: "ranking",
          label: "榜单",
          options: [
            { key: "topselling", label: "全球畅销榜" },
            { key: "mostplayed", label: "在线人数榜" },
            { key: "steamdeck", label: "Steam Deck 热门榜" },
          ],
        },
        {
          key: "deals",
          label: "游戏特惠",
          options: [
            { key: "featured", label: "热门特惠" },
            { key: "discount75", label: "75%+ 高折扣" },
          ],
        },
      ],
    },
  ],
};
const steamDisplayCatalog = {
  version: 1,
  profile: "public-display-v1",
  sources: [
    {
      key: "steam",
      name: "Steam",
      category: "culture",
      defaultVariant: "topselling",
      variantSelectorEnabled: true,
      displayStatus: "limited",
      displayScope: "variant",
      variantGroups: [
        {
          key: "ranking",
          label: "榜单",
          options: [
            { key: "topselling", label: "全球畅销榜", displayStatus: "limited" },
            { key: "mostplayed", label: "在线人数榜", displayStatus: "limited" },
            { key: "steamdeck", label: "Steam Deck 热门榜", displayStatus: "limited" },
          ],
        },
      ],
    },
  ],
};
const surfaceMergedCatalog = mergeDirectoryAndReadCatalogs({
  directoryCatalog: steamDirectoryCatalog,
  displayCatalog: steamDisplayCatalog,
});
const mergedSteam = surfaceMergedCatalog.sources[0];
assert.equal(mergedSteam.publicAvailable, false);
assert.equal(mergedSteam.displayAvailable, true);
assert.equal(mergedSteam.displayScope, "variant");
assert.deepEqual(
  mergedSteam.variantGroups.flatMap((group) => group.options.map((option) => option.key)),
  ["topselling", "mostplayed", "steamdeck"],
  "Display variant subset must replace Directory full variants on the active read surface",
);
assert.equal(
  catalogMatchesSurfaceStatus(steamDisplayCatalog, { sources: 1, variants: 3 }),
  true,
  "a Display catalog that matches live surface counts must be accepted",
);
assert.equal(
  catalogMatchesSurfaceStatus(steamDisplayCatalog, { sources: 46, variants: 314 }),
  false,
  "an HTTP-200 Display catalog with stale/shrunken counts must be rejected against live status",
);
assert.equal(
  mergedCatalogSurfaceMatchesStatus(
    surfaceMergedCatalog,
    { sources: 1, variants: 3 },
    "displayAvailable",
  ),
  true,
  "a coherent cached merged Display surface may be reused during a transient fetch failure",
);
assert.equal(
  mergedCatalogSurfaceMatchesStatus(
    surfaceMergedCatalog,
    { sources: 46, variants: 314 },
    "displayAvailable",
  ),
  false,
  "a cached merged Display surface from another generation must not override live status",
);
applyTrendsSourceCatalog(surfaceMergedCatalog);
assert.deepEqual(
  getSourceSubtypeGroups("steam").flatMap((group) =>
    group.items.map((item) => item.value),
  ),
  ["topselling", "mostplayed", "steamdeck"],
);
assert.equal(resolveTrendsCatalogVariant("steam", { type: "featured" }), null);

const partialDealCatalog = {
  version: 1,
  profile: "public-display-v1",
  sources: [
    {
      key: "gog-deals",
      name: "GOG 游戏折扣",
      category: "culture",
      defaultVariant: "trending",
      variantSelectorEnabled: true,
      displayAvailable: true,
      variantGroups: [
        {
          key: "ranking",
          label: "折扣类型",
          options: [
            { key: "trending", label: "热门折扣" },
            { key: "discount75", label: "75%+ 高折扣" },
            { key: "discount90", label: "90%+ 超低折扣" },
            { key: "under10", label: "10 美元以内" },
            { key: "under30", label: "30 美元以内" },
          ],
        },
      ],
    },
    {
      key: "xiaoheihe-deals",
      name: "小黑盒游戏折扣",
      category: "culture",
      defaultVariant: "popular",
      variantSelectorEnabled: true,
      displayAvailable: true,
      variantGroups: [
        {
          key: "ranking",
          label: "折扣类型",
          options: [
            { key: "popular", label: "热门折扣" },
            { key: "lowest", label: "史低游戏" },
            { key: "discount90", label: "90%+ 超低折扣" },
            { key: "under30", label: "30 元以内" },
          ],
        },
      ],
    },
  ],
};
applyTrendsSourceCatalog(partialDealCatalog);
assert.deepEqual(
  getSourceSubtypeGroups("gog-deals").flatMap((group) =>
    group.items.map((item) => item.value),
  ),
  ["trending", "discount75", "discount90", "under10", "under30"],
  "Display-admitted GOG variants must replace legacy static variants that are not admitted",
);
assert.deepEqual(
  getSourceSubtypeGroups("xiaoheihe-deals").flatMap((group) =>
    group.items.map((item) => item.value),
  ),
  ["popular", "lowest", "discount90", "under30"],
  "Display-admitted Xiaoheihe variants must replace legacy static variants that are not admitted",
);
assert.equal(resolveTrendsCatalogVariant("gog-deals", { type: "trending" }), "trending");
assert.equal(resolveTrendsCatalogVariant("gog-deals", { type: "free" }), null);
assert.equal(resolveTrendsCatalogVariant("xiaoheihe-deals", { type: "popular" }), "popular");
assert.equal(resolveTrendsCatalogVariant("xiaoheihe-deals", { type: "under10" }), null);

const staleDisplayMergedCatalog = mergeDirectoryAndReadCatalogs({
  directoryCatalog: steamDirectoryCatalog,
  displayCatalog: null,
  cachedCatalog: surfaceMergedCatalog,
});
assert.deepEqual(
  staleDisplayMergedCatalog.sources[0].variantGroups.flatMap((group) =>
    group.options.map((option) => option.key),
  ),
  ["topselling", "mostplayed", "steamdeck"],
  "temporary Display catalog failure must reuse the cached readable subset instead of reopening Directory-only variants",
);
applyTrendsSourceCatalog(catalog);

const pgyCatalog = structuredClone(catalog);
const pgyXiaohongshu = pgyCatalog.sources.find((source) => source.key === "xiaohongshu");
pgyXiaohongshu.variantSelectorEnabled = true;
pgyXiaohongshu.variantDimensions = [
  {
    key: "ranking",
    label: "榜单",
    options: [
      { key: "hot", label: "热搜" },
      { key: "read", label: "阅读榜" },
      { key: "like", label: "点赞榜" },
      { key: "collect", label: "收藏榜" },
    ],
  },
  {
    key: "period",
    label: "时间",
    options: [
      { key: "3d", label: "近3日" },
      { key: "7d", label: "近7日" },
      { key: "14d", label: "近14日" },
      { key: "30d", label: "近30日" },
    ],
  },
];
pgyXiaohongshu.variantGroups[0].options = [
  { key: "hot", label: "热搜", dimensionValues: { ranking: "hot" }, runtimeAvailability: "available" },
  ...["read", "like", "collect"].flatMap((ranking) =>
    ["3d", "7d", "14d", "30d"].map((period) => ({
      key: `${ranking}-${period}`,
      label: `${ranking}-${period}`,
      dimensionValues: { ranking, period },
      runtimeAvailability: "available",
    })),
  ),
];
applyTrendsSourceCatalog(pgyCatalog);
assert.deepEqual(
  getSourceSubtypeControlGroups("xiaohongshu", "hot").map((group) => ({
    key: group.key,
    values: group.items.map((item) => item.value),
  })),
  [{ key: "ranking", values: ["hot", "read-3d", "like-3d", "collect-3d"] }],
);
assert.deepEqual(
  getSourceSubtypeControlGroups("xiaohongshu", "read-7d").map((group) => ({
    key: group.key,
    values: group.items.map((item) => item.value),
  })),
  [
    { key: "ranking", values: ["hot", "read-7d", "like-7d", "collect-7d"] },
    { key: "period", values: ["read-3d", "read-7d", "read-14d", "read-30d"] },
  ],
);

const gatedPgyCatalog = structuredClone(pgyCatalog);
const gatedPgyXiaohongshu = gatedPgyCatalog.sources.find((source) => source.key === "xiaohongshu");
for (const option of gatedPgyXiaohongshu.variantGroups[0].options) {
  if (option.key !== "hot") option.runtimeAvailability = "requires_authorization";
}
applyTrendsSourceCatalog(gatedPgyCatalog);
assert.deepEqual(getSourceSubtypeGroups("xiaohongshu"), []);
assert.equal(getDefaultSourceSubtype("xiaohongshu"), "hot");
assert.equal(resolveTrendsCatalogVariant("xiaohongshu", { type: "read-3d" }), null);
assert.deepEqual(getSourceSubtypeControlGroups("xiaohongshu", "hot"), []);

applyTrendsSourceCatalog(pgyCatalog);

let catalogChangeCount = 0;
const unsubscribe = subscribeTrendsSourceCatalog(() => { catalogChangeCount += 1; });
const expandedCatalog = structuredClone(catalog);
const expandedWeibo = expandedCatalog.sources.find((source) => source.key === "weibo");
expandedWeibo.variantGroups[0].options.push(
  { key: "tech", label: "科技榜" },
  { key: "sports", label: "体育榜" },
  { key: "acg", label: "ACG榜" },
);
applyTrendsSourceCatalog(expandedCatalog);
assert.equal(catalogChangeCount, 1, "catalog subscribers must observe backend variant expansion");
assert.deepEqual(
  getSourceSubtypeGroups("weibo").flatMap((group) => group.items.map((item) => item.value)),
  ["hot", "entertainment", "life", "social", "tech", "sports", "acg"],
);
applyTrendsSourceCatalog(expandedCatalog);
assert.equal(catalogChangeCount, 1, "re-applying the same catalog must not emit a false change");
unsubscribe();
assert.deepEqual(
  getSourceSubtypeGroups("google-trends").flatMap((group) => group.items.map((item) => item.value)),
  ["us", "jp", "gb", "kr", "in", "de", "fr", "br", "ca", "au"],
);
assert.equal(getDefaultSourceSubtype("google-trends"), "us");
assert.equal(resolveTrendsCatalogVariant("google-trends", { type: "jp" }), "jp");
assert.equal(canFallbackTrendsCatalogVariant("google-trends", "jp"), false);

const bilibiliStaticValues = getSourceSubtypeGroups("bilibili")
  .flatMap((group) => group.items.map((item) => item.value));
assert.deepEqual(
  bilibiliStaticValues,
  ["popular", "weekly", "history", "rank", "music"],
  "Bilibili user-facing ranking variants must stay owned by the same-origin adapter",
);
assert.deepEqual(
  buildSourceSubtypeParams("bilibili", "popular"),
  { type: "all" },
  "Bilibili popular route must preserve its SEO slug while using the same-origin all transport",
);
assert.deepEqual(buildSourceSubtypeParams("bilibili", "weekly"), { type: "weekly" });
assert.deepEqual(buildSourceSubtypeParams("bilibili", "history"), { type: "history" });
assert.deepEqual(buildSourceSubtypeParams("bilibili", "rank"), { type: "rank" });
assert.deepEqual(buildSourceSubtypeParams("bilibili", "music"), { type: "music" });
const bilibiliCatalog = {
  version: 1,
  sources: [
    {
      key: "bilibili",
      name: "哔哩哔哩",
      category: "culture",
      defaultVariant: "popular",
      variantSelectorEnabled: true,
      variantGroups: [
        {
          key: "ranking",
          label: "分区",
          options: [
            { key: "popular", label: "综合热门" },
            { key: "all", label: "全站排行榜" },
            { key: "animation", label: "动画" },
            { key: "music", label: "音乐" },
            { key: "game", label: "游戏" },
            { key: "entertainment", label: "娱乐" },
            { key: "tech", label: "科技" },
            { key: "film", label: "影视" },
            { key: "kichiku", label: "鬼畜" },
            { key: "dance", label: "舞蹈" },
            { key: "fashion", label: "时尚" },
            { key: "life", label: "生活" },
            { key: "guochuang", label: "国创相关" },
            { key: "knowledge", label: "知识" },
            { key: "food", label: "美食" },
            { key: "animals", label: "动物圈" },
            { key: "auto", label: "汽车" },
            { key: "sports", label: "运动" },
          ],
        },
      ],
      publicAvailable: false,
      displayAvailable: true,
    },
  ],
};
applyTrendsSourceCatalog(bilibiliCatalog);
assert.equal(getDefaultSourceSubtype("bilibili"), "popular");
assert.equal(
  resolveTrendsCatalogVariant("bilibili", { type: "weekly" }),
  undefined,
  "Bilibili user-facing variants must not be interpreted through the Trends partition namespace",
);
assert.deepEqual(
  getSourceSubtypeGroups("bilibili").flatMap((group) =>
    group.items.map((item) => item.value),
  ),
  bilibiliStaticValues,
  "Bilibili remote partition Catalog must not override the five user-facing same-origin rankings",
);

console.log("[trends-catalog-contract] dynamic projection, selector gating and fail-closed fallback verified");

const vueFiles = [];
const walkVueFiles = (directory) => {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) walkVueFiles(fullPath);
    else if (entry.isFile() && entry.name.endsWith(".vue")) vueFiles.push(fullPath);
  }
};
walkVueFiles(fileURLToPath(new URL("../src", import.meta.url)));
const dynamicSubtypeGetterPattern = /getSourceSubtypeGroups\(|getSourceSubtypeOptions\(|getDefaultSourceSubtype\(|resolveTrendsCatalogVariant\(/;
const subtypeConsumers = vueFiles.filter((file) =>
  dynamicSubtypeGetterPattern.test(fs.readFileSync(file, "utf8")),
);
assert.ok(subtypeConsumers.length > 0, "expected at least one runtime subtype catalog consumer");
for (const file of subtypeConsumers) {
  const source = fs.readFileSync(file, "utf8");
  assert.match(
    source,
    /import\s*\{\s*useTrendsCatalogRevision\s*\}\s*from\s*["']@\/composables\/useTrendsCatalogRevision["']/,
    `${path.relative(process.cwd(), file)} reads the remote subtype catalog without importing the reactive catalog revision composable`,
  );
  assert.match(
    source,
    /useTrendsCatalogRevision\(\)/,
    `${path.relative(process.cwd(), file)} imports but does not activate the reactive catalog revision composable`,
  );
}
const revisionComposable = fs.readFileSync(
  new URL("../src/composables/useTrendsCatalogRevision.js", import.meta.url),
  "utf8",
);
assert.match(revisionComposable, /subscribeTrendsSourceCatalog/, "catalog revision composable must subscribe to remote catalog changes");
assert.match(
  revisionComposable,
  /ref\(getTrendsSourceCatalogRevision\(\)\)/,
  "catalog revision composable must start from the current remote catalog revision",
);
assert.match(
  revisionComposable,
  /unsubscribe = subscribeTrendsSourceCatalog[\s\S]{0,260}revision\.value = getTrendsSourceCatalogRevision\(\)/,
  "catalog revision composable must reconcile changes that land between setup and mounted subscription",
);
const subtypeSource = fs.readFileSync(
  new URL("../src/utils/sourceSubtypes.js", import.meta.url),
  "utf8",
);
assert.match(
  subtypeSource,
  /REMOTE_SOURCE_CATALOG_REVISION \+= 1/,
  "remote catalog changes must advance a monotonic revision snapshot",
);
assert.match(
  subtypeSource,
  /export const getTrendsSourceCatalogRevision/,
  "remote catalog revision snapshot must be readable by consumers",
);
const storeSource = fs.readFileSync(new URL("../src/store/index.js", import.meta.url), "utf8");
const sourceLogosSource = fs.readFileSync(new URL("../src/utils/sourceLogos.js", import.meta.url), "utf8");
for (const sourceKey of recentTrendsFrontendSources) {
  assert.ok(
    storeSource.includes(`"${sourceKey}"`),
    `recent Trends source ${sourceKey} must have curated frontend presentation metadata`,
  );
  assert.ok(
    sourceLogosSource.includes(`"${sourceKey}"`),
    `recent Trends source ${sourceKey} must have an explicit frontend logo mapping`,
  );
}
assert.match(storeSource, /syncTrendsCatalogSources\(\)/, "main store must merge newly admitted catalog sources");
assert.match(storeSource, /priorityTier === ["']A["'] \|\| source\.priorityTier === ["']B["']/, "catalog auto-discovery must stay limited to Tier A/B sources");
const apiSource = fs.readFileSync(new URL("../src/api/index.js", import.meta.url), "utf8");
const topicsSource = fs.readFileSync(new URL("../src/config/topics.js", import.meta.url), "utf8");
const taxonomySource = fs.readFileSync(new URL("../src/config/taxonomy-v3.js", import.meta.url), "utf8");
const directPublicApiBlock = apiSource.match(
  /const DIRECT_PUBLIC_API_SOURCES = new Set\(\[([\s\S]*?)\]\);/,
)?.[1] || "";
assert.doesNotMatch(
  storeSource,
  /name:\s*"steam-deals"/,
  "legacy steam-deals must not return as a standalone default source",
);
assert.doesNotMatch(
  directPublicApiBlock,
  /"steam-deals"/,
  "legacy steam-deals must not bypass canonical Steam through the direct API allowlist",
);
assert.match(
  topicsSource,
  /GAME_DEAL_SOURCE_IDS[\s\S]*?"steam"/,
  "game deals topic must consume canonical Steam",
);
assert.doesNotMatch(
  topicsSource.match(/GAME_DEAL_SOURCE_IDS = \[([\s\S]*?)\];/)?.[1] || "",
  /"steam-deals"/,
  "game deals topic must not contain the legacy Steam source",
);
assert.match(
  taxonomySource,
  /"steam":\s*\["games-deals",\s*"life-deals"\]/,
  "canonical Steam must project to game deals and life deals",
);
assert.match(
  apiSource,
  /const LOCAL_RANKING_ADAPTER_SOURCES = new Set\(\[[\s\S]{0,160}"bilibili"[\s\S]{0,80}\]\);/,
  "Bilibili user-facing rankings must remain owned by the same-origin adapter",
);
assert.match(
  apiSource,
  /const useLocalRankingAdapter = LOCAL_RANKING_ADAPTER_SOURCES\.has\(type\)[\s\S]{0,1400}catalogReadSurface \|\| \(!hasIndependentRankingAdapter\(type\) && TRENDS_READ_SOURCES\.has\(type\) \? "public" : null\)/,
  "catalog-declared read surfaces must outrank the legacy Public Feed allowlist, while local adapters bypass both",
);
assert.match(apiSource, /getTrendsCatalogReadSurface\(type\)/, "catalog-managed sources must resolve an explicit readable surface");
assert.match(
  apiSource,
  /const TRENDS_DISPLAY_LEGACY_FALLBACK_VARIANTS = new Map\(\[[\s\S]{0,180}"openrouter-rankings"[\s\S]{0,80}"models-week"/,
  "OpenRouter models-week may use the same-origin legacy adapter only as a bounded Display migration fallback",
);
assert.match(
  apiSource,
  /readSurface === "display"[\s\S]{0,120}canUseDisplayLegacyFallback\(type, params\)[\s\S]{0,100}mayUseVerifiedLegacyOnDisplayOutage\(\{[\s\S]{0,600}!allowDisplayLegacyFallback[\s\S]{0,120}readSurface === "display"/,
  "Display-only reads must remain fail-closed except named migration variants and verified transport-outage recovery",
);
assert.match(apiSource, /if \(isTrendsExplicitReadDenial\(error\)\) throw error;/,
  "the active getHotListsWithFallback catch must honor Public and Display 4xx and schema denials");
for (const surface of ["public", "display"]) {
  for (const deniedCode of [400, 401, 403, 404, 409, 422, 429]) {
    const denial = new Error(`trends_${surface}_http_${deniedCode}`);
    denial.status = deniedCode;
    assert.equal(isTrendsExplicitReadDenial(denial), true,
      surface + " " + deniedCode + " must NEVER reach the legacy fallback");
  }
  assert.equal(isTrendsExplicitReadDenial(
    new Error(`trends_${surface}_invalid_payload`)), true,
    "invalid provider JSON must never be treated as a successful legacy read");
}
assert.equal(isTrendsExplicitReadDenial(new Error("trends_variant_not_enabled")), true);
assert.equal(isTrendsExplicitReadDenial(Object.assign(
  new Error("Opaque denial"), {status:403})), true);
for (const name of ["trends_public_http_502", "trends_display_http_502",
  "trends_public_api_unavailable"]) {
  assert.equal(isTrendsExplicitReadDenial(new Error(name)), false,
    name + " must retain bounded existing outage recovery");
}
const outage502 = new Error("trends_display_http_502");
for (const [source, variant] of [
  ["douyin", "hot"], ["weibo", "hot"], ["baidu", "realtime"],
  ["zhihu", "hot"], ["toutiao", "hot"], ["qq-news", "hot"],
]) {
  assert.equal(mayUseVerifiedLegacyOnDisplayOutage({
    source, params: { type: variant }, error: outage502,
    catalogVariant: variant, catalogVariantApproved: true,
  }), true, source + " should recover the verified default hotspot variant only");
}
for (const denied of [
  new Error("trends_display_http_401"),
  new Error("trends_display_http_403"),
  new Error("trends_display_http_404"),
  new Error("trends_display_invalid_payload"),
]) {
  assert.equal(isTrendsTransportOutage(denied), false, "admission/contract errors must not fall back");
  assert.equal(mayUseVerifiedLegacyOnDisplayOutage({
    source: "douyin", params: { type: "hot" }, error: denied,
    catalogVariant: "hot", catalogVariantApproved: true,
  }), false);
}
for (const [source, type, catalogVariant, approved] of [
  ["douyin", "challenge", "challenge", true],
  ["baidu", "movie", "movie", true],
  ["qq-news", "sports", "sports", true],
  ["douyin", "hot", null, false],
  ["douyin", "hot", "hot", false],
  ["unreviewed", "hot", "hot", true],
]) {
  assert.equal(mayUseVerifiedLegacyOnDisplayOutage({
    source, params: { type }, error: outage502,
    catalogVariant, catalogVariantApproved: approved,
  }), false, "unknown/denied/subtype mismatch must remain unavailable");
}
assert.equal(mayUseVerifiedLegacyOnDisplayOutage({
  source: "douyin", params: { type: "hot" },
  error: Object.assign(new Error("timed out"), { name: "AbortError" }),
  catalogVariant: "hot", catalogVariantApproved: true,
}), true, "bounded transport timeout may recover a previously admitted default hotspot");

assert.doesNotMatch(
  apiSource,
  /TRENDS_DISPLAY_LEGACY_FALLBACK_VARIANTS[\s\S]{0,220}"market-share"/,
  "OpenRouter legacy fallback must not silently bless unimplemented catalog variants",
);
assert.match(apiSource, /TRENDS_DISPLAY_API/, "frontend ranking transport must support the bounded Public Display API");
const catalogLoaderSource = fs.readFileSync(new URL("../src/api/trendsCatalog.js", import.meta.url), "utf8");
// Verify actual first-party same-surface Catalog transport recovery. The
// browser fallback may use ONLY the owner's CORS-admitted API host after
// proxy 5xx/transport failure, not a 403/404 or an invalid provider body.
const trustedCatalogPredicate = catalogLoaderSource.match(
  /const mayReadDirectCatalog = \(url\) => \{[\s\S]*?\n\};/)?.[0];
const catalogTransportPredicate = catalogLoaderSource.match(
  /const isCatalogTransportFailure = \(error\) =>[\s\S]*?;\n/)?.[0];
const actualCatalogFetcher = catalogLoaderSource.match(
  /const fetchJsonCatalog = async \(url, \{ force = false \} = \{\}\) => \{[\s\S]*?\n\};/)?.[0];
assert.ok(trustedCatalogPredicate && catalogTransportPredicate && actualCatalogFetcher);
const remoteCatalogFixture = {sources:[{key:"douyin",defaultVariant:"hot"}]};
let proxyResponse = 502;
let directPayloadValid = true;
let catalogFetchHistory = [];
const catalogReadFixture = new Function(
  "fetch", "catalogReadUrl", "DIRECTORY_API", "PUBLIC_API", "DISPLAY_API",
  [trustedCatalogPredicate,catalogTransportPredicate,actualCatalogFetcher,
    "return fetchJsonCatalog;"].join("\n").replaceAll("import.meta.env.PROD","true"))(
  async (target, options) => {
    const href = String(target);
    catalogFetchHistory.push({url:href,credentials:options.credentials,redirect:options.redirect});
    if (href.startsWith("/api/")) {
      if (proxyResponse === 200) return new Response('{"unexpected":true}',{status:200});
      return new Response('{"error":"transport/denial"}',{status:proxyResponse});
    }
    return new Response(JSON.stringify(directPayloadValid ? remoteCatalogFixture : {invalid:true}),{status:200});
  },
  () => "/api/trends-catalog?surface=display",
  "https://api.wpbetter.cn/trends",
  "https://api.wpbetter.cn/trends/public/v1",
  "https://api.wpbetter.cn/trends/display/v1",
);
for (const path of [
  "https://api.wpbetter.cn/trends/public/v1/catalog",
  "https://api.wpbetter.cn/trends/display/v1/catalog",
]) {
  proxyResponse = 502;catalogFetchHistory=[];
  assert.deepEqual(await catalogReadFixture(path),remoteCatalogFixture);
  assert.equal(catalogFetchHistory.length,2);
  assert.equal(catalogFetchHistory[1].url,path);
  assert.equal(catalogFetchHistory[1].credentials,"omit");
  assert.equal(catalogFetchHistory[1].redirect,"error");
}
for (const deniedStatus of [401,403,404]) {
  proxyResponse=deniedStatus;catalogFetchHistory=[];
  await assert.rejects(catalogReadFixture("https://api.wpbetter.cn/trends/display/v1/catalog"),
    new RegExp("trends_catalog_http_"+deniedStatus));
  assert.equal(catalogFetchHistory.length,1,
    "direct catalog must never override primary admission denial");
}
proxyResponse=200;catalogFetchHistory=[];
await assert.rejects(catalogReadFixture("https://api.wpbetter.cn/trends/display/v1/catalog"),
  /trends_catalog_invalid_payload/);
assert.equal(catalogFetchHistory.length,1);
proxyResponse=502;catalogFetchHistory=[];
await assert.rejects(catalogReadFixture("https://untrusted.invalid/trends/display/v1/catalog"),
  /trends_catalog_http_502/);
assert.equal(catalogFetchHistory.length,1,
  "untrusted provider must not receive a fallback direct fetch");
console.log("DIRECT_CATALOG_OUTAGE_RECOVERY_OK: two official surfaces, 4xx and schema fail closed, no third-party/credentials");
// Browser localStorage can retain a poisoned Directory-only Catalog from
// earlier visits, even after the new HTTP outage guard is deployed.
const cachedCatalogClosure = catalogLoaderSource.match(/const cachedCatalog = \(\) => \{[\s\S]*?\n\};/)?.[0];
assert.ok(cachedCatalogClosure);
const readCachedFixture = (catalog) =>
  new Function("localStorage", "CACHE_KEY", "OUTAGE_RECOVERABLE_LEGACY_SOURCES",
    cachedCatalogClosure + "\nreturn cachedCatalog;")(
    {getItem: () => JSON.stringify({storedAt: Date.now(),catalog})},
    "dailyhot:trends-source-catalog:v4",
    new Set(["douyin","weibo","baidu","zhihu","toutiao","qq-news"]),
  )();
assert.equal(readCachedFixture({sources:[{key:"douyin",publicAvailable:false,displayAvailable:false}]}), null,
  "poisoned persisted homepage Catalog must not clear the homepage again");
assert.equal(readCachedFixture({sources:[{key:"xiaohongshu",publicAvailable:false,displayAvailable:false}]}).catalog.sources[0].key,
  "xiaohongshu", "non-legacy denied cached Catalog must preserve its fail-closed admission history");
assert.equal(readCachedFixture({sources:[{key:"weibo",publicAvailable:true,displayAvailable:false}]}).catalog.sources[0].key,
  "weibo", "legitimately readable cached Catalog must remain reusable");
// Reproduce the actual outage: Directory HTTP200 but BOTH read surfaces
// HTTP502. Such metadata must not wipe legacy homepage source cards.
const fetchCatalogClosure = catalogLoaderSource.match(/const fetchCatalog = async \(\) => \{[\s\S]*?\n\};/)?.[0];
assert.ok(fetchCatalogClosure, "loader recovery path must be executable as a regression fixture");
let readableSurfaceUp = false;
let appliedCatalogCount = 0;
let mergedCatalogCount = 0;
const directoryFixture = {sources: [{key:"douyin",defaultVariant:"hot"}]};
const simulateFetchCatalog = new Function(
  "fetchJsonCatalog","DIRECTORY_API","PUBLIC_API","DISPLAY_API",
  "fetchSurfaceStatus","cachedCatalog","mergeDirectoryAndReadCatalogs",
  "applyTrendsSourceCatalog","persistCatalog","catalogMatchesSurfaceStatus",
  "mergedCatalogSurfaceMatchesStatus",
  fetchCatalogClosure + "\nreturn fetchCatalog;",
)(
  async (url) => url.endsWith("/catalog.json") ? directoryFixture
    : url.endsWith("/catalog") && readableSurfaceUp ? directoryFixture : null,
  "https://down.example/trends",
  "https://down.example/trends/public/v1",
  "https://down.example/trends/display/v1",
  async () => null, () => null,
  ({directoryCatalog}) => { mergedCatalogCount += 1; return directoryCatalog; },
  () => { appliedCatalogCount += 1; }, () => {},
  () => true, () => true,
);
await assert.rejects(simulateFetchCatalog, /trends_read_catalog_surfaces_unavailable/,
  "a directory-only result must not remove every legacy homepage card");
assert.equal(mergedCatalogCount, 0);
assert.equal(appliedCatalogCount, 0,
  "a failed read surface must preserve the last coherent Catalog/static sources");
readableSurfaceUp = true;
assert.equal(await simulateFetchCatalog(), directoryFixture);
assert.equal(mergedCatalogCount, 1);
assert.equal(appliedCatalogCount, 1,
  "a genuinely readable surface should continue applying its admitted Catalog");
assert.match(
  catalogLoaderSource,
  /dailyhot:trends-source-catalog:v4/,
  "frontend catalog cache version must invalidate pre-recovery browser snapshots",
);
assert.match(
  catalogLoaderSource,
  /const catalogRefreshUrl = \(url, force = false\) =>[\s\S]{0,360}Math\.floor\(Date\.now\(\) \/ REVALIDATE_MS\)/,
  "catalog revalidation must use a bounded revision bucket instead of reusing a one-hour browser-cached URL",
);
assert.match(
  catalogLoaderSource,
  /return await attempt\(catalogReadUrl\(url, force\)\);/,
  "every remote catalog must first use the cache-busted same-origin proxy; direct is a bounded outage-only recovery",
);
assert.match(
  catalogLoaderSource,
  /STATUS_API[\s\S]{0,1200}cache: "no-store"/,
  "catalog loader must compare cached/catalog responses with the live no-store Trends status surface",
);
assert.match(
  catalogLoaderSource,
  /First-party Display Catalog does not match live status; forcing a fresh catalog read/,
  "an HTTP-200 but stale/shrunken Display catalog must trigger one forced fresh read",
);
assert.match(
  catalogLoaderSource,
  /mergedCatalogSurfaceMatchesStatus\([\s\S]{0,260}"displayAvailable"/,
  "a cached Display surface may be reused only when its counts match the live service status",
);
assert.match(catalogLoaderSource, /DIRECTORY_API/, "frontend catalog loader must consume the full Trends directory");
const listViewSource = fs.readFileSync(new URL("../src/views/List.vue", import.meta.url), "utf8");
assert.match(listViewSource, /const ensureRouteSourceExists = async \(\) =>/, "rank pages must await catalog authority before replacing removed source routes");
assert.match(listViewSource, /await preloadTrendsSourceCatalog\(\{ waitForRevalidation: true \}\)/,
  "XHS direct entry must not redirect before authoritative Display catalog admission");
assert.match(listViewSource, /changeType\(fallbackSource\.name, true\)/, "removed source routes must replace history with a readable fallback");
assert.match(listViewSource, /const navigate = replace \? router\.replace : router\.push/, "source navigation must support replace semantics for stale routes");
assert.match(listViewSource, /if \(!\(await ensureRouteSourceExists\(\)\)\) return;\s*if \(isReadingRoute\(\)\) getHotListsData\(listType\.value\)/,
  "initial rank mount must await verified route admission and remain active before loading data");
assert.match(catalogLoaderSource, /DISPLAY_API/, "frontend catalog loader must consume the Public Display catalog");
assert.match(
  catalogLoaderSource,
  /mergeDirectoryAndReadCatalogs/,
  "frontend catalog loader must delegate surface-aware source merging to the shared helper",
);
const surfaceMergeSource = fs.readFileSync(
  new URL("../src/utils/trendsCatalogSurfaceMerge.mjs", import.meta.url),
  "utf8",
);
assert.match(
  surfaceMergeSource,
  /publicAvailable/,
  "surface merge helper must preserve Public Feed admission separately from directory discovery",
);
assert.match(
  surfaceMergeSource,
  /displayAvailable/,
  "surface merge helper must preserve Public Display admission separately from Public Feed",
);
assert.match(
  surfaceMergeSource,
  /cachedSources/,
  "surface merge helper must preserve the last readable surface subset when a read catalog is temporarily unavailable",
);
console.log(`[trends-catalog-contract] ${subtypeConsumers.length} runtime UI consumers use the reactive catalog revision contract`);
