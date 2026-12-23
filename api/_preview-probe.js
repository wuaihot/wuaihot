const PROBE_CACHE_TTL_MS = 30 * 60 * 1000;
const PROBE_CACHE_MAX_ENTRIES = 500;
const PROBE_MAX_REDIRECTS = 6;
const PROBE_HOP_TIMEOUT_MS = 2200;
const PROBE_TOTAL_TIMEOUT_MS = 3600;
const PROBE_HEAD_MAX_BYTES = 24 * 1024;
const PROBE_DESC_MAX_LEN = 180;

const DESKTOP_PROBE_HEADERS = Object.freeze({
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
});

const LOGIN_SUBDOMAIN_RE = /^(passport|login|signin|auth|accounts?)\./i;
const MOBILE_SUBDOMAIN_RE = /^(m|wap|mobile|h5|touch)\./i;
const IPV4_LITERAL_RE = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

const getProbeCache = () => {
  if (!globalThis.__dailyhotPreviewHostCache) {
    globalThis.__dailyhotPreviewHostCache = new Map();
  }
  return globalThis.__dailyhotPreviewHostCache;
};

const isPrivateIpv4 = (host) => {
  const m = host.match(IPV4_LITERAL_RE);
  if (!m) return false;
  const octets = m.slice(1).map(Number);
  if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
};

const isPrivateHostname = (rawHost) => {
  const host = String(rawHost || "").trim().toLowerCase().replace(/\.+$/, "");
  if (!host) return true;
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "wuaishare.cn" ||
    host.endsWith(".wuaishare.cn")
  ) {
    return true;
  }
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) return true;
  if (host.startsWith("[") && host.endsWith("]")) {
    const bare = host.slice(1, -1).toLowerCase();
    if (
      bare === "::1" ||
      bare === "::" ||
      bare.startsWith("fe80:") ||
      bare.startsWith("fc") ||
      bare.startsWith("fd") ||
      bare.startsWith("::ffff:127.") ||
      bare.startsWith("::ffff:10.") ||
      bare.startsWith("::ffff:192.168.")
    ) {
      return true;
    }
    return false;
  }
  if (host.includes(":")) return true;
  return isPrivateIpv4(host);
};

/**
 * Validate that a candidate preview URL targets a public HTTP(S) external host.
 */
export const isSafePublicProbeUrl = (rawUrl) => {
  const text = String(rawUrl || "").trim();
  if (!text) return false;
  let parsed;
  try {
    parsed = new URL(text);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  if (isPrivateHostname(parsed.hostname)) return false;
  return true;
};

/**
 * Parse a CSP header string and decide whether frame-ancestors blocks third-party embedding.
 */
export const parseFrameAncestorsBlocked = (cspHeader = "") => {
  const csp = String(cspHeader || "");
  if (!csp) return false;
  const match = csp.match(/(?:^|;)\s*frame-ancestors\s+([^;]+)/i);
  if (!match?.[1]) return false;
  const tokens = match[1]
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (!tokens.length) return false;
  const allowsAnyCaller = tokens.some(
    (tok) =>
      tok === "*" ||
      tok === "https:" ||
      tok === "http:" ||
      tok === "https://hot.wuaishare.cn" ||
      tok === "hot.wuaishare.cn" ||
      tok === "*.wuaishare.cn",
  );
  return !allowsAnyCaller;
};

const checkXfoBlocked = (xfoHeader = "") => {
  const value = String(xfoHeader || "").trim().toLowerCase();
  if (!value) return false;
  if (value.includes("deny") || value.includes("sameorigin")) return true;
  if (value.startsWith("allow-from")) {
    return !value.includes("hot.wuaishare.cn");
  }
  return false;
};

const getProbeCacheKey = (rawUrl) => {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    let bucket = "default";
    if (host === "www.youtube.com" && parsed.pathname.toLowerCase().startsWith("/embed/")) {
      bucket = "yt-embed";
    } else if (host === "m.weibo.cn" && parsed.pathname.toLowerCase().startsWith("/search")) {
      bucket = "weibo-search";
    }
    return `${host}:${bucket}`;
  } catch {
    return "";
  }
};

