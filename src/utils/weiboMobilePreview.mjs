export const WEIBO_MOCKUP_STORAGE_KEY = "wuaihot:source-mockup-preset";
export const WEIBO_MOCKUP_SUMMARY_KEY = "wuaihot:source-mockup-summary";
export const WEIBO_MOCKUP_CUSTOM_SIZE_KEY = "wuaihot:source-mockup-custom-size";
export const WEIBO_MOCKUP_WIDESCREEN_SIZE_KEY =
  "wuaihot:source-mockup-widescreen-size";
export const WEIBO_MOCKUP_HOST_LAYOUTS_KEY =
  "wuaihot:source-mockup-host-layouts";
export const WEIBO_MOCKUP_VIEW_MODE_KEY = "wuaihot:source-mockup-view-mode";

const IFRAME_BLOCKED_EXACT_HOSTS = new Set([
  // HTTP X-Frame-Options / CSP frame-ancestors / redirect-loop hosts
  "douyin.com",
  "www.douyin.com",
  "m.douyin.com",
  "v.douyin.com",
  "iesdouyin.com",
  "www.iesdouyin.com",
  "www.toutiao.com",
  "m.toutiao.com",
  "zhihu.com",
  "www.zhihu.com",
  "zhuanlan.zhihu.com",
  "m.zhihu.com",
  "xiaohongshu.com",
  "www.xiaohongshu.com",
  "xhslink.com",
  "kuaishou.com",
  "www.kuaishou.com",
  "m.kuaishou.com",
  "live.kuaishou.com",
  "mp.weixin.qq.com",
  "weixin.qq.com",
  "github.com",
  "gist.github.com",
  "v2ex.com",
  "www.v2ex.com",
  "news.ycombinator.com",
  "x.com",
  "twitter.com",
  "www.twitter.com",
  "mobile.twitter.com",
  "reddit.com",
  "www.reddit.com",
  "tiktok.com",
  "www.tiktok.com",
  "instagram.com",
  "www.instagram.com",
  "facebook.com",
  "www.facebook.com",
  "www.youtube.com",
  "youtu.be",
  "s.weibo.com",
  "www.producthunt.com",
  "producthunt.com",
  "new.qq.com",
  "news.qq.com",
  "view.inews.qq.com",
  "xw.qq.com",
  "www.coolapk.com",
  "coolapk.com",
  "www.yicai.com",
  "m.yicai.com",
  "www.nytimes.com",
  "cn.nytimes.com",
  "nytimes.com",
  "www.youku.com",
  "v.youku.com",
  "live.bilibili.com",
  "www.kuaikanmanhua.com",
  "kuaikanmanhua.com",
  "fanqienovel.com",
  "www.jjwxc.net",
  "jjwxc.net",
  "www.kugou.com",
  "kugou.com",
  "music.apple.com",
  "podcasts.apple.com",
  "chromewebstore.google.com",
  "marketplace.visualstudio.com",
  "greasyfork.org",
  "www.taptap.cn",
  "taptap.cn",
  "youxiputao.com",
  "www.acfun.cn",
  "acfun.cn",
  "nga.cn",
  "bbs.nga.cn",
  "ngabbs.com",
  "linux.do",
  "nodeseek.com",
  "www.nodeseek.com",
  "newsmth.net",
  "www.newsmth.net",
  "nodeloc.com",
  "www.nodeloc.com",
  "www.xiaoheihe.cn",
  "api.xiaoheihe.cn",
  "heybox.cn",
  "www.endata.com.cn",
  "piaofang.maoyan.com",
  "ys.endata.cn",
  "www.shuge.org",
  "m.douban.com",
  // JS-hostile / plugin-warning / captcha / infinite-auth-redirect hosts
  "weread.qq.com",
  "52pojie.cn",
  "www.52pojie.cn",
  "qidian.com",
  "www.qidian.com",
  "m.qidian.com",
  "51cto.com",
  "www.51cto.com",
  "ost.51cto.com",
  "baidu.com",
  "www.baidu.com",
  "m.baidu.com",
  "top.baidu.com",
  "tieba.baidu.com",
  "passport.baidu.com",
  "maoyan.com",
  "m.maoyan.com",
  // Exchanges, AI labs, global media & deal portals enforcing XFO / CSP frame-ancestors
  "hkex.com.hk",
  "www.hkex.com.hk",
  "sc.hkex.com.hk",
  "www1.hkex.com.hk",
  "hkexnews.hk",
  "www.hkexnews.hk",
  "sse.com.cn",
  "www.sse.com.cn",
  "nasdaq.com",
  "www.nasdaq.com",
  "nyse.com",
  "www.nyse.com",
  "twse.com.tw",
  "www.twse.com.tw",
  "asx.com.au",
  "www.asx.com.au",
  "www2.asx.com.au",
  "nseindia.com",
  "www.nseindia.com",
  "sec.gov",
  "www.sec.gov",
  "marketwatch.com",
  "www.marketwatch.com",
  "bloomberg.com",
  "www.bloomberg.com",
  "reuters.com",
  "www.reuters.com",
  "wsj.com",
  "www.wsj.com",
  "ft.com",
  "www.ft.com",
  "openai.com",
  "platform.openai.com",
  "chat.openai.com",
  "chatgpt.com",
  "anthropic.com",
  "www.anthropic.com",
  "claude.ai",
  "huggingface.co",
  "arxiv.org",
  "export.arxiv.org",
  "store.steampowered.com",
  "steamcommunity.com",
  "epicgames.com",
  "www.epicgames.com",
  "gg.deals",
  "www.gg.deals",
  "medium.com",
  "stackoverflow.com",
  "gitlab.com",
  "bbc.com",
  "www.bbc.com",
  "cnn.com",
  "www.cnn.com",
  "theverge.com",
  "www.theverge.com",
  "techcrunch.com",
  "arstechnica.com",
]);

