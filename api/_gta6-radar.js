import { normalizeGta6Locale, SUPPORTED_GTA6_LOCALES } from "../src/config/gta6-radar-i18n.mjs";
import {
  getGta6CuratedSections,
  getOfficialGta6FeedBulletins,
  getPcPortTrackerBaseline,
} from "../src/config/gta6-radar-data.mjs";
import { normalizeGithubRepoSlug } from "../src/utils/gta6RadarTools.mjs";

const GTA6_MATCH_RE =
  /(?:\bgta\s*(?:vi|6)(?!\d)|\bgrand\s+theft\s+auto\s*(?:vi|6)(?!\d)|侠盗猎车(?:手)?\s*(?:6|vi)|俠盜獵車(?:手)?\s*(?:6|vi)|罪恶都市\s*(?:6|vi)|罪惡都市\s*(?:6|vi)|雷奥奈达|雷奧奈達|莱尼达|萊尼達|\bleonida\b|\bcyberleek\b|大葱哥|大蔥哥|\binsaneramzes\b|\bscarlettport\b|\bleonidareforge\b|ps5-fpsunlocker-gta6|portwatch-vi)/iu;

const CONTEXT_BRAND_RE = /\b(?:rockstar|take-?two)\b|r星|罗克萨/iu;
const CONTEXT_EVENT_RE =
  /(?:1\.003\.000|930\.087\.001|01\.002\.002|\bvictory\b|\bcgbj\b|\bxcl\b|3[,.]?007|37\.9\s*亿|37\.9\s*b|\$3\.79|quick\s*resume|portable\s*208|209\s*gb)/iu;

const NOISE_EXCLUDE_RE =
  /\bgta\s*(?:5|v|iv|4|online\s+heist\s+202[0-4])\b|圣安地列斯|three\s+trilogy|\bdefinitive\s+edition\b/iu;

const MALWARE_DROP_RE =
  /\b(?:clickfix|powershell\s+-e|mshta|crack\s*download|free\s*pc\s*repack)\b|\.(?:exe|bat|cmd|ps1)\b/iu;

const TAG_RULES = [
  {
    tag: "official",
    re: /title\s+update|patch\s*notes|rockstar\s+(?:support|newswire|官方)|官方公告|更新日志|更新日誌|首日热修|首日補丁|发售公告|發售公告/iu,
  },
  {
    tag: "safety",
    re: /dmca|takedown|take-?two|malware|phishing|clickfix|fake|trojan|stealer|木马|木馬|钓鱼|釣魚|骗局|騙局|假包|下架|清扫|清掃|盗版|盜版|風險預警|risk/iu,
  },
  {
    tag: "pc-port",
    re: /\bpc\b|port|recompil|portable|launcher|repack|rutor|scarlett|leonida|victory|cgbj|xcl|cyberleek|大葱哥|大蔥哥|insaneramzes|notrexed|portwatch|2027|rtx|cpu|gpu|移植|启动器|啟動器|整合包|配置|显卡|顯卡/iu,
  },
  {
    tag: "fps-unlock",
    re: /fps|60\s*fps|30\s*fps|frame|veyra|pssr|unlocker|quick\s*resume|vrr|digital\s*foundry|帧|幀|解锁|解鎖|插帧|補幀/iu,
  },
  {
    tag: "guides",
    re: /guide|trophy|trophies|platinum|100%|map|waink|cheat|tenebrae|lucia|jason|攻略|奖杯|獎盃|白金|作弊|地图|地圖|彩蛋|收集/iu,
  },
];