const decodeBasicEntities = (value = "") =>
  String(value || "")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ");

const extractMetaContent = (html, attrValue) => {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)\\s*=\\s*["']${escaped}["'][^>]+content\\s*=\\s*["']([^"']+)["']`,
      "i",
    ),
    new RegExp(
      `<meta[^>]+content\\s*=\\s*["']([^"']+)["'][^>]+(?:property|name)\\s*=\\s*["']${escaped}["']`,
      "i",
    ),
  ];
  for (const re of patterns) {
    const m = html.match(re);
    if (m?.[1]) return decodeBasicEntities(m[1]).trim();
  }
  return "";
};

const readHtmlHeadSnippet = async (response, maxBytes = PROBE_HEAD_MAX_BYTES) => {
  if (!response?.body || typeof response.body.getReader !== "function") {
    const text = typeof response?.text === "function" ? await response.text() : "";
    return text.slice(0, maxBytes);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let bytesRead = 0;
  let result = "";
  try {
    while (bytesRead < maxBytes) {
      const { value, done } = await reader.read();
      if (done || !value) break;
      bytesRead += value.byteLength;
      result += decoder.decode(value, { stream: true });
    }
    result += decoder.decode();
  } finally {
    try {
      await reader.cancel();
    } catch {
      // Ignore cancel errors on already-closed streams.
    }
  }
  return result.slice(0, maxBytes);
};

const fetchWithHopTimeout = async (fetchFn, url, deadlineAt) => {
  const remaining = deadlineAt - Date.now();
  if (remaining <= 50) throw new Error("Probe total timeout");
  const timeoutMs = Math.min(PROBE_HOP_TIMEOUT_MS, remaining);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, {
      method: "GET",
      headers: DESKTOP_PROBE_HEADERS,
      redirect: "manual",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
};

const inspectHtmlSignals = (headHtml = "", finalHost = "") => {
  const metaCspMatch = headHtml.match(
    /<meta[^>]+http-equiv\s*=\s*["']?content-security-policy["']?[^>]+content\s*=\s*["']([^"']+)["']/i,
  );
  if (metaCspMatch?.[1] && parseFrameAncestorsBlocked(metaCspMatch[1])) {
    return { embeddable: false, reason: "meta-csp", layout: "widescreen" };
  }

  if (
    /Just a moment|Attention Required!\s*\|\s*Cloudflare|cf-challenge|请完成安全验证|滑动验证|请勿使用第三方插件/i.test(
      headHtml,
    )
  ) {
    return { embeddable: false, reason: "anti-embed-or-captcha", layout: "widescreen" };
  }

  if (
    /(?:top|parent)\.location(?:\.href|\.replace)?\s*=|window\.top\s*!==?\s*window\.self|self\s*!==?\s*top|top\s*!==?\s*self/i.test(
      headHtml,
    )
  ) {
    return { embeddable: false, reason: "js-framebuster", layout: "widescreen" };
  }

  const isMobileSubdomain = MOBILE_SUBDOMAIN_RE.test(finalHost);
  const hasViewportDeviceWidth =
    /<meta[^>]+name\s*=\s*["']?viewport["']?[^>]*width\s*=\s*device-width/i.test(
      headHtml,
    );
  const hasPcBranching =
    /wap2pc|classList\.add\(\s*['"]pc['"]\s*\)|function\s+isPC\s*\(/i.test(
      headHtml,
    );
  const layout =
    isMobileSubdomain && hasViewportDeviceWidth && !hasPcBranching
      ? "portrait"
      : "widescreen";

  const rawOgImage = extractMetaContent(headHtml, "og:image");
  const metaImage =
    rawOgImage && /^https:\/\//i.test(rawOgImage) ? rawOgImage : "";
  const rawDesc =
    extractMetaContent(headHtml, "og:description") ||
    extractMetaContent(headHtml, "description");
  const cleanedDesc = rawDesc
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, PROBE_DESC_MAX_LEN);

  return {
    embeddable: true,
    reason: "",
    layout,
    metaImage,
    metaDescription: cleanedDesc,
  };
};

const writeProbeCache = (cacheKey, verdict) => {
  if (!cacheKey || !verdict?.ok || verdict.inconclusive) return;
  const cache = getProbeCache();
  if (cache.size >= PROBE_CACHE_MAX_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(cacheKey, {
    cachedAt: Date.now(),
    value: {
      ok: true,
      embeddable: Boolean(verdict.embeddable),
      reason: verdict.reason || "",
      layout: verdict.layout || "widescreen",
      finalHost: verdict.finalHost || "",
      checkedAt: verdict.checkedAt || new Date().toISOString(),
    },
  });
};

/**
 * Dynamically probe an external URL for iframe embeddability and mobile/desktop layout signals.
 */
export const probePreviewUrl = async (
  rawUrl,
  { fetchFn = globalThis.fetch, useCache = true } = {},
) => {
  if (!isSafePublicProbeUrl(rawUrl)) {
    return {
      ok: false,
      invalid: true,
      embeddable: false,
      reason: "invalid-url",
      layout: "widescreen",
      finalHost: "",
    };
  }

  const cacheKey = getProbeCacheKey(rawUrl);
  const cache = getProbeCache();
  const cached = useCache && cacheKey ? cache.get(cacheKey) : null;
  if (cached && Date.now() - cached.cachedAt < PROBE_CACHE_TTL_MS) {
    return { ...cached.value, fromCache: true };
  }

  let currentUrl = new URL(rawUrl).toString();
  const visited = new Set();
  const deadlineAt = Date.now() + PROBE_TOTAL_TIMEOUT_MS;
  let lastHost = new URL(currentUrl).hostname.toLowerCase();

  try {
    for (let hop = 0; hop <= PROBE_MAX_REDIRECTS; hop += 1) {
      if (visited.has(currentUrl)) {
        const verdict = {
          ok: true,
          embeddable: false,
          reason: "redirect-loop",
          layout: "widescreen",
          finalHost: lastHost,
          checkedAt: new Date().toISOString(),
        };
        if (useCache) writeProbeCache(cacheKey, verdict);
        return verdict;
      }
      visited.add(currentUrl);

      const currentHost = new URL(currentUrl).hostname.toLowerCase();
      lastHost = currentHost;
      if (hop > 0 && LOGIN_SUBDOMAIN_RE.test(currentHost)) {
        const verdict = {
          ok: true,
          embeddable: false,
          reason: "login-wall",
          layout: "widescreen",
          finalHost: currentHost,
          checkedAt: new Date().toISOString(),
        };
        if (useCache) writeProbeCache(cacheKey, verdict);
        return verdict;
      }

      const response = await fetchWithHopTimeout(fetchFn, currentUrl, deadlineAt);
      const xfo = response.headers?.get?.("x-frame-options") || "";
      const csp = response.headers?.get?.("content-security-policy") || "";
      const cfMitigated = response.headers?.get?.("cf-mitigated") || "";

      if (checkXfoBlocked(xfo)) {
        const verdict = {
          ok: true,
          embeddable: false,
          reason: "x-frame-options",
          layout: "widescreen",
          finalHost: currentHost,
          checkedAt: new Date().toISOString(),
        };
        if (useCache) writeProbeCache(cacheKey, verdict);
        return verdict;
      }

      if (parseFrameAncestorsBlocked(csp)) {
        const verdict = {
          ok: true,
          embeddable: false,
          reason: "csp-frame-ancestors",
          layout: "widescreen",
          finalHost: currentHost,
          checkedAt: new Date().toISOString(),
        };
        if (useCache) writeProbeCache(cacheKey, verdict);
        return verdict;
      }

      if (/challenge/i.test(cfMitigated)) {
        const verdict = {
          ok: true,
          embeddable: false,
          reason: "waf-challenge",
          layout: "widescreen",
          finalHost: currentHost,
          checkedAt: new Date().toISOString(),
        };
        if (useCache) writeProbeCache(cacheKey, verdict);
        return verdict;
      }

      const status = Number(response.status || 200);
      if (status >= 300 && status < 400) {
        const location = response.headers?.get?.("location");
        if (!location) break;
        const resolvedNext = new URL(location, currentUrl).toString();
        if (!isSafePublicProbeUrl(resolvedNext)) {
          const verdict = {
            ok: true,
            embeddable: false,
            reason: "unsafe-redirect",
            layout: "widescreen",
            finalHost: currentHost,
            checkedAt: new Date().toISOString(),
          };
          if (useCache) writeProbeCache(cacheKey, verdict);
          return verdict;
        }
        currentUrl = resolvedNext;
        continue;
      }

      if (status >= 400) {
        const verdict = {
          ok: true,
          embeddable: false,
          reason: "http-status",
          status,
          layout: "widescreen",
          finalHost: currentHost,
          checkedAt: new Date().toISOString(),
        };
        if (useCache) writeProbeCache(cacheKey, verdict);
        return verdict;
      }

      const contentType = String(
        response.headers?.get?.("content-type") || "",
      ).toLowerCase();
      if (!contentType || contentType.includes("text/html") || contentType.includes("xhtml")) {
        const headHtml = await readHtmlHeadSnippet(response);
        const signals = inspectHtmlSignals(headHtml, currentHost);
        const verdict = {
          ok: true,
          embeddable: signals.embeddable,
          reason: signals.reason,
          layout: signals.layout,
          finalHost: currentHost,
          metaImage: signals.metaImage || "",
          metaDescription: signals.metaDescription || "",
          checkedAt: new Date().toISOString(),
        };
        if (useCache) writeProbeCache(cacheKey, verdict);
        return verdict;
      }

      const verdict = {
        ok: true,
        embeddable: true,
        reason: "",
        layout: MOBILE_SUBDOMAIN_RE.test(currentHost) ? "portrait" : "widescreen",
        finalHost: currentHost,
        checkedAt: new Date().toISOString(),
      };
      if (useCache) writeProbeCache(cacheKey, verdict);
      return verdict;
    }

    const loopVerdict = {
      ok: true,
      embeddable: false,
      reason: "redirect-loop",
      layout: "widescreen",
      finalHost: lastHost,
      checkedAt: new Date().toISOString(),
    };
    if (useCache) writeProbeCache(cacheKey, loopVerdict);
    return loopVerdict;
  } catch {
    return {
      ok: false,
      inconclusive: true,
      embeddable: true,
      reason: "probe-timeout",
      layout: "widescreen",
      finalHost: lastHost,
    };
  }
};

/**
 * HTTP GET handler for /api/preview-probe?url=<encodedTargetUrl>.
 */
export const handlePreviewProbe = async (req, res) => {
  if (req.method !== "GET") {
    res.setHeader("cache-control", "no-store");
    res.status(405).json({ code: 405, message: "Method not allowed" });
    return;
  }
  const rawUrl = Array.isArray(req.query?.url)
    ? req.query.url[0]
    : req.query?.url || "";
  if (!isSafePublicProbeUrl(rawUrl)) {
    res.setHeader("cache-control", "no-store");
    res.status(400).json({ code: 400, message: "Invalid preview target URL" });
    return;
  }

  const verdict = await probePreviewUrl(rawUrl);
  if (verdict.ok && !verdict.inconclusive) {
    res.setHeader("cache-control", "public, max-age=300");
  } else {
    res.setHeader("cache-control", "no-store");
  }
  res.status(200).json({ code: 200, ...verdict });
};