const IFRAME_BLOCKED_SUFFIXES = [
  ".baidu.com",
  ".douyin.com",
  ".iesdouyin.com",
  ".xiaohongshu.com",
  ".zhihu.com",
  ".github.com",
  ".hkex.com.hk",
  ".hkexnews.hk",
  ".sse.com.cn",
  ".nasdaq.com",
  ".nyse.com",
  ".twse.com.tw",
  ".asx.com.au",
  ".nseindia.com",
  ".openai.com",
  ".anthropic.com",
  ".huggingface.co",
  ".arxiv.org",
  ".epicgames.com",
  ".bloomberg.com",
  ".reuters.com",
  ".wsj.com",
  ".ft.com",
  ".medium.com",
  ".substack.com",
  ".stackexchange.com",
];

export const WEIBO_MOCKUP_CUSTOM_BOUNDS = Object.freeze({
  minWidth: 320,
  maxWidth: 1200,
  minHeight: 420,
  maxHeight: 1080,
  defaultWidth: 380,
  defaultHeight: 670,
});

export const WEIBO_MOCKUP_WIDESCREEN_BOUNDS = Object.freeze({
  minWidth: 560,
  maxWidth: 1280,
  minHeight: 360,
  maxHeight: 900,
  defaultWidth: 960,
  defaultHeight: 540,
});

const PORTRAIT_FRIENDLY_SOURCES = new Set([
  "weibo",
  "juejin",
  "sspai",
  "jin10",
  "sina-finance-flash",
  "sina",
  "hongguo-rank",
  "qingting-audio",
  "antutu-rankings",
  "geekpark",
  "tianya",
  "hackernews",
  "hackernews-ai",
  "thehackernews",
  "hellogithub",
  "gog-deals",
  "history",
  "wikipedia",
  "toutiao",
]);

const PORTRAIT_FRIENDLY_HOSTS = new Set([
  "m.weibo.cn",
  "juejin.cn",
  "sspai.com",
  "flash.jin10.com",
  "finance.sina.cn",
  "so.sina.cn",
  "www.geekpark.net",
  "news.ycombinator.com",
  "hellogithub.com",
  "www.gog.com",
  "zh.wikipedia.org",
  "en.wikipedia.org",
  "api.toutiaoapi.com",
]);