export const UPSTREAM_FEED_DEFS = Object.freeze([
  // Social & General Hot Searches (全网大平台热榜)
  { id: "weibo", label: "微博", group: "social" },
  { id: "douyin", label: "抖音", group: "social" },
  { id: "baidu", label: "百度热搜", group: "social" },
  { id: "toutiao", label: "今日头条", group: "social" },
  { id: "kuaishou", label: "快手", group: "social" },
  { id: "zhihu", label: "知乎", group: "social" },
  { id: "bilibili", label: "Bilibili", group: "social" },
  // General & Global News (新闻资讯)
  { id: "qq-news", label: "腾讯新闻", group: "news" },
  { id: "netease-news", label: "网易新闻", group: "news" },
  { id: "sina-news", label: "新浪新闻", group: "news" },
  { id: "thepaper", label: "澎湃新闻", group: "news" },
  { id: "bbc-world", label: "BBC World", group: "news" },
  { id: "guardian-world", label: "The Guardian", group: "news" },
  // Tech & Dev Platforms (科技与开发)
  { id: "ithome", label: "IT之家", group: "tech" },
  { id: "36kr", label: "36氪", group: "tech" },
  { id: "huxiu", label: "虎嗅", group: "tech" },
  { id: "sspai", label: "少数派", group: "tech" },
  { id: "v2ex", label: "V2EX", group: "tech" },
  { id: "linuxdo", label: "Linux.do", group: "tech" },
  { id: "github", label: "GitHub", group: "tech" },
  { id: "hackernews", label: "Hacker News", group: "tech" },
  { id: "theverge", label: "The Verge", group: "tech" },
  { id: "arstechnica", label: "Ars Technica", group: "tech" },
  // Gaming Core Media & Communities (游戏核心社区)
  { id: "ngabbs", label: "NGA", group: "game" },
  { id: "yystv", label: "游研社", group: "game" },
  { id: "gameres", label: "GameRes", group: "game" },
  { id: "tieba", label: "贴吧", group: "game" },
  { id: "eurogamer", label: "Eurogamer", group: "game" },
]);

const CACHE_TTL_MS = 90_000;
const MAX_SNAPSHOT_AGE_MS = 60 * 60_000;
const SOURCE_TIMEOUT_MS = 3500;
const PORT_TRACKER_CACHE_TTL_MS = 15 * 60_000;
const PORT_TRACKER_FORCE_COOLDOWN_MS = 5 * 60_000;
const SINGLE_REPO_CACHE_TTL_MS = 10 * 60_000;
const MAX_SINGLE_REPO_CACHE = 100;
const DAY_MS = 86_400_000;
const cache = new Map();
const pending = new Map();
const portTrackerState = {
  at: 0,
  lastFetchAt: 0,
  data: null,
  etags: new Map(),
};
let pendingPortTracker = null;
const singleRepoCache = new Map();
const pendingSingleRepo = new Map();

export function isGta6RelatedText(title = "", desc = "") {
  const combined = `${String(title || "")} ${String(desc || "")}`.trim();
  if (!combined) return false;
  if (MALWARE_DROP_RE.test(combined) && !/警告|警示|warning|scam|fake|avoid|钓鱼|釣魚|木马|木馬|防骗|风控/iu.test(combined)) {
    return false;
  }
  const hasExplicitMatch =
    GTA6_MATCH_RE.test(combined) ||
    (CONTEXT_BRAND_RE.test(combined) && CONTEXT_EVENT_RE.test(combined));
  if (!hasExplicitMatch) return false;
  if (NOISE_EXCLUDE_RE.test(combined) && !/\bgta\s*(?:vi|6)(?!\d)|侠盗猎车(?:手)?\s*(?:6|vi)/iu.test(combined)) {
    return false;
  }
  return true;
}

export function classifyGta6Signal(title = "", desc = "") {
  const combined = `${String(title || "")} ${String(desc || "")}`;
  for (const rule of TAG_RULES) {
    if (rule.re.test(combined)) return rule.tag;
  }
  return "general";
}

function safeOutboundUrl(raw = "") {
  try {
    const u = new URL(String(raw || "").trim());
    return ["https:", "http:"].includes(u.protocol) ? u.href : "";
  } catch {
    return "";
  }
}

