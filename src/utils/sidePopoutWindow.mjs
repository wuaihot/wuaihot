export const WUAIHOT_POPOUT_WINDOW_NAME = "wuaihot_source_popout";

const PORTRAIT_POPOUT_HOSTS = new Set([
  "m.weibo.cn",
  "m.baidu.com",
  "m.ithome.com",
  "api.toutiaoapi.com",
  "flash.jin10.com",
  "finance.sina.cn",
  "m.huxiu.com",
  "m.yicai.com",
  "news.10jqka.com.cn",
  "so.sina.cn",
  "juejin.cn",
  "sspai.com",
  "www.geekpark.net",
  "hellogithub.com",
  "www.gog.com",
  "zh.wikipedia.org",
  "en.wikipedia.org",
  "weread.qq.com",
]);

const PORTRAIT_POPOUT_SOURCES = new Set([
  "douyin",
  "kuaishou",
  "xiaohongshu",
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
  "hellogithub",
  "gog-deals",
  "history",
  "weread",
]);

let activePopoutRef = null;

export const resetSidePopoutWindowRef = () => {
  activePopoutRef = null;
};

const PORTRAIT_POPOUT_SUFFIXES = [
  ".douyin.com",
  ".iesdouyin.com",
  ".xiaohongshu.com",
  ".kuaishou.com",
];

const sanitizeExternalHttpUrl = (rawUrl) => {
  const value = String(rawUrl || "").trim();
  if (!/^https?:\/\//i.test(value)) return "";
  try {
    return new URL(value).toString();
  } catch {
    return "";
  }
};

/**
 * Pick portrait mobile sizing for genuine mobile/short-video sources,
 * or a 16:9 widescreen desktop popout for non-adaptive desktop sites and landscape videos.
 */
export const resolvePopoutWindowSize = ({
  sourceName = "",
  targetUrl = "",
  viewMode = "mobile",
  availWidth = 1440,
  availHeight = 900,
} = {}) => {
  const safeAvailW = Math.max(640, Math.round(Number(availWidth) || 1440));
  const safeAvailH = Math.max(520, Math.round(Number(availHeight) || 900));
  let host = "";
  try {
    host = targetUrl ? new URL(targetUrl).hostname.toLowerCase() : "";
  } catch {
    host = "";
  }

  const normalizedSource = String(sourceName || "").trim().toLowerCase();
  const isPortraitHost =
    PORTRAIT_POPOUT_HOSTS.has(host) ||
    PORTRAIT_POPOUT_SUFFIXES.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix),
    );
  const isPortraitShortVideoSource = PORTRAIT_POPOUT_SOURCES.has(normalizedSource);
  const usePortrait =
    viewMode !== "desktop" && (isPortraitHost || isPortraitShortVideoSource);

  if (usePortrait) {
    return {
      layout: "portrait",
      width: 430,
      height: Math.min(820, Math.max(560, safeAvailH - 48)),
    };
  }

  const width = Math.min(960, Math.max(640, Math.floor(safeAvailW * 0.62)));
  const ideal16by9Height = Math.round((width * 9) / 16);
  const height = Math.min(
    Math.max(480, safeAvailH - 64),
    Math.max(480, ideal16by9Height),
  );
  return {
    layout: "widescreen",
    width,
    height,
  };
};

/**
 * Compute side-aligned browser popout geometry cleanly alongside the main window.
 */
export const computeSidePopoutGeometry = ({
  width = 430,
  height = 800,
  availLeft = 0,
  availTop = 0,
  availWidth = 1440,
  availHeight = 900,
} = {}) => {
  const safeAvailW = Math.max(640, Math.round(Number(availWidth) || 1440));
  const safeAvailH = Math.max(520, Math.round(Number(availHeight) || 900));
  const maxPopoutW = Math.max(380, Math.min(1040, Math.floor(safeAvailW * 0.68)));
  const popoutWidth = Math.min(
    maxPopoutW,
    Math.max(380, Math.round(Number(width) || 430)),
  );
  const popoutHeight = Math.min(
    Math.max(480, safeAvailH - 48),
    Math.max(480, Math.round(Number(height) || 800)),
  );
  const safeAvailLeft = Math.round(Number(availLeft) || 0);
  const safeAvailTop = Math.round(Number(availTop) || 0);
  const left = Math.max(
    safeAvailLeft,
    safeAvailLeft + safeAvailW - popoutWidth - 16,
  );
  const top = Math.max(
    safeAvailTop,
    safeAvailTop + Math.round((safeAvailH - popoutHeight) / 2),
  );
  return {
    width: popoutWidth,
    height: popoutHeight,
    left,
    top,
    features: `popup=yes,width=${popoutWidth},height=${popoutHeight},left=${left},top=${top},resizable=yes,scrollbars=yes`,
  };
};

/**
 * Open or reuse the named side-by-side reader window for external source URLs.
 */
export const openOrUpdateSidePopout = ({
  url = "",
  sourceName = "",
  viewMode = "mobile",
  width = null,
  height = null,
  focus = true,
  existingWindow = null,
} = {}) => {
  const targetUrl = sanitizeExternalHttpUrl(url);
  if (!targetUrl || typeof window === "undefined" || typeof window.open !== "function") {
    return { ok: false, blocked: false, windowRef: null, url: targetUrl };
  }
  const screenObj = window.screen || {};
  const availWidth = screenObj.availWidth || window.innerWidth || 1440;
  const availHeight = screenObj.availHeight || window.innerHeight || 900;
  const adaptive = resolvePopoutWindowSize({
    sourceName,
    targetUrl,
    viewMode,
    availWidth,
    availHeight,
  });
  const geometry = computeSidePopoutGeometry({
    width: width || adaptive.width,
    height: height || adaptive.height,
    availLeft: screenObj.availLeft ?? 0,
    availTop: screenObj.availTop ?? 0,
    availWidth,
    availHeight,
  });

  const reusable = [existingWindow, activePopoutRef].find(
    (candidate) => candidate && !candidate.closed,
  );
  if (reusable) {
    try {
      reusable.location.href = targetUrl;
      try {
        reusable.resizeTo?.(geometry.width, geometry.height);
        reusable.moveTo?.(geometry.left, geometry.top);
      } catch {
        // Window move/resize across sessions is best-effort.
      }
      if (focus) {
        try {
          reusable.focus?.();
        } catch {
          // Ignore focus errors under popup restrictions.
        }
      }
      activePopoutRef = reusable;
      return {
        ok: true,
        blocked: false,
        reused: true,
        windowRef: reusable,
        url: targetUrl,
        layout: adaptive.layout,
        geometry,
      };
    } catch {
      // Fall back to window.open below only when in-place reuse is disallowed.
    }
  }

  const win = window.open(targetUrl, WUAIHOT_POPOUT_WINDOW_NAME, geometry.features);
  if (!win) {
    return { ok: false, blocked: true, windowRef: null, url: targetUrl, layout: adaptive.layout };
  }
  activePopoutRef = win;
  if (focus) {
    try {
      win.focus?.();
    } catch {
      // Ignore focus errors under popup restrictions.
    }
  }
  return {
    ok: true,
    blocked: false,
    reused: false,
    windowRef: win,
    url: targetUrl,
    layout: adaptive.layout,
    geometry,
  };
};