export const WEIBO_MOCKUP_PRESETS = Object.freeze({
  phone: Object.freeze({
    id: "phone",
    width: 380,
    height: 670,
    bezelRadius: 28,
    label: Object.freeze({
      "zh-CN": "手机",
      "zh-TW": "手機",
      en: "Phone",
      ja: "スマホ",
      ko: "폰",
    }),
  }),
  tablet: Object.freeze({
    id: "tablet",
    width: 520,
    height: 740,
    bezelRadius: 20,
    label: Object.freeze({
      "zh-CN": "平板",
      "zh-TW": "平板",
      en: "Tablet",
      ja: "タブレット",
      ko: "태블릿",
    }),
  }),
  custom: Object.freeze({
    id: "custom",
    width: WEIBO_MOCKUP_CUSTOM_BOUNDS.defaultWidth,
    height: WEIBO_MOCKUP_CUSTOM_BOUNDS.defaultHeight,
    bezelRadius: 16,
    label: Object.freeze({
      "zh-CN": "自定义",
      "zh-TW": "自訂",
      en: "Custom",
      ja: "カスタム",
      ko: "사용자",
    }),
  }),
});

const parseUrlSafely = (rawUrl) => {
  const value = String(rawUrl || "").trim();
  if (!value) return null;
  try {
    return new URL(value);
  } catch {
    return null;
  }
};