function resolveFeedTargets(sourceId, env = process.env) {
  const targets = [];
  const push = (url, headers = {}) => {
    const clean = String(url || "").trim();
    if (!clean || targets.some((t) => t.url === clean)) return;
    targets.push({ url: clean, headers });
  };
  const internalBase = String(env.INTERNAL_API_BASE_URL || "").trim().replace(/\/+$/, "");
  const proxyToken = String(env.INTERNAL_PROXY_TOKEN || "").trim();
  if (internalBase) {
    push(
      `${internalBase}/${encodeURIComponent(sourceId)}`,
      proxyToken ? { "X-Internal-Proxy-Token": proxyToken } : {},
    );
  }
  const publicBase = String(
    env.VITE_TRENDS_PUBLIC_API || env.TRENDS_PUBLIC_API || env.VITE_TRENDS_DISPLAY_API || env.TRENDS_DISPLAY_API || "",
  ).trim().replace(/\/+$/, "");
  if (publicBase) {
    push(`${publicBase}/rankings/${encodeURIComponent(sourceId)}?limit=50`);
  }
  const fallbackBase = String(env.INTERNAL_API_FALLBACK_BASE_URL || env.VITE_GLOBAL_API || "").trim().replace(/\/+$/, "");
  if (fallbackBase) {
    push(`${fallbackBase}/${encodeURIComponent(sourceId)}`);
  }
  return targets;
}

async function fetchOneSource(def, env, fetchImpl) {
  const targets = resolveFeedTargets(def.id, env);
  for (const target of targets) {
    try {
      const response = await fetchImpl(target.url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "wuaihot-gta6-radar/2.0",
          ...target.headers,
        },
        signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
      });
      if (response.status >= 400 && response.status < 500) {
        void response.body?.cancel().catch(() => undefined);
        return { sourceId: def.id, ok: false, items: [] };
      }
      if (!response.ok) continue;
      const body = await response.json();
      const rows = Array.isArray(body?.data) ? body.data : Array.isArray(body?.items) ? body.items : [];
      return { sourceId: def.id, ok: true, items: rows };
    } catch {
      // Try next configured endpoint
    }
  }
  return { sourceId: def.id, ok: false, items: [] };
}

function parseHotScore(rawHot, index) {
  if (typeof rawHot === "number" && Number.isFinite(rawHot)) return rawHot;
  const text = String(rawHot || "").trim().toLowerCase();
  const num = Number.parseFloat(text.replace(/[^0-9.]/g, ""));
  if (Number.isFinite(num) && num > 0) {
    if (text.includes("w") || text.includes("万")) return Math.round(num * 10000);
    if (text.includes("k")) return Math.round(num * 1000);
    return Math.round(num);
  }
  return Math.max(100 - index * 5, 10);
}

