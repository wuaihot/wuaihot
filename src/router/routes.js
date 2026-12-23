import {
  AI_QUOTA_RADAR_METADATA,
  AI_QUOTA_VENDOR_METADATA,
  AI_TOPIC_METADATA,
  CHIGUA_TOPIC_METADATA,
  GAME_DEALS_TOPIC_METADATA,
  GTA6_RADAR_METADATA,
  GTA6_SUBROUTE_METADATA,
  WOOL_TOPIC_METADATA,
} from "@/config/site-metadata.mjs";
import { AGGREGATED_TOPIC_LIST, getAggregatedTopicMeta } from "@/config/aggregatedTopics";

const localePattern = ":lang(en|zh-tw|ja|ko)";

const routes = [
  // 首页
  {
    path: "/",
    name: "home",
    meta: {
      title: "首页",
      seoTitle: "今日热榜 - 全网热搜与实时热点聚合 | 吾爱热榜",
      description:
        "今日热榜聚合微博、百度、知乎、抖音、B站、头条等平台的全网热搜与实时热点。一站看全网，覆盖新闻、科技、AI、财经、文娱、游戏、体育、生活等分类，支持榜单切换与实时更新。",
      keywords:
        "今日热榜,全网热搜,实时热点,热榜聚合,微博热搜,百度热搜,知乎热榜,抖音热榜,吾爱热榜,wuaihot",
      jsonLd: ({ siteUrl, description }) => ({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "吾爱热榜",
        alternateName: "wuaihot",
        url: siteUrl || "/",
        description,
        inLanguage: "zh-CN",
      }),
    },
    component: () => import("@/views/Home.vue"),
  },
  {
    path: `/${localePattern}`,
    name: "home-locale",
    meta: {
      title: "首页",
      seoTitle: "今日热榜 - 全网热搜与实时热点聚合 | 吾爱热榜",
      description:
        "今日热榜聚合微博、百度、知乎、抖音、B站、头条等平台的全网热搜与实时热点。一站看全网，覆盖新闻、科技、AI、财经、文娱、游戏、体育、生活等分类，支持榜单切换与实时更新。",
      keywords:
        "今日热榜,全网热搜,实时热点,热榜聚合,微博热搜,百度热搜,知乎热榜,抖音热榜,吾爱热榜,wuaihot",
      jsonLd: ({ siteUrl, description }) => ({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "吾爱热榜",
        alternateName: "wuaihot",
        url: siteUrl || "/",
        description,
        inLanguage: "zh-CN",
      }),
    },
    component: () => import("@/views/Home.vue"),
  },
  {
    path: "/category/:categorySlug",
    name: "category",
    meta: {
      title: "分类热榜",
      seoTitle: "分类热榜 - 今日热榜",
      description: "按分类浏览实时热榜内容。",
      keywords: "分类热榜,实时热榜,热点分类",
    },
    component: () => import("@/views/Home.vue"),
  },
  {
    path: `/${localePattern}/category/:categorySlug`,
    name: "category-locale",
    meta: {
      title: "分类热榜",
      seoTitle: "分类热榜 - 今日热榜",
      description: "按分类浏览实时热榜内容。",
      keywords: "分类热榜,实时热榜,热点分类",
    },
    component: () => import("@/views/Home.vue"),
  },
  {
    path: "/event/:eventSlug",
    name: "event",
    meta: {
      title: "赛事中心",
      seoTitle: "大型赛事中心 - 奖牌榜、赛程与官方资讯 | 吾爱热榜",
      description:
        "大型赛事中心聚合官方赛事资料、奖牌榜、实时赛程、比赛结果与官方资讯。",
      keywords: "赛事中心,亚运会,奖牌榜,赛程,比赛结果,体育赛事",
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/EventPage.vue"),
  },
  {
    path: `/${localePattern}/event/:eventSlug`,
    name: "event-locale",
    meta: {
      title: "赛事中心",
      seoTitle: "Major Events - Medals, Schedule & Official News | wuaihot",
      description:
        "Follow major events with official event facts, medal standings, schedules, results and official news.",
      keywords: "major events,Asian Games,medal table,schedule,results,sports",
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/EventPage.vue"),
  },
  {
    path: "/topic/chigua",
    name: "chigua-topic",
    meta: {
      title: "全网热议事件雷达",
      seoTitle: ({ locale }) =>
        (CHIGUA_TOPIC_METADATA[locale] || CHIGUA_TOPIC_METADATA["zh-CN"])
          .seoTitle,
      description: ({ locale }) =>
        (CHIGUA_TOPIC_METADATA[locale] || CHIGUA_TOPIC_METADATA["zh-CN"])
          .seoDescription,
      keywords: ({ locale }) =>
        (CHIGUA_TOPIC_METADATA[locale] || CHIGUA_TOPIC_METADATA["zh-CN"])
          .seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/ChiguaTopic.vue"),
  },
  {
    path: `/${localePattern}/topic/chigua`,
    name: "chigua-topic-locale",
    meta: {
      title: "全网热议事件雷达",
      seoTitle: ({ locale }) =>
        (CHIGUA_TOPIC_METADATA[locale] || CHIGUA_TOPIC_METADATA["zh-CN"])
          .seoTitle,
      description: ({ locale }) =>
        (CHIGUA_TOPIC_METADATA[locale] || CHIGUA_TOPIC_METADATA["zh-CN"])
          .seoDescription,
      keywords: ({ locale }) =>
        (CHIGUA_TOPIC_METADATA[locale] || CHIGUA_TOPIC_METADATA["zh-CN"])
          .seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/ChiguaTopic.vue"),
  },
  {
    path: "/topic/ai",
    name: "ai-topic",
    meta: {
      title: "AI 圈重大事件与爆火趋势",
      seoTitle: ({ locale }) =>
        (AI_TOPIC_METADATA[locale] || AI_TOPIC_METADATA["zh-CN"]).seoTitle,
      description: ({ locale }) =>
        (AI_TOPIC_METADATA[locale] || AI_TOPIC_METADATA["zh-CN"])
          .seoDescription,
      keywords: ({ locale }) =>
        (AI_TOPIC_METADATA[locale] || AI_TOPIC_METADATA["zh-CN"]).seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/AiTopic.vue"),
  },
  {
    path: `/${localePattern}/topic/ai`,
    name: "ai-topic-locale",
    meta: {
      title: "AI 圈重大事件与爆火趋势",
      seoTitle: ({ locale }) =>
        (AI_TOPIC_METADATA[locale] || AI_TOPIC_METADATA["zh-CN"]).seoTitle,
      description: ({ locale }) =>
        (AI_TOPIC_METADATA[locale] || AI_TOPIC_METADATA["zh-CN"])
          .seoDescription,
      keywords: ({ locale }) =>
        (AI_TOPIC_METADATA[locale] || AI_TOPIC_METADATA["zh-CN"]).seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/AiTopic.vue"),
  },
  {
    path: "/ai-quota-radar",
    name: "ai-quota-radar",
    meta: {
      title: "AI 额度重置雷达",
      seoTitle: ({ locale }) =>
        (AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"])
          .seoTitle,
      description: ({ locale }) =>
        (AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"])
          .seoDescription,
      keywords: ({ locale }) =>
        (AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"])
          .seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/AiQuotaRadar.vue"),
  },
  {
    path: `/${localePattern}/ai-quota-radar`,
    name: "ai-quota-radar-locale",
    meta: {
      title: "AI 额度重置雷达",
      seoTitle: ({ locale }) =>
        (AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"])
          .seoTitle,
      description: ({ locale }) =>
        (AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"])
          .seoDescription,
      keywords: ({ locale }) =>
        (AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"])
          .seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/AiQuotaRadar.vue"),
  },
  {
    path: "/ai-quota-radar/codex",
    redirect: (to) => ({
      name: "ai-quota-radar-vendor",
      params: { vendorSlug: "chatgpt" },
      query: to.query,
    }),
  },
  {
    path: `/${localePattern}/ai-quota-radar/codex`,
    redirect: (to) => ({
      name: "ai-quota-radar-vendor-locale",
      params: { lang: to.params.lang, vendorSlug: "chatgpt" },
      query: to.query,
    }),
  },
  {
    path: "/ai-quota-radar/:vendorSlug(antigravity|chatgpt|claude|grok)",
    name: "ai-quota-radar-vendor",
    meta: {
      title: "AI 额度重置雷达",
      seoTitle: ({ locale, route }) => {
        const meta = AI_QUOTA_VENDOR_METADATA[String(route?.params?.vendorSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"]).seoTitle;
      },
      description: ({ locale, route }) => {
        const meta = AI_QUOTA_VENDOR_METADATA[String(route?.params?.vendorSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"]).seoDescription;
      },
      keywords: ({ locale, route }) => {
        const meta = AI_QUOTA_VENDOR_METADATA[String(route?.params?.vendorSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"]).seoKeywords;
      },
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/AiQuotaRadar.vue"),
  },
  {
    path: `/${localePattern}/ai-quota-radar/:vendorSlug(antigravity|chatgpt|claude|grok)`,
    name: "ai-quota-radar-vendor-locale",
    meta: {
      title: "AI 额度重置雷达",
      seoTitle: ({ locale, route }) => {
        const meta = AI_QUOTA_VENDOR_METADATA[String(route?.params?.vendorSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"]).seoTitle;
      },
      description: ({ locale, route }) => {
        const meta = AI_QUOTA_VENDOR_METADATA[String(route?.params?.vendorSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"]).seoDescription;
      },
      keywords: ({ locale, route }) => {
        const meta = AI_QUOTA_VENDOR_METADATA[String(route?.params?.vendorSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || AI_QUOTA_RADAR_METADATA[locale] || AI_QUOTA_RADAR_METADATA["zh-CN"]).seoKeywords;
      },
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/AiQuotaRadar.vue"),
  },
  {
    path: "/gta6",
    name: "gta6-radar",
    meta: {
      title: "GTA 6 专题",
      seoTitle: ({ locale }) =>
        (GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoTitle,
      description: ({ locale }) =>
        (GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoDescription,
      keywords: ({ locale }) =>
        (GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/Gta6Radar.vue"),
  },
  {
    path: `/${localePattern}/gta6`,
    name: "gta6-radar-locale",
    meta: {
      title: "GTA 6 专题",
      seoTitle: ({ locale }) =>
        (GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoTitle,
      description: ({ locale }) =>
        (GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoDescription,
      keywords: ({ locale }) =>
        (GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/Gta6Radar.vue"),
  },
  {
    path: "/gta-6",
    redirect: (to) => ({ path: "/gta6", query: to.query }),
  },
  {
    path: `/${localePattern}/gta-6`,
    redirect: (to) => ({ path: `/${to.params.lang}/gta6`, query: to.query }),
  },
  {
    path: "/topic/gta6",
    redirect: (to) => ({ path: "/gta6", query: to.query }),
  },
  {
    path: `/${localePattern}/topic/gta6`,
    redirect: (to) => ({ path: `/${to.params.lang}/gta6`, query: to.query }),
  },
  {
    path: "/gta6/:sectionSlug(pc-port|fps-unlock|topics|guides|directory)",
    name: "gta6-radar-section",
    meta: {
      title: "GTA 6 专题",
      seoTitle: ({ locale, route }) => {
        const meta = GTA6_SUBROUTE_METADATA[String(route?.params?.sectionSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoTitle;
      },
      description: ({ locale, route }) => {
        const meta = GTA6_SUBROUTE_METADATA[String(route?.params?.sectionSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoDescription;
      },
      keywords: ({ locale, route }) => {
        const meta = GTA6_SUBROUTE_METADATA[String(route?.params?.sectionSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoKeywords;
      },
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/Gta6Radar.vue"),
  },
  {
    path: `/${localePattern}/gta6/:sectionSlug(pc-port|fps-unlock|topics|guides|directory)`,
    name: "gta6-radar-section-locale",
    meta: {
      title: "GTA 6 专题",
      seoTitle: ({ locale, route }) => {
        const meta = GTA6_SUBROUTE_METADATA[String(route?.params?.sectionSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoTitle;
      },
      description: ({ locale, route }) => {
        const meta = GTA6_SUBROUTE_METADATA[String(route?.params?.sectionSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoDescription;
      },
      keywords: ({ locale, route }) => {
        const meta = GTA6_SUBROUTE_METADATA[String(route?.params?.sectionSlug || "")] || {};
        return (meta[locale] || meta["zh-CN"] || GTA6_RADAR_METADATA[locale] || GTA6_RADAR_METADATA["zh-CN"]).seoKeywords;
      },
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/Gta6Radar.vue"),
  },
  {
    path: "/topic/wool",
    name: "wool-topic",
    meta: {
      title: "实时羊毛专题",
      seoTitle: ({ locale }) =>
        (WOOL_TOPIC_METADATA[locale] || WOOL_TOPIC_METADATA["zh-CN"]).seoTitle,
      description: ({ locale }) =>
        (WOOL_TOPIC_METADATA[locale] || WOOL_TOPIC_METADATA["zh-CN"])
          .seoDescription,
      keywords: ({ locale }) =>
        (WOOL_TOPIC_METADATA[locale] || WOOL_TOPIC_METADATA["zh-CN"])
          .seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/WoolTopic.vue"),
  },
  {
    path: `/${localePattern}/topic/wool`,
    name: "wool-topic-locale",
    meta: {
      title: "实时羊毛专题",
      seoTitle: ({ locale }) =>
        (WOOL_TOPIC_METADATA[locale] || WOOL_TOPIC_METADATA["zh-CN"]).seoTitle,
      description: ({ locale }) =>
        (WOOL_TOPIC_METADATA[locale] || WOOL_TOPIC_METADATA["zh-CN"])
          .seoDescription,
      keywords: ({ locale }) =>
        (WOOL_TOPIC_METADATA[locale] || WOOL_TOPIC_METADATA["zh-CN"])
          .seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/WoolTopic.vue"),
  },
  ...AGGREGATED_TOPIC_LIST.flatMap((topic) => {
    const buildMeta = () => ({
      topicId: topic.id,
      title: topic.meta["zh-CN"].title,
      seoTitle: ({ locale }) => `${(getAggregatedTopicMeta(topic.id, locale) || topic.meta["zh-CN"]).title} | ${locale === "en" ? "wuaihot" : "吾爱热榜"}`,
      description: ({ locale }) => (getAggregatedTopicMeta(topic.id, locale) || topic.meta["zh-CN"]).description,
      jsonLd: ({ canonical, title, description }) => ({ "@context": "https://schema.org", "@type": "CollectionPage", name: title, description, url: canonical }),
    });
    return [
      { path: topic.path, name: topic.routeNames[0], meta: buildMeta(), component: () => import("@/views/AggregatedTopic.vue") },
      { path: `/${localePattern}${topic.path}`, name: topic.routeNames[1], meta: buildMeta(), component: () => import("@/views/AggregatedTopic.vue") },
    ];
  }),
  {
    path: "/topic/game-deals",
    name: "game-deals-topic",
    meta: {
      title: "实时游戏优惠",
      seoTitle: ({ locale }) =>
        (
          GAME_DEALS_TOPIC_METADATA[locale] ||
          GAME_DEALS_TOPIC_METADATA["zh-CN"]
        ).seoTitle,
      description: ({ locale }) =>
        (
          GAME_DEALS_TOPIC_METADATA[locale] ||
          GAME_DEALS_TOPIC_METADATA["zh-CN"]
        ).seoDescription,
      keywords: ({ locale }) =>
        (
          GAME_DEALS_TOPIC_METADATA[locale] ||
          GAME_DEALS_TOPIC_METADATA["zh-CN"]
        ).seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/GameDealsTopic.vue"),
  },
  {
    path: `/${localePattern}/topic/game-deals`,
    name: "game-deals-topic-locale",
    meta: {
      title: "实时游戏优惠",
      seoTitle: ({ locale }) =>
        (
          GAME_DEALS_TOPIC_METADATA[locale] ||
          GAME_DEALS_TOPIC_METADATA["zh-CN"]
        ).seoTitle,
      description: ({ locale }) =>
        (
          GAME_DEALS_TOPIC_METADATA[locale] ||
          GAME_DEALS_TOPIC_METADATA["zh-CN"]
        ).seoDescription,
      keywords: ({ locale }) =>
        (
          GAME_DEALS_TOPIC_METADATA[locale] ||
          GAME_DEALS_TOPIC_METADATA["zh-CN"]
        ).seoKeywords,
      jsonLd: ({ canonical, title, description }) => ({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        description,
        url: canonical,
      }),
    },
    component: () => import("@/views/GameDealsTopic.vue"),
  },
  // 新闻列表
  {
    path: "/list",
    name: "list-legacy",
    meta: {
      title: "新闻列表",
      seoTitle: "热榜列表 - 今日热榜",
      description:
        "按平台查看实时热榜排行，覆盖微博、知乎、抖音、B站等热门站点，支持分页与快速跳转。",
      keywords: "热榜列表,热门榜单,实时排行,微博热搜,知乎热榜,抖音热榜,B站热榜",
    },
    component: () => import("@/views/List.vue"),
  },
  {
    path: "/rank/:sourceSlug/:subtypeSlug?",
    name: "list",
    meta: {
      title: "新闻列表",
      seoTitle: "热榜列表 - 今日热榜",
      description:
        "按平台查看实时热榜排行，覆盖微博、知乎、抖音、B站等热门站点，支持分页与快速跳转。",
      keywords: "热榜列表,热门榜单,实时排行,微博热搜,知乎热榜,抖音热榜,B站热榜",
    },
    component: () => import("@/views/List.vue"),
  },
  {
    path: `/${localePattern}/rank/:sourceSlug/:subtypeSlug?`,
    name: "list-locale",
    meta: {
      title: "新闻列表",
      seoTitle: "热榜列表 - 今日热榜",
      description:
        "按平台查看实时热榜排行，覆盖微博、知乎、抖音、B站等热门站点，支持分页与快速跳转。",
      keywords: "热榜列表,热门榜单,实时排行,微博热搜,知乎热榜,抖音热榜,B站热榜",
    },
    component: () => import("@/views/List.vue"),
  },
  // 设置页
  {
    path: "/setting",
    name: "setting",
    meta: {
      title: "全局设置",
      seoTitle: "全局设置 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/Setting.vue"),
  },
  {
    path: `/${localePattern}/setting`,
    name: "setting-locale",
    meta: {
      title: "全局设置",
      seoTitle: "全局设置 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/Setting.vue"),
  },
  {
    path: "/analytics",
    name: "analytics",
    meta: {
      title: "数据统计",
      seoTitle: "数据统计 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/Analytics.vue"),
  },
  {
    path: `/${localePattern}/analytics`,
    name: "analytics-locale",
    meta: {
      title: "数据统计",
      seoTitle: "数据统计 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/Analytics.vue"),
  },
  {
    path: "/about",
    name: "about",
    meta: {
      title: "产品介绍",
      seoTitle: "wuaihot · 吾爱热榜开源产品介绍",
      robots: "index,follow",
    },
    component: () => import("@/views/About.vue"),
  },
  {
    path: `/${localePattern}/about`,
    name: "about-locale",
    meta: {
      title: "产品介绍",
      seoTitle: "wuaihot · 吾爱热榜开源产品介绍",
      robots: "index,follow",
    },
    component: () => import("@/views/About.vue"),
  },
  {
    path: "/privacy",
    name: "privacy",
    meta: {
      title: "隐私说明",
      seoTitle: "隐私说明 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/Privacy.vue"),
  },
  {
    path: `/${localePattern}/privacy`,
    name: "privacy-locale",
    meta: {
      title: "隐私说明",
      seoTitle: "隐私说明 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/Privacy.vue"),
  },
  // 测试页面
  {
    path: "/test",
    name: "test",
    meta: {
      title: "test",
      seoTitle: "测试页面 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/Test.vue"),
  },
  // 全站检索与发现页
  {
    path: "/search",
    name: "search",
    meta: {
      title: "搜索",
      seoTitle: "全站热榜与历史检索 - 今日热榜",
      seoKey: "search",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/Search.vue"),
  },
  {
    path: `/${localePattern}/search`,
    name: "search-locale",
    meta: {
      title: "Search",
      seoTitle: "Global & Historical Search - wuaihot",
      seoKey: "search",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/Search.vue"),
  },
  {
    path: `/${localePattern}/test`,
    name: "test-locale",
    meta: {
      title: "test",
      seoTitle: "测试页面 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/Test.vue"),
  },
  // 403
  {
    path: "/403",
    name: "403",
    meta: {
      title: "403",
      seoTitle: "403 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/403.vue"),
  },
  {
    path: `/${localePattern}/403`,
    name: "403-locale",
    meta: {
      title: "403",
      seoTitle: "403 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/403.vue"),
  },
  // 404
  {
    path: "/404",
    name: "404",
    meta: {
      title: "404",
      seoTitle: "404 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/404.vue"),
  },
  {
    path: `/${localePattern}/404`,
    name: "404-locale",
    meta: {
      title: "404",
      seoTitle: "404 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/404.vue"),
  },
  // 500
  {
    path: "/500",
    name: "500",
    meta: {
      title: "500",
      seoTitle: "500 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/500.vue"),
  },
  {
    path: `/${localePattern}/500`,
    name: "500-locale",
    meta: {
      title: "500",
      seoTitle: "500 - 今日热榜",
      robots: "noindex,nofollow",
    },
    component: () => import("@/views/500.vue"),
  },
  {
    path: "/:pathMatch(.*)",
    redirect: "/404",
  },
];

export default routes;