const toExternalHttpsUrl = (rawUrl) => {
  const value = String(rawUrl || "").trim();
  if (!/^https?:\/\//i.test(value)) return "";
  try {
    const parsed = new URL(value);
    if (
      typeof window !== "undefined" &&
      window.location?.hostname &&
      parsed.hostname.toLowerCase() === window.location.hostname.toLowerCase()
    ) {
      return "";
    }
    if (parsed.protocol === "http:") {
      parsed.protocol = "https:";
    }
    return parsed.toString();
  } catch {
    return "";
  }
};

const extractKeywordFromContainerId = (containerId) => {
  const raw = String(containerId || "");
  if (!raw) return "";
  const match = raw.match(/(?:^|&)q=([^&]+)/);
  if (!match?.[1]) return "";
  try {
    return decodeURIComponent(match[1]).trim();
  } catch {
    return match[1].trim();
  }
};

/**
 * Extract the search keyword for a Weibo hot item from its URLs or fallback title.
 */
export const extractWeiboKeyword = (item = {}) => {
  for (const candidate of [item?.url, item?.mobileUrl]) {
    const parsed = parseUrlSafely(candidate);
    if (!parsed) continue;
    const queryQ = parsed.searchParams.get("q");
    if (queryQ && queryQ.trim()) return queryQ.trim();
    const fromContainer = extractKeywordFromContainerId(
      parsed.searchParams.get("containerid"),
    );
    if (fromContainer) return fromContainer;
  }
  return String(
    item?.originalTitle || item?.title || item?.displayTitle || "",
  ).trim();
};

/**
 * Build an HTTPS m.weibo.cn mobile URL for embedding inside the device mockup.
 */
export const buildWeiboMobileUrl = (item = {}) => {
  for (const candidate of [item?.mobileUrl, item?.url]) {
    const parsed = parseUrlSafely(candidate);
    if (parsed && parsed.hostname.toLowerCase() === "m.weibo.cn") {
      parsed.protocol = "https:";
      return parsed.toString();
    }
  }
  const keyword = extractWeiboKeyword(item);
  if (!keyword) return "";
  const containerId = `100103type=1&q=${keyword}`;
  return `https://m.weibo.cn/search?containerid=${encodeURIComponent(containerId)}`;
};

/**
 * Detect whether a target URL's host enforces X-Frame-Options / narrow frame-ancestors
 * that prevents reliable cross-origin iframe embedding.
 */
export const detectIframeBlockedHost = (rawUrl = "") => {
  const parsed = parseUrlSafely(rawUrl);
  if (!parsed) return { blocked: false, host: "" };
  const host = parsed.hostname.toLowerCase();
  if (
    host === "www.youtube.com" &&
    parsed.pathname.toLowerCase().startsWith("/embed/")
  ) {
    return { blocked: false, host };
  }
  if (IFRAME_BLOCKED_EXACT_HOSTS.has(host)) {
    return { blocked: true, host };
  }
  const suffixBlocked = IFRAME_BLOCKED_SUFFIXES.some((suffix) =>
    host.endsWith(suffix),
  );
  return { blocked: suffixBlocked, host };
};

/**
 * Extract Bilibili BV/av video identifier from common Bilibili URL formats.
 */
export const extractBilibiliVideoRef = (rawUrl = "", fallbackId = "") => {
  for (const candidate of [rawUrl, fallbackId]) {
    const text = String(candidate || "").trim();
    if (!text) continue;
    const bvMatch = text.match(/\b(BV[0-9A-Za-z]{10})\b/);
    if (bvMatch?.[1]) return { bvid: bvMatch[1], aid: "" };
    const avMatch = text.match(/(?:\/video\/|\b)(?:av)(\d+)/i);
    if (avMatch?.[1]) return { bvid: "", aid: avMatch[1] };
  }
  return { bvid: "", aid: "" };
};

/**
 * Convert Tencent News desktop/article links into mobile-formatted view.inews.qq.com WAP links.
 */
export const normalizeQqNewsMobileUrl = (rawUrl = "") => {
  const safe = toExternalHttpsUrl(rawUrl);
  if (!safe) return "";
  const parsed = parseUrlSafely(safe);
  if (!parsed) return safe;
  const host = parsed.hostname.toLowerCase();
  const cmsMatch = parsed.pathname.match(/\/(?:rain\/a|a|k|cmsid)\/([A-Za-z0-9]+)/);
  if (
    cmsMatch?.[1] &&
    (host.endsWith("qq.com") || host === "xw.qq.com" || host === "view.inews.qq.com")
  ) {
    return `https://view.inews.qq.com/k/${cmsMatch[1]}?web_channel=wap&openApp=false`;
  }
  if (host === "view.inews.qq.com") {
    parsed.searchParams.set("web_channel", "wap");
    parsed.searchParams.set("openApp", "false");
    return parsed.toString();
  }
  return safe;
};

/**
 * Extract normalized lowercase hostname from a preview URL.
 */
export const extractPreviewHost = (rawUrl = "") => {
  const parsed = parseUrlSafely(rawUrl);
  return parsed?.hostname?.toLowerCase() || "";
};

/**
 * Synthesize safe fallback external URLs for upstream feeds that omit item links (e.g. coolapk numeric ids).
 */
export const resolveSourceFallbackItemUrl = (item = {}, sourceName = "") => {
  const direct = toExternalHttpsUrl(item?.url || item?.href || item?.mobileUrl || "");
  if (direct) return direct;
  const resolvedSource = String(sourceName || item?.sourceName || "").trim().toLowerCase();
  const idText = String(item?.id || "").trim();
  if (resolvedSource === "coolapk" && /^\d+$/.test(idText)) {
    return `https://www.coolapk.com/feed/${idText}`;
  }
  return "";
};

/**
 * Decide whether the floating preview modal should default to portrait phone (~380x670)
 * or 16:9 widescreen (~960x540). Desktop UA links default to widescreen unless explicitly verified mobile-adaptive.
 */
export const resolveMockupDefaultLayout = ({
  sourceName = "",
  targetUrl = "",
  viewMode = "mobile",
  probeLayout = "",
  blocked = false,
  hostOverride = "",
} = {}) => {
  if (blocked) return "portrait";
  if (hostOverride === "portrait" || hostOverride === "widescreen") {
    return hostOverride;
  }
  if (viewMode === "desktop") return "widescreen";
  const normalizedSource = String(sourceName || "").trim().toLowerCase();
  if (normalizedSource === "bilibili") return "widescreen";
  if (PORTRAIT_FRIENDLY_SOURCES.has(normalizedSource)) {
    return "portrait";
  }
  const host = extractPreviewHost(targetUrl);
  if (PORTRAIT_FRIENDLY_HOSTS.has(host)) {
    return "portrait";
  }
  if (probeLayout === "portrait") {
    return "portrait";
  }
  return "widescreen";
};

/**
 * Resolve both mobile/embed-friendly and desktop URLs for a ranking item.
 */
export const resolveSourcePreviewUrls = (
  item = {},
  sourceName = "",
  fallbackUrl = "",
) => {
  const resolvedSource = String(sourceName || item?.sourceName || "").trim();
  const synthesizedFallback = resolveSourceFallbackItemUrl(item, resolvedSource);
  const rawDesktop = toExternalHttpsUrl(
    fallbackUrl || item?.url || item?.href || item?.mobileUrl || synthesizedFallback || "",
  );
  const rawMobile = toExternalHttpsUrl(item?.mobileUrl || "");

  if (resolvedSource === "weibo") {
    const mobileUrl = buildWeiboMobileUrl(item);
    const keyword = extractWeiboKeyword(item);
    const desktopCandidate =
      rawDesktop && parseUrlSafely(rawDesktop)?.hostname.toLowerCase() !== "m.weibo.cn"
        ? rawDesktop
        : keyword
          ? `https://s.weibo.com/weibo?q=${encodeURIComponent(keyword)}`
          : rawDesktop;
    const desktopUrl = desktopCandidate || mobileUrl;
    return {
      mobileUrl,
      desktopUrl,
      hasDistinctVariants: Boolean(mobileUrl && desktopUrl && mobileUrl !== desktopUrl),
      strategy: "weibo-m",
      preferredLayout: "portrait",
    };
  }

  if (resolvedSource === "bilibili") {
    const ref = extractBilibiliVideoRef(
      rawDesktop || rawMobile || fallbackUrl,
      item?.id,
    );
    if (ref.bvid || ref.aid) {
      const playerParam = ref.bvid
        ? `bvid=${encodeURIComponent(ref.bvid)}`
        : `aid=${encodeURIComponent(ref.aid)}`;
      const canonicalSlug = ref.bvid || `av${ref.aid}`;
      const mobileUrl = `https://player.bilibili.com/player.html?${playerParam}&autoplay=0`;
      const desktopUrl = `https://www.bilibili.com/video/${canonicalSlug}`;
      return {
        mobileUrl,
        desktopUrl,
        hasDistinctVariants: true,
        strategy: "bilibili-player",
        preferredLayout: "widescreen",
      };
    }
  }

  if (resolvedSource === "qq-news") {
    const preferredUrl = rawDesktop || rawMobile;
    return {
      mobileUrl: preferredUrl,
      desktopUrl: preferredUrl,
      hasDistinctVariants: false,
      strategy: "qq-desktop",
      preferredLayout: "portrait",
    };
  }

  if (resolvedSource === "netease-news") {
    // m.163.com redirects desktop browsers to c.m.163.com (X-Frame-Options: SAMEORIGIN);
    // www.163.com renders cleanly inside a 16:9 widescreen preview modal.
    const preferredUrl = rawDesktop || rawMobile;
    return {
      mobileUrl: preferredUrl,
      desktopUrl: preferredUrl,
      hasDistinctVariants: false,
      strategy: "netease-desktop",
      preferredLayout: "widescreen",
    };
  }

  if (resolvedSource === "eastmoney-flash") {
    const preferredUrl = rawDesktop || rawMobile;
    return {
      mobileUrl: preferredUrl,
      desktopUrl: preferredUrl,
      hasDistinctVariants: false,
      strategy: "eastmoney-desktop",
      preferredLayout: "widescreen",
    };
  }

  if (resolvedSource === "thepaper") {
    const preferredUrl = rawDesktop || rawMobile;
    return {
      mobileUrl: preferredUrl,
      desktopUrl: preferredUrl,
      hasDistinctVariants: false,
      strategy: "thepaper-desktop",
      preferredLayout: "widescreen",
    };
  }

  const mobileUrl = rawMobile || rawDesktop;
  const desktopUrl = rawDesktop || rawMobile;
  return {
    mobileUrl,
    desktopUrl,
    hasDistinctVariants: Boolean(mobileUrl && desktopUrl && mobileUrl !== desktopUrl),
    strategy: mobileUrl !== desktopUrl ? "item-mobile" : "same",
    preferredLayout: resolveMockupDefaultLayout({
      sourceName: resolvedSource,
      targetUrl: mobileUrl || desktopUrl,
      viewMode: "mobile",
    }),
  };
};

/**
 * Build a safe HTTPS embed URL for any supported external ranking item.
 */
export const buildSourceMobileUrl = (
  item = {},
  sourceName = "",
  fallbackUrl = "",
) => resolveSourcePreviewUrls(item, sourceName, fallbackUrl).mobileUrl;

/**
 * Check whether clicking a ranking item should open the mobile mockup instead of jumping away.
 */
export const isSourceMockupEligible = ({
  enabled = true,
  sourceName = "",
  desktop = true,
  event = null,
  item = null,
  fallbackUrl = "",
} = {}) => {
  if (enabled !== true || desktop !== true) return false;
  if (
    event &&
    (event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey)
  ) {
    return false;
  }
  if (item) {
    return Boolean(buildSourceMobileUrl(item, sourceName, fallbackUrl));
  }
  return Boolean(sourceName);
};

export const isWeiboMockupEligible = ({
  enabled = true,
  sourceName = "weibo",
  desktop = true,
  event = null,
  item = null,
  fallbackUrl = "",
} = {}) =>
  isSourceMockupEligible({
    enabled,
    sourceName,
    desktop,
    event,
    item,
    fallbackUrl,
  });

/**
 * Build the payload passed into the lazy-loaded device mockup controller.
 */
export const buildSourceMockupPayload = ({
  item = {},
  sourceName = "",
  rank = null,
  sourceLabel = "",
  fallbackUrl = "",
} = {}) => {
  const resolvedSource = String(sourceName || item?.sourceName || "weibo").trim();
  const resolvedUrls = resolveSourcePreviewUrls(
    item,
    resolvedSource,
    fallbackUrl,
  );
  const externalUrl = String(
    fallbackUrl ||
      item?.url ||
      item?.href ||
      resolvedUrls.desktopUrl ||
      resolvedUrls.mobileUrl ||
      "",
  ).trim();
  const numericRank = Number(rank);
  return {
    sourceName: resolvedSource,
    sourceLabel: sourceLabel || item?.sourceLabel || resolvedSource || "热榜",
    rank: Number.isFinite(numericRank) && numericRank > 0 ? numericRank : null,
    title: String(
      item?.displayTitle || item?.originalTitle || item?.title || "",
    ).trim(),
    desc: String(
      item?.displayDesc || item?.desc || item?.originalDesc || "",
    ).trim(),
    hot: item?.previewHeat ?? item?.hot ?? null,
    cover: String(item?.cover || "").trim(),
    author: String(item?.author || "").trim(),
    externalUrl,
    mobileEmbedUrl: resolvedUrls.mobileUrl,
    desktopEmbedUrl: resolvedUrls.desktopUrl,
    hasDistinctVariants: resolvedUrls.hasDistinctVariants,
    strategy: resolvedUrls.strategy,
    preferredLayout: resolvedUrls.preferredLayout || "portrait",
  };
};

export const buildWeiboMockupPayload = (options = {}) =>
  buildSourceMockupPayload({ sourceName: "weibo", ...options });

/**
 * Build an ordered mockup session preserving the clicked item's active index.
 */
export const buildSourceMockupSession = ({
  items = [],
  activeIndex = 0,
  sourceName = "",
  sourceLabel = "",
  getSourceName = null,
  getSourceLabel = null,
  getRank = null,
  getFallbackUrl = null,
} = {}) => {
  const list = Array.isArray(items) ? items : [];
  const requested = Number.isFinite(Number(activeIndex))
    ? Math.trunc(Number(activeIndex))
    : 0;
  const payloads = [];
  let mappedActiveIndex = -1;

  list.forEach((item, index) => {
    const resolvedSource =
      typeof getSourceName === "function"
        ? getSourceName(item, index)
        : (item?.sourceName || sourceName);
    const resolvedLabel =
      typeof getSourceLabel === "function"
        ? getSourceLabel(item, index)
        : (item?.sourceLabel || sourceLabel);
    const rank =
      typeof getRank === "function"
        ? getRank(item, index)
        : (item?.displayRank ?? item?.contextRank ?? item?.rank ?? index + 1);
    const fallbackUrl =
      typeof getFallbackUrl === "function" ? getFallbackUrl(item, index) : "";
    const payload = buildSourceMockupPayload({
      item,
      sourceName: resolvedSource,
      rank,
      sourceLabel: resolvedLabel,
      fallbackUrl,
    });
    if (!payload.mobileEmbedUrl) return;
    if (index === requested) {
      mappedActiveIndex = payloads.length;
    }
    payloads.push(payload);
  });

  if (!payloads.length) {
    return { items: [], activeIndex: 0 };
  }

  const clampedIndex =
    mappedActiveIndex >= 0
      ? mappedActiveIndex
      : Math.max(0, Math.min(payloads.length - 1, requested));

  return {
    items: payloads,
    activeIndex: clampedIndex,
  };
};

export const buildWeiboMockupSession = (options = {}) =>
  buildSourceMockupSession({ sourceName: "weibo", ...options });

const getMockupBounds = (layout = "portrait") =>
  layout === "widescreen"
    ? WEIBO_MOCKUP_WIDESCREEN_BOUNDS
    : WEIBO_MOCKUP_CUSTOM_BOUNDS;

const getMockupSizeStorageKey = (layout = "portrait") =>
  layout === "widescreen"
    ? WEIBO_MOCKUP_WIDESCREEN_SIZE_KEY
    : WEIBO_MOCKUP_CUSTOM_SIZE_KEY;

/**
 * Normalize and clamp user-specified custom mockup width and height.
 */
export const normalizeCustomMockupSize = (size = {}, layout = "portrait") => {
  const bounds = getMockupBounds(layout);
  const clampInt = (raw, fallback, min, max) => {
    if (raw === null || raw === undefined || String(raw).trim() === "") {
      return fallback;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, Math.round(parsed)));
  };
  return {
    width: clampInt(
      size?.width,
      bounds.defaultWidth,
      bounds.minWidth,
      bounds.maxWidth,
    ),
    height: clampInt(
      size?.height,
      bounds.defaultHeight,
      bounds.minHeight,
      bounds.maxHeight,
    ),
  };
};