function buildGithubHeaders(env = {}, extra = {}) {
  const token = String(env.GITHUB_TOKEN || env.GH_TOKEN || "").trim();
  return {
    Accept: "application/vnd.github+json",
    "User-Agent": "wuaihot-gta6-hub/2.1",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

function summarizePortTracker(reposMap, checkedAt, sourceMode) {
  let activeCount = 0;
  let removedCount = 0;
  let furthestStage = 0;
  let playableCount = 0;
  let liveSyncedCount = 0;
  Object.values(reposMap).forEach((entry) => {
    if (entry.removed) {
      removedCount += 1;
    } else {
      activeCount += 1;
      if (entry.stage > furthestStage) furthestStage = entry.stage;
      if (entry.stage >= 6) playableCount += 1;
    }
    if (entry.githubStatus === "live") liveSyncedCount += 1;
  });
  return {
    checkedAt,
    sourceMode,
    activeCount,
    removedCount,
    furthestStage,
    playableCount,
    liveSyncedCount,
    repos: reposMap,
  };
}

export async function loadLivePcPortTracker({
  env = process.env,
  fetchImpl = fetch,
  force = false,
  now = Date.now(),
} = {}) {
  const baseline = getPcPortTrackerBaseline("en");
  const prevRepos = portTrackerState.data?.repos || {};

  if (!force && portTrackerState.data && now - portTrackerState.at < PORT_TRACKER_CACHE_TTL_MS) {
    return portTrackerState.data;
  }
  if (force && portTrackerState.data && now - portTrackerState.lastFetchAt < PORT_TRACKER_FORCE_COOLDOWN_MS) {
    return portTrackerState.data;
  }
  if (pendingPortTracker) {
    return pendingPortTracker;
  }

  pendingPortTracker = (async () => {
    const nextRepos = {};
    baseline.projects.forEach((p) => {
      const key = p.repo.toLowerCase();
      const prev = prevRepos[key];
      nextRepos[key] = prev
        ? { ...prev, stage: p.stage }
        : {
            repo: p.repo,
            stage: p.stage,
            stars: p.snapStars,
            forks: p.snapForks,
            openIssues: null,
            pushedAt: "",
            isActive24h: false,
            removed: Boolean(p.removed),
            githubStatus: p.removed ? "removed" : "snapshot",
          };
    });

    let rateLimited = false;
    let liveSuccess = 0;
    const batchSize = 4;

    for (let i = 0; i < baseline.projects.length && !rateLimited; i += batchSize) {
      const batch = baseline.projects.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (project) => {
          if (rateLimited) return;
          const key = project.repo.toLowerCase();
          const prev = nextRepos[key];
          const prevEtag = portTrackerState.etags.get(key);
          try {
            const response = await fetchImpl(`https://api.github.com/repos/${project.repo}`, {
              headers: buildGithubHeaders(env, prevEtag && prev?.githubStatus === "live" ? { "If-None-Match": prevEtag } : {}),
              signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
            });
            if (response.status === 403 || response.status === 429) {
              rateLimited = true;
              void response.body?.cancel().catch(() => undefined);
              return;
            }
            if (response.status === 304 && prev) {
              const pushedMs = prev.pushedAt ? Date.parse(prev.pushedAt) || 0 : 0;
              nextRepos[key] = {
                ...prev,
                isActive24h: pushedMs > 0 && Date.now() - pushedMs < DAY_MS,
                githubStatus: "live",
              };
              liveSuccess += 1;
              void response.body?.cancel().catch(() => undefined);
              return;
            }
            if (response.status === 404) {
              nextRepos[key] = {
                ...prev,
                removed: true,
                isActive24h: false,
                githubStatus: "removed",
              };
              liveSuccess += 1;
              void response.body?.cancel().catch(() => undefined);
              return;
            }
            if (!response.ok) {
              void response.body?.cancel().catch(() => undefined);
              return;
            }
            const etag = response.headers?.get?.("etag");
            if (etag) portTrackerState.etags.set(key, etag);
            const data = await response.json();
            const pushedAt = String(data?.pushed_at || data?.updated_at || "");
            const pushedMs = pushedAt ? Date.parse(pushedAt) || 0 : 0;
            nextRepos[key] = {
              repo: String(data?.full_name || project.repo),
              stage: project.stage,
              stars: Number.isFinite(Number(data?.stargazers_count)) ? Number(data.stargazers_count) : prev.stars,
              forks: Number.isFinite(Number(data?.forks_count)) ? Number(data.forks_count) : prev.forks,
              openIssues: Number.isFinite(Number(data?.open_issues_count)) ? Number(data.open_issues_count) : prev.openIssues,
              pushedAt,
              isActive24h: pushedMs > 0 && Date.now() - pushedMs < DAY_MS,
              removed: false,
              githubStatus: "live",
            };
            liveSuccess += 1;
          } catch {
            // Retain snapshot / previous cached telemetry on transient timeout
          }
        }),
      );
    }

    const sourceMode = liveSuccess > 0 ? "live" : portTrackerState.data?.sourceMode || "snapshot";
    const summary = summarizePortTracker(nextRepos, new Date(Date.now()).toISOString(), sourceMode);
    portTrackerState.at = Date.now();
    portTrackerState.lastFetchAt = portTrackerState.at;
    portTrackerState.data = summary;
    return summary;
  })();

  try {
    return await pendingPortTracker;
  } finally {
    pendingPortTracker = null;
  }
}