/**
 * Compute responsive mockup screen dimensions clamped to the current desktop viewport.
 */
export const resolveMockupViewportDimensions = ({
  presetId = "phone",
  layout = "portrait",
  customSize = null,
  viewportWidth = 1440,
  viewportHeight = 900,
} = {}) => {
  const preset = WEIBO_MOCKUP_PRESETS[presetId] || WEIBO_MOCKUP_PRESETS.phone;
  const maxWidth = Math.max(320, Math.floor(Number(viewportWidth || 1440) - 64));
  const maxHeight = Math.max(
    360,
    Math.floor(Number(viewportHeight || 900) - 96),
  );
  const desired =
    preset.id === "custom"
      ? normalizeCustomMockupSize(customSize || {}, layout)
      : { width: preset.width, height: preset.height };
  return {
    id: preset.id,
    layout,
    width: Math.min(desired.width, maxWidth),
    height: Math.min(desired.height, maxHeight),
    bezelRadius: preset.bezelRadius,
  };
};

export const readSavedCustomMockupSize = (layout = "portrait") => {
  try {
    if (typeof localStorage === "undefined") {
      return normalizeCustomMockupSize({}, layout);
    }
    const raw = localStorage.getItem(getMockupSizeStorageKey(layout));
    if (!raw) return normalizeCustomMockupSize({}, layout);
    return normalizeCustomMockupSize(JSON.parse(raw), layout);
  } catch {
    return normalizeCustomMockupSize({}, layout);
  }
};

export const saveCustomMockupSize = (size = {}, layout = "portrait") => {
  const normalized = normalizeCustomMockupSize(size, layout);
  try {
    if (typeof localStorage === "undefined") return normalized;
    localStorage.setItem(
      getMockupSizeStorageKey(layout),
      JSON.stringify(normalized),
    );
  } catch {
    // Ignore storage quota/privacy mode failures.
  }
  return normalized;
};

export const readSavedMockupPreset = () => {
  try {
    if (typeof localStorage === "undefined") return "phone";
    const saved = localStorage.getItem(WEIBO_MOCKUP_STORAGE_KEY);
    return saved && Object.hasOwn(WEIBO_MOCKUP_PRESETS, saved)
      ? saved
      : "phone";
  } catch {
    return "phone";
  }
};

export const saveMockupPreset = (presetId) => {
  if (!Object.hasOwn(WEIBO_MOCKUP_PRESETS, presetId)) return;
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(WEIBO_MOCKUP_STORAGE_KEY, presetId);
  } catch {
    // Ignore storage quota/privacy mode failures.
  }
};

export const readSavedMockupSummaryExpanded = () => {
  try {
    if (typeof localStorage === "undefined") return false;
    const saved = localStorage.getItem(WEIBO_MOCKUP_SUMMARY_KEY);
    return saved === "1" || saved === "true";
  } catch {
    return false;
  }
};