export async function fetchGithubRepoDetail({
  repo = "",
  env = process.env,
  fetchImpl = fetch,
  force = false,
  now = Date.now(),
} = {}) {
  const slug = normalizeGithubRepoSlug(repo);
  if (!slug) return null;
  const cacheKey = slug.toLowerCase();
  const cached = singleRepoCache.get(cacheKey);
  if (!force && cached && now - cached.at < SINGLE_REPO_CACHE_TTL_MS) {
    return cached.data;
  }
  if (!force && pendingSingleRepo.has(cacheKey)) {
    return pendingSingleRepo.get(cacheKey);
  }

  const task = (async () => {
    const baseline = getPcPortTrackerBaseline("en").projects.find((p) => p.repo.toLowerCase() === cacheKey);
    const out = {
      code: 200,
      repo: slug,
      status: baseline?.removed ? "removed" : "unavailable",
      stars: baseline?.snapStars ?? null,
      forks: baseline?.snapForks ?? null,
      openIssues: null,
      pushedAt: "",
      isActive24h: false,
      description: "",
      htmlUrl: `https://github.com/${slug}`,
      commits: [],
    };
    try {
      const repoRes = await fetchImpl(`https://api.github.com/repos/${slug}`, {
        headers: buildGithubHeaders(env),
        signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
      });
      if (repoRes.status === 404) {
        out.status = "removed";
        void repoRes.body?.cancel().catch(() => undefined);
      } else if (repoRes.status === 403 || repoRes.status === 429) {
        out.status = "rate_limited";
        void repoRes.body?.cancel().catch(() => undefined);
      } else if (repoRes.ok) {
        const meta = await repoRes.json();
        const pushedAt = String(meta?.pushed_at || meta?.updated_at || "");
        const pushedMs = pushedAt ? Date.parse(pushedAt) || 0 : 0;
        out.repo = String(meta?.full_name || slug);
        out.status = "live";
        out.stars = Number.isFinite(Number(meta?.stargazers_count)) ? Number(meta.stargazers_count) : out.stars;
        out.forks = Number.isFinite(Number(meta?.forks_count)) ? Number(meta.forks_count) : out.forks;
        out.openIssues = Number.isFinite(Number(meta?.open_issues_count)) ? Number(meta.open_issues_count) : null;
        out.pushedAt = pushedAt;
        out.isActive24h = pushedMs > 0 && Date.now() - pushedMs < DAY_MS;
        out.description = String(meta?.description || "").slice(0, 220);
        out.htmlUrl = safeOutboundUrl(meta?.html_url) || `https://github.com/${out.repo}`;

        try {
          const commitsRes = await fetchImpl(`https://api.github.com/repos/${slug}/commits?per_page=5`, {
            headers: buildGithubHeaders(env),
            signal: AbortSignal.timeout(SOURCE_TIMEOUT_MS),
          });
          if (commitsRes.ok) {
            const rows = await commitsRes.json();
            if (Array.isArray(rows)) {
              out.commits = rows.slice(0, 5).map((c) => ({
                sha: String(c?.sha || "").slice(0, 7),
                message: String(c?.commit?.message || "").split("\n")[0].slice(0, 140),
                date: String(c?.commit?.committer?.date || c?.commit?.author?.date || ""),
                author: String(c?.commit?.author?.name || c?.author?.login || ""),
                url: safeOutboundUrl(c?.html_url) || `https://github.com/${out.repo}`,
              }));
            }
          } else {
            void commitsRes.body?.cancel().catch(() => undefined);
          }
        } catch {
          // Commits optional
        }
      } else {
        void repoRes.body?.cancel().catch(() => undefined);
      }
    } catch {
      // Keep snapshot fallback status
    }

    if (singleRepoCache.size >= MAX_SINGLE_REPO_CACHE) {
      const oldestKey = singleRepoCache.keys().next().value;
      if (oldestKey) singleRepoCache.delete(oldestKey);
    }
    singleRepoCache.set(cacheKey, { at: Date.now(), data: out });
    return out;
  })();

  pendingSingleRepo.set(cacheKey, task);
  try {
    return await task;
  } finally {
    if (pendingSingleRepo.get(cacheKey) === task) {
      pendingSingleRepo.delete(cacheKey);
    }
  }
}