export const readSavedMockupViewMode = () => {
  try {
    if (typeof localStorage === "undefined") return "mobile";
    const saved = localStorage.getItem(WEIBO_MOCKUP_VIEW_MODE_KEY);
    return saved === "desktop" ? "desktop" : "mobile";
  } catch {
    return "mobile";
  }
};

export const saveMockupViewMode = (mode) => {
  if (mode !== "mobile" && mode !== "desktop") return;
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(WEIBO_MOCKUP_VIEW_MODE_KEY, mode);
  } catch {
    // Ignore storage quota/privacy mode failures.
  }
};

export const readHostMockupLayout = (hostname = "") => {
  const key = String(hostname || "").trim().toLowerCase();
  if (!key) return "";
  try {
    if (typeof localStorage === "undefined") return "";
    const raw = localStorage.getItem(WEIBO_MOCKUP_HOST_LAYOUTS_KEY);
    if (!raw) return "";
    const parsed = JSON.parse(raw);
    const val = parsed && typeof parsed === "object" ? parsed[key] : "";
    return val === "portrait" || val === "widescreen" ? val : "";
  } catch {
    return "";
  }
};

export const saveHostMockupLayout = (hostname = "", layout = "") => {
  const key = String(hostname || "").trim().toLowerCase();
  if (!key || (layout !== "portrait" && layout !== "widescreen")) return;
  try {
    if (typeof localStorage === "undefined") return;
    const raw = localStorage.getItem(WEIBO_MOCKUP_HOST_LAYOUTS_KEY);
    const current = raw ? JSON.parse(raw) : {};
    const next = current && typeof current === "object" ? { ...current } : {};
    delete next[key];
    next[key] = layout;
    const keys = Object.keys(next);
    while (keys.length > 120) {
      const oldest = keys.shift();
      if (oldest) delete next[oldest];
    }
    localStorage.setItem(WEIBO_MOCKUP_HOST_LAYOUTS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota/privacy mode failures.
  }
};

export const saveMockupSummaryExpanded = (expanded) => {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(WEIBO_MOCKUP_SUMMARY_KEY, expanded ? "1" : "0");
  } catch {
    // Ignore storage quota/privacy mode failures.
  }
};