function buildBaselinePortTrackerPayload() {
  const baseline = getPcPortTrackerBaseline("en");
  const repos = {};
  baseline.projects.forEach((p) => {
    repos[p.repo.toLowerCase()] = {
      repo: p.repo,
      stage: p.stage,
      stars: p.snapStars,
      forks: p.snapForks,
      openIssues: null,
      pushedAt: "",
      isActive24h: false,
      removed: Boolean(p.removed),
      githubStatus: p.removed ? "removed" : "snapshot",
    };
  });
  return summarizePortTracker(repos, baseline.asOf, "snapshot");
}

export function buildGta6RadarSnapshot({
  rawSourceResults = [],
  readerLocale = "zh-CN",
  now = Date.now(),
  includeOfficialBulletins = true,
  portTracker = null,
} = {}) {
  const loc = normalizeGta6Locale(readerLocale);
  const sections = getGta6CuratedSections(loc);
  const seenKeys = new Set();
  const matched = [];
  let succeededCount = 0;

  for (const result of rawSourceResults) {
    if (result?.ok) succeededCount += 1;
    const def = UPSTREAM_FEED_DEFS.find((d) => d.id === result?.sourceId);
    const sourceLabel = def?.label || String(result?.sourceId || "");
    const rows = Array.isArray(result?.items) ? result.items : [];

    rows.forEach((row, index) => {
      const title = String(row?.title || "").trim();
      const desc = String(row?.desc || row?.summary || "").trim();
      if (!isGta6RelatedText(title, desc)) return;
      const url = safeOutboundUrl(row?.url || row?.mobileUrl || "");
      const dedupeKey = `${title.toLowerCase().slice(0, 72)}|${url}`;
      if (!url || seenKeys.has(dedupeKey)) return;
      seenKeys.add(dedupeKey);

      const tag = classifyGta6Signal(title, desc);
      const rawTime = row?.timestamp || row?.publishedAt || row?.updateTime || "";
      const publishedAtMs = rawTime ? (Number.isFinite(Number(rawTime)) ? Number(rawTime) : Date.parse(String(rawTime))) : 0;

      matched.push({
        id: `${result.sourceId}:${index}:${dedupeKey.slice(0, 16)}`,
        title,
        desc: desc.slice(0, 200),
        url,
        source: result.sourceId,
        sourceLabel,
        sourceGroup: def?.group || "game",
        originType: "live",
        tag,
        hot: row?.hot !== undefined && row?.hot !== null ? String(row.hot) : "",
        hotScore: parseHotScore(row?.hot, index),
        publishedAt: publishedAtMs > 0 ? new Date(publishedAtMs).toISOString() : "",
        publishedAtMs: publishedAtMs > 0 ? publishedAtMs : now - index * 60_000,
      });
    });
  }

  if (includeOfficialBulletins) {
    const bulletins = getOfficialGta6FeedBulletins(loc);
    bulletins.forEach((item) => {
      const url = safeOutboundUrl(item.url);
      const key = `${String(item.title || "").toLowerCase().slice(0, 72)}|${url}`;
      if (!url || seenKeys.has(key)) return;
      seenKeys.add(key);
      const publishedAtMs = item.date ? Date.parse(item.date) : now;
      matched.push({
        ...item,
        url,
        originType: item.tag === "official" ? "official" : "milestone",
        publishedAt: publishedAtMs > 0 ? new Date(publishedAtMs).toISOString() : "",
        publishedAtMs: publishedAtMs > 0 ? publishedAtMs : now,
      });
    });
  }

  matched.sort((a, b) => b.hotScore - a.hotScore || b.publishedAtMs - a.publishedAtMs);

  const feedState =
    succeededCount === 0
      ? "degraded"
      : succeededCount >= Math.ceil(UPSTREAM_FEED_DEFS.length / 3)
        ? "live"
        : "partial";

  return {
    code: 200,
    schema: "gta6-radar-v2",
    locale: loc,
    generatedAt: new Date(now).toISOString(),
    feedState,
    sourcesChecked: UPSTREAM_FEED_DEFS.map((d) => d.id),
    sourcesHealthy: succeededCount,
    summary: {
      liveMatchCount: matched.length,
      pcOfficialStatus: "unannounced",
      consoleTargetFps: 30,
      latestPatch: "1.003.000 (930.087.001)",
      threatLevel: "high",
    },
    feed: matched.slice(0, 120),
    portTracker: portTracker || buildBaselinePortTrackerPayload(),
    sections,
  };
}

export async function loadLiveGta6RadarSnapshot({
  readerLocale = "zh-CN",
  env = process.env,
  fetchImpl = fetch,
  force = false,
  now = Date.now(),
} = {}) {
  const loc = normalizeGta6Locale(readerLocale);
  const cacheKey = `${loc}:${env.INTERNAL_API_BASE_URL || env.VITE_TRENDS_PUBLIC_API || "offline"}`;
  const cached = cache.get(cacheKey);
  if (!force && cached && now - cached.at < CACHE_TTL_MS) {
    return cached.data;
  }
  const requestKey = force ? cacheKey + ":force" : cacheKey;
  let task = pending.get(requestKey);
  if (!task) {
    task = (async () => {
      const [rawSourceResults, portTracker] = await Promise.all([
        Promise.all(UPSTREAM_FEED_DEFS.map((def) => fetchOneSource(def, env, fetchImpl))),
        loadLivePcPortTracker({ env, fetchImpl, force, now }),
      ]);
      const snapshot = buildGta6RadarSnapshot({ rawSourceResults, readerLocale: loc, now, portTracker });
      if (snapshot.sourcesHealthy > 0 && (cache.get(cacheKey)?.startedAt ?? 0) <= now) {
        cache.set(cacheKey, { at: Date.now(), startedAt: now, data: snapshot });
      }
      return snapshot;
    })().finally(() => pending.delete(requestKey));
    pending.set(requestKey, task);
  }
  if (!force && cached && now - cached.at < MAX_SNAPSHOT_AGE_MS) {
    void task.catch(() => {});
    return { ...cached.data, snapshotStale: true };
  }
  return await task;
}

export async function handleGta6Radar({ req, res, pathValue, env = process.env, fetchImpl = fetch }) {
  if (pathValue !== "gta6-radar") return false;
  const fail = (code, message) => {
    res.setHeader("cache-control", "no-store");
    res.status(code).json({ code, message });
    return true;
  };
  if (!["GET", "HEAD"].includes(req.method)) {
    res.setHeader("allow", "GET, HEAD");
    return fail(405, "Method not allowed");
  }
  const allowedQuery = new Set(["path", "locale", "section", "cache", "repo"]);
  if (Object.keys(req.query || {}).some((k) => !allowedQuery.has(k))) {
    return fail(400, "Unsupported query");
  }
  const force = String(req.query?.cache || "").toLowerCase() === "false";
  if (Object.prototype.hasOwnProperty.call(req.query || {}, "repo")) {
    const slug = normalizeGithubRepoSlug(req.query?.repo);
    if (!slug) {
      return fail(400, "Invalid GitHub repo slug");
    }
    try {
      const detail = await fetchGithubRepoDetail({ repo: slug, env, fetchImpl, force });
      res.setHeader("cache-control", force ? "no-store" : "public, max-age=180, stale-while-revalidate=300");
      res.status(200).json(detail);
      return true;
    } catch {
      return fail(503, "GitHub repository lookup unavailable");
    }
  }
  const rawLocale = String(req.query?.locale || "zh-CN");
  if (!SUPPORTED_GTA6_LOCALES.includes(rawLocale)) {
    return fail(400, "Unsupported locale");
  }
  try {
    const snapshot = await loadLiveGta6RadarSnapshot({
      readerLocale: rawLocale,
      env,
      fetchImpl,
      force,
    });
    res.setHeader("cache-control", force || snapshot.snapshotStale || snapshot.feedState === "degraded"
      ? "no-store" : "public, max-age=60, stale-while-revalidate=120");
    res.status(200).json(snapshot);
    return true;
  } catch {
    return fail(503, "GTA 6 radar temporarily unavailable");
  }
}
