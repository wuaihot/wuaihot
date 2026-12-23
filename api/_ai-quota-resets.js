import { AI_X_ACCOUNTS, socialQuotaVendor } from "../src/config/ai-social.js";
import { loadAiSocial, projectAiSocialPublicRows } from "./_ai-social.js";
import { aiQuotaResetNotice, aiQuotaResetStatus, aiQuotaVendor } from "../src/utils/aiQuotaReset.mjs";
import { parseScheduledResetPreview } from "../src/utils/aiSocialSeries.js";
import { getLocalizedModelPools, VENDOR_SLUG_BY_ID } from "../src/config/ai-quota-models.mjs";
import { getRadarUiCopy } from "../src/config/ai-quota-radar-i18n.mjs";
import { normalizeRadarLocale, SUPPORTED_RADAR_LOCALES } from "../src/config/ai-quota-history-i18n.mjs";
import {
  buildCombinedHeatmap,
  computeResetOutlook,
  computeVendorCadence,
  mergeVendorArchiveEvents,
} from "../src/config/ai-quota-history.mjs";
import {
  probeAntigravityQuotaWithSub2Api,
  probeOpenAiQuotaWithSub2Api,
} from "./_sub2api-quota-probe.js";

const SUPPORTED_VENDORS = Object.freeze(["openai", "antigravity", "claude", "grok"]);

// Reviewed original: Dec 1 06:13 UTC was Nov 30 22:13 PST. "Tomorrow"
// therefore refers to Dec 1 PST, and "around" makes this an estimate.
const REVIEWED_CODEX_PREVIEW = {
  id: "ai-author-thsottiaux:2127647342405054646",
  vendor: "openai",
  kind: "official-reset",
  statusKind: "expected",
  hasResetPreview: true,
  url: "https://x.com/thsottiaux/status/2127647342405054646",
  publishedAt: "2026-12-01T06:13:50.862Z",
  expectedResetAt: "2026-12-02T00:00:00.000Z",
  expectedTimePrecision: "approximate",
  originalDesc: "Global reset tomorrow around 4pm PST. We're so back",
  author: "Tibo (@thsottiaux)",
  source: "ai-author-thsottiaux",
  sourceLabel: "Tibo · X",
  authorRole: "employee",
};

// Reviewed original: Dec 2 04:44 UTC was Dec 1 20:44 PST. Confirms propagation
// of the Dec 1 PST reset AND schedules another reset by EOD the next PST day (Dec 2 PST = Dec 3 07:59 UTC).
const REVIEWED_CODEX_DEC2_COMPLETION = {
  id: "ai-author-thsottiaux:2127987172976529572",
  vendor: "openai",
  kind: "official-reset",
  statusKind: "success",
  hasResetPreview: true,
  url: "https://x.com/thsottiaux/status/2127987172976529572",
  publishedAt: "2026-12-02T04:44:00.000Z",
  nextExpectedResetAt: "2026-12-03T07:59:00.000Z",
  nextExpectedTimePrecision: "eod",
  originalDesc:
    "Took a while longer to propagate, but all done. Tomorrow, we reset again. Will just say that it will by by EOD and not a specific time to give a little more flexibility.",
  author: "Tibo (@thsottiaux)",
  source: "ai-author-thsottiaux",
  sourceLabel: "Tibo · X",
  authorRole: "employee",
};

// Reviewed original: Dec 3 07:47:17 UTC (15:47:17 CST) Tibo Dot-confirmed global reset completion.
const REVIEWED_CODEX_DEC3_COMPLETION = {
  id: "ai-author-thsottiaux:2128395632465576043",
  vendor: "openai",
  kind: "official-reset",
  statusKind: "confirmed",
  hasResetPreview: false,
  url: "https://x.com/thsottiaux/status/2128395632465576043",
  publishedAt: "2026-12-03T07:47:17.000Z",
  originalDesc: "My dot just confirmed that the reset is done",
  author: "Tibo (@thsottiaux)",
  source: "ai-author-thsottiaux",
  sourceLabel: "Tibo · X",
  authorRole: "employee",
};

// Reviewed original: Dec 11 21:00:18 UTC (13:00:18 PST) Tibo scheduled reset landing by 8pm PST (Dec 12 04:00 UTC).
const REVIEWED_CODEX_DEC11_PREVIEW = {
  id: "ai-author-thsottiaux:2131494304573215049",
  vendor: "openai",
  kind: "official-reset",
  statusKind: "expected",
  hasResetPreview: true,
  url: ["https:", "", "x.com", "thsottiaux", "status", "2131494304573215049"].join("/"),
  publishedAt: "2026-12-11T21:00:18.000Z",
  expectedResetAt: "2026-12-12T04:00:00.000Z",
  expectedTimePrecision: "approximate",
  originalDesc:
    "Fun fact, 3X usage for GPT-6.3 Astra means that the resets hit 3X harder 👀\n\nAnother fun fact, today is OpenAI's 11th birthday. It's December 11. Tweet went out at 11:11.\n\nTwo reasons to celebrate. Reset lands by 8pm PST. Enjoy.",
  author: "Tibo (@thsottiaux)",
  source: "ai-author-thsottiaux",
  sourceLabel: "Tibo · X",
  authorRole: "employee",
};

// Reviewed original: Dec 14 18:16 UTC Tibo announced Chat + Work merge rolling out to Pro first,
// then Plus & Business over the next few days (causes staged/partial account resets on migrated accounts).
const REVIEWED_CODEX_DEC14_CHAT_WORK_MERGE = {
  id: "ai-author-thsottiaux:2026-12-14-chat-work-merge",
  vendor: "openai",
  kind: "official-reset",
  statusKind: "partial-rollout",
  hasResetPreview: false,
  scope: "Pro 首批（Plus/Business 陆续推送）",
  url: ["https:", "", "x.com", "thsottiaux"].join("/"),
  publishedAt: "2026-12-14T18:16:00.000Z",
  originalDesc:
    "This week, Chat and Work are coming together. Thank you to everyone who tried this early and sent us feedback. What should we simplify next? This also means that GPT-6.3 Astra is coming to chat!\n\nRolling out to Pro today, and Plus and Business over the next few days.",
  author: "Tibo (@thsottiaux)",
  source: "ai-author-thsottiaux",
  sourceLabel: "Tibo · X",
  authorRole: "employee",
};

function extractNextResetPreview(item) {
  const post = item.extra?.socialPost;
  const publishedAt = Date.parse(item.publishedAt);
  if (
    post?.sourceAccount?.toLowerCase() !== "thsottiaux" ||
    post.authorRole !== "employee" ||
    item.extra?.aiSignal?.primarySource !== "ai-author-thsottiaux" ||
    !Number.isFinite(publishedAt)
  ) {
    return null;
  }
  const original = String(item.originalDesc || "").trim();
  if (!/\btomorrow,?\s+we\s+reset\s+again\b/i.test(original)) return null;
  const offset = 8; // PST winter standard time
  const localDay = new Date(publishedAt - offset * 3600_000);
  const nextEodUtc = Date.UTC(
    localDay.getUTCFullYear(),
    localDay.getUTCMonth(),
    localDay.getUTCDate() + 1,
    23 + offset,
    59,
    0,
  );
  return nextEodUtc > publishedAt
    ? {
        hasResetPreview: true,
        nextExpectedResetAt: new Date(nextEodUtc).toISOString(),
        nextExpectedTimePrecision: /\bby\s+eod\b/i.test(original) ? "eod" : "approximate",
      }
    : null;
}

function scheduledResetPreviewForItem(item) {
  const post = item.extra?.socialPost;
  const source = String(item.extra?.aiSignal?.primarySource || "");
  const account = AI_X_ACCOUNTS.find((a) => a.source === source);
  const id = String(item.postId || "");
  const publishedAt = Date.parse(item.publishedAt);
  if (
    !account ||
    String(post?.sourceAccount || "").toLowerCase() !== account.username.toLowerCase() ||
    post?.authorRole !== account.role ||
    !/^\d{1,24}$/.test(id) ||
    String(item.url || "").toLowerCase() !== `https://x.com/${account.username.toLowerCase()}/status/${id}` ||
    !Number.isFinite(publishedAt)
  ) {
    return null;
  }
  return parseScheduledResetPreview(item.originalDesc, publishedAt);
}

const VENDOR_META = Object.freeze({
  openai: {
    id: "openai",
    slug: "chatgpt",
    name: "ChatGPT",
    shortName: "ChatGPT",
    officialStatusUrl: "https://status.openai.com/",
    statusApiUrl: "https://status.openai.com/api/v2/incidents.json",
    channels: [
      { label: "@thsottiaux (Tibo)", url: "https://x.com/thsottiaux", role: "employee" },
      { label: "@OpenAIDevs", url: "https://x.com/OpenAIDevs", role: "official" },
      { label: "OpenAI Status", url: "https://status.openai.com/", role: "status" },
      { label: "linux.do #codex", url: "https://linux.do/tag/codex", role: "community" },
    ],
  },
  antigravity: {
    id: "antigravity",
    slug: "antigravity",
    name: "Antigravity",
    shortName: "Antigravity",
    officialStatusUrl: "https://antigravity.google/releases",
    blogRssUrl: "https://antigravity.google/blog/rss.xml",
    channels: [
      { label: "@_mohansolo (Mohan)", url: "https://x.com/_mohansolo", role: "employee" },
      { label: "@antigravity", url: "https://x.com/antigravity", role: "official" },
      { label: "Antigravity Blog RSS", url: "https://antigravity.google/blog/rss.xml", role: "official" },
      { label: "linux.do #antigravity / #gemini", url: "https://linux.do/tag/antigravity", role: "community" },
    ],
  },
  claude: {
    id: "claude",
    slug: "claude",
    name: "Claude",
    shortName: "Claude",
    officialStatusUrl: "https://status.claude.com/",
    statusApiUrl: "https://status.claude.com/api/v2/incidents.json",
    channels: [
      { label: "@ClaudeDevs", url: "https://x.com/ClaudeDevs", role: "official" },
      { label: "@claudeai", url: "https://x.com/claudeai", role: "official" },
      { label: "@AnthropicAI", url: "https://x.com/AnthropicAI", role: "official" },
      { label: "@bcherny / @trq212", url: "https://x.com/bcherny", role: "employee" },
      { label: "Claude Status", url: "https://status.claude.com/", role: "status" },
      { label: "linux.do #claude", url: "https://linux.do/tag/claude", role: "community" },
    ],
  },
  grok: {
    id: "grok",
    slug: "grok",
    name: "Grok",
    shortName: "Grok",
    officialStatusUrl: "https://x.com/grok",
    channels: [
      { label: "@grok", url: "https://x.com/grok", role: "official" },
      { label: "@bot (Grok Bot)", url: "https://x.com/bot", role: "official" },
      { label: "@elonmusk", url: "https://x.com/elonmusk", role: "employee" },
      { label: "@SpaceXSI", url: "https://x.com/SpaceXSI", role: "official" },
      { label: "linux.do #grok", url: "https://linux.do/tag/grok", role: "community" },
    ],
  },
});

const CACHE_TTL_MS = 90_000;
const MAX_RADAR_SNAPSHOT_AGE_MS = 2 * 3600_000;
const cache = new Map();
const pending = new Map();
let lastCommunityParams = null;

// Defensive guard: never allow speculative guesses, future-tense wishes, pure questions,
// or explicit negations from any upstream community feed/cache to pass as "reset-confirmed".
const SPECULATIVE_COMMUNITY_RESET_RE =
  /掐指一算|盲猜|瞎猜|玄学|许愿|求求|坐等.{0,16}(?:重置|reset)|蹲一个?.{0,12}(?:重置|reset)|预测.{0,12}(?:下次|下一次|下一波|几时|几点|什么时候|时间点|重置|reset)|(?:纯靠|全靠|指望|只能靠).{0,16}(?:额外)?(?:重置|重制|reset)|(?:这是|这)?(?:怎么个事|怎么回事|什么情况|啥情况)(?:[？?]|$)|(?:感觉|觉得|猜|猜测|预测|预计|预感|估计|可能|应该|大概|似乎|貌似|希望|盼着|期待).{0,24}(?:马上|快要?|即将|将要?|又要|要|会|能|再).{0,10}(?:重置|刷新|恢复|reset)|(?:马上|快要?|即将|将要?|又要|准备|打算|计划|预计|估计).{0,8}(?:又要|要|会|来)?\s*(?:重置|reset)|(?:什么时候|啥时候|几时|几点|多久|会不会|能不能|还会不会|有没有|是不是).{0,16}(?:重置|reset)|(?:重置|reset|刷新|恢复)了?\s*(?:吗|嘛|么|没|没有|\?|？)|(?:还没|尚未|还没有|并未|没有|未|不会|没给|不给).{0,10}(?:重置|reset|恢复额度|刷新额度)|\b(?:feel\s+like|i\s+think|guess(?:ing)?|predict(?:ing)?|hoping|hope|wish|pray(?:ing)?|waiting\s+for|about\s+to|going\s+to|gonna|might|may|probably|likely|soon\s+to|when\s+will|will\s+\w+\s+reset|has\s+\w+\s+reset|did\s+\w+\s+reset|reset\s+yet|not\s+reset|hasn['’]t\s+reset|didn['’]t\s+reset|no\s+reset)\b/iu;

export function isSpeculativeCommunityResetClue(clue) {
  if (!clue || typeof clue !== "object") return false;
  const text = `${String(clue.title || "")} ${String(clue.summary || "")}`.trim();
  return Boolean(text && SPECULATIVE_COMMUNITY_RESET_RE.test(text));
}

const COMMUNITY_CONFIRMED_RESET_RE =
  /(?:已重置|又重置|刚重置|刚刚重置|给(?:我)?重置|被重置了?|今天重置(?!前|之前)|今日重置(?!前|之前)|(?<![要将快会未没不别莫勿])重置了|全部重置|全员重置|全局重置|统一重置|周限(?:已|全部)?重置|重置(?:完成|落地|生效|到账)|刷新额度|恢复额度|配额恢复|额度到账|满血恢复|(?:额度|配额|用量)\s*(?:已?(?:清零|回满|满血|补满)|重置(?!前|之前|时间|点|规律|周期)|已经?(?:重新)?补齐)|\b(?:reset\s+(?:again|done|confirmed|landed|is\s+live)|quota\s+(?:has\s+been\s+)?reset|limits?\s+(?:have\s+been\s+)?reset)\b)/iu;
const COMPARISON_POST_RE = /对比|比较|评测|横评|区别|差距|\b(?:vs\.?|comparison|benchmark|compare)\b/iu;
const PRE_RESET_ONLY_RE = /(?:今天|今日|本轮|本次)?重置(?:前|之前|以前)/iu;
const COMMUNITY_RESET_PREVIEW_RE =
  /(?:明天|明日|次日|明早|今晚).{0,8}(?:继续|再|还|也|会|将)?\s*(?:重置|reset)|(?:额度|配额|codex|claude|gemini|antigravity|grok|全(?:球|员|局)).{0,16}(?:即将|快要?|将要?|要)\s*重置(?:了|[，。！!\s]|$)|(?:重置|reset)\s*(?:将于|将於|tomorrow\b)|\b(?:tomorrow,?\s+we\s+reset\s+again|global\s+reset\s+tomorrow|upcoming|scheduled)\s*(?:quota\s+)?(?:reset)?\b/iu;
const COMMUNITY_UNCERTAINTY_RE = /掐指一算|盲猜|瞎猜|许愿|感觉|觉得|猜|猜测|会不会|能不能|什么时候|啥时候|怎么个事|怎么回事|什么情况|啥情况|还没|尚未|并未|不会|没重置|[?？]|\b(?:guess|hope|wish|might|may|not\s+reset|hasn['’]t\s+reset|when)\b/iu;
const COMMERCIAL_RESELLER_RE =
  /(?:\[(?:已出|已售|出|收|转)\]|\b(?:WTB|WTS)\b|出整号|收整号|出号|卖号|收号|成品号|独享号|家庭组独享|家庭组车位|刀号|拼车|合租|代充|帮充|low\s*price\s*account|\d+(?:\.\d+)?\s*(?:刀|r|元)出)/iu;
const isCommercialResellerClue = (clue) =>
  COMMERCIAL_RESELLER_RE.test(`${clue?.title || ""} ${clue?.summary || ""}`);
const PERSONAL_ROUTINE_RESET_RE =
  /(?:还有\s*\d+\s*(?:个?小时|天|分钟|h|d|hrs?|hours?|days?)|正常(?:周|周期|例行|每周)重置|\b(?:normal|regular|personal)\s+weekly\s+reset\b)/iu;
const DEBUNKING_ANOMALY_RE =
  /(?:为什么.{0,12}(?:说|觉得|认为).{0,16}(?:缩水|变少|砍|降额)|实际上.{0,24}(?:几乎)?(?:没有|没|未)(?:变过|变化|缩水|减少))/iu;
const VENDOR_TITLE_RE = Object.freeze({
  openai: /(?<![a-z])(?:codex|chatgpt|openai|gpt-?\d|astra|sol)(?![a-z])/iu,
  antigravity: /(?<![a-z])(?:antigravity|agy|gemini|neon|carbon|hydrogen)(?![a-z])|反重力/iu,
  claude: /(?<![a-z])(?:claude|anthropic|opus|sonnet|fable)(?![a-z])/iu,
  grok: /(?<![a-z])(?:grok|xai)(?![a-z])/iu,
});
function isCrossVendorMismatchedClue(vendorId, clue) {
  const title = String(clue?.title || "").trim();
  const selfRe = VENDOR_TITLE_RE[vendorId];
  if (!title || !selfRe || selfRe.test(title)) return false;
  return Object.entries(VENDOR_TITLE_RE).some(
    ([otherVendor, re]) => otherVendor !== vendorId && re.test(title),
  );
}
const COMMUNITY_TIMELINE_KINDS = new Map([
  ["reset-confirmed", "community-reset"],
  ["post-reset-anomaly", "community-anomaly"],
  ["reset-preview", "community-preview"],
]);

const PROBE_CLUE_COPY = {
  "zh-CN": {
    openaiTitle: "订阅账号探针核验：ChatGPT Plus/Pro 额度重置已生效",
    openaiBankedGrantTitle: "订阅账号探针核验：ChatGPT Plus/Pro 收到新重置卡",
    antigravityTitle: "订阅账号探针核验：Antigravity 额度重置已生效",
    openaiSummary: (n) => `${n} 个在用订阅账号的 7 天周期额度窗口已刷新`,
    openaiBankedGrantSummary: (n) => `${n} 个在用订阅账号的可用重置卡数量增加`,
    antigravitySummary: (n) => `${n} 个在用订阅账号的模型用量已清零至 0%`,
    feedLabel: "账号探针核验",
  },
  "zh-TW": {
    openaiTitle: "訂閱帳號探針核驗：ChatGPT Plus/Pro 額度重置已生效",
    openaiBankedGrantTitle: "訂閱帳號探針核驗：ChatGPT Plus/Pro 收到新重置卡",
    antigravityTitle: "訂閱帳號探針核驗：Antigravity 額度重置已生效",
    openaiSummary: (n) => `${n} 個在用訂閱帳號的 7 天週期額度視窗已重新整理`,
    openaiBankedGrantSummary: (n) => `${n} 個在用訂閱帳號的可用重置卡數量增加`,
    antigravitySummary: (n) => `${n} 個在用訂閱帳號的模型用量已歸零至 0%`,
    feedLabel: "帳號探針核驗",
  },
  en: {
    openaiTitle: "Subscribed ChatGPT Plus/Pro account quota reset verified",
    openaiBankedGrantTitle: "Subscribed ChatGPT Plus/Pro account received a new reset card",
    antigravityTitle: "Subscribed Antigravity account quota reset verified",
    openaiSummary: (n) => `${n} active subscribed account(s) refreshed weekly quota window`,
    openaiBankedGrantSummary: (n) => `${n} active subscribed account(s) gained available reset credit(s)`,
    antigravitySummary: (n) => `${n} active subscribed account(s) cleared to 0% utilization`,
    feedLabel: "Account Probe",
  },
  ja: {
    openaiTitle: "契約アカウント検証：ChatGPT Plus/Pro のクォータリセットを確認",
    openaiBankedGrantTitle: "契約アカウント検証：ChatGPT Plus/Pro に新規リセットカードが付与",
    antigravityTitle: "契約アカウント検証：Antigravity のクォータリセットを確認",
    openaiSummary: (n) => `稼働中の契約アカウント ${n} 件で週間クォータ枠の更新を確認`,
    openaiBankedGrantSummary: (n) => `稼働中の契約アカウント ${n} 件で利用可能なリセットカードが増加`,
    antigravitySummary: (n) => `稼働中の契約アカウント ${n} 件で使用率が 0% にリセット`,
    feedLabel: "アカウント検証",
  },
  ko: {
    openaiTitle: "구독 계정 프로브 검증: ChatGPT Plus/Pro 할당량 초기화 확인",
    openaiBankedGrantTitle: "구독 계정 프로브 검증: ChatGPT Plus/Pro 신규 리셋 카드 지급 확인",
    antigravityTitle: "구독 계정 프로브 검증: Antigravity 할당량 초기화 확인",
    openaiSummary: (n) => `활성 구독 계정 ${n}개의 주간 할당량 창이 갱신됨`,
    openaiBankedGrantSummary: (n) => `활성 구독 계정 ${n}개의 사용 가능한 리셋 카드 수가 증가함`,
    antigravitySummary: (n) => `활성 구독 계정 ${n}개의 사용량이 0%로 초기화됨`,
    feedLabel: "계정 프로브",
  },
};
const isResetPreview = (item) => item?.statusKind === "preview" || item?.statusKind === "expected";

function mergeCommunityVendorPayloads(primary = {}, secondary = {}) {
  const vendorIds = new Set([...Object.keys(primary || {}), ...Object.keys(secondary || {})]);
  const out = {};
  for (const vid of vendorIds) {
    const a = primary?.[vid] || null;
    const b = secondary?.[vid] || null;
    if (!a) {
      out[vid] = b;
      continue;
    }
    if (!b) {
      out[vid] = a;
      continue;
    }
    const seen = new Set();
    const mergedClues = [];
    for (const clue of [...(Array.isArray(a.recentClues) ? a.recentClues : []), ...(Array.isArray(b.recentClues) ? b.recentClues : [])]) {
      if (!clue) continue;
      const key = String(clue.url || clue.id || "").trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      mergedClues.push(clue);
    }
    mergedClues.sort(
      (x, y) => parseTimestampMs(y.publishedAt || y.timestamp) - parseTimestampMs(x.publishedAt || x.timestamp),
    );
    out[vid] = {
      ...b,
      ...a,
      mergedFromMultipleSources: true,
      recentClues: mergedClues.slice(0, 40),
      recentIncidents:
        Array.isArray(a.recentIncidents) && a.recentIncidents.length
          ? a.recentIncidents
          : Array.isArray(b.recentIncidents)
            ? b.recentIncidents
            : [],
      recentBlogNotices:
        Array.isArray(a.recentBlogNotices) && a.recentBlogNotices.length
          ? a.recentBlogNotices
          : Array.isArray(b.recentBlogNotices)
            ? b.recentBlogNotices
            : [],
    };
  }
  return out;
}

function sanitizeCommunitySummary(vendorId, rawSummary, incidents, now, options = {}) {
  const refuteResets = Boolean(options?.refuteResets);
  const base = rawSummary || {
    vendor: vendorId,
    state: "quiet",
    resetCount12h: 0,
    resetCount24h: 0,
    uniqueResetAuthors12h: 0,
    uniqueResetAuthors24h: 0,
    anomalyCount12h: 0,
    anomalyCount24h: 0,
    uniqueAnomalyAuthors24h: 0,
    latestResetAt: "",
    latestResetTitle: "",
    latestResetUrl: "",
    latestAnomalyAt: "",
    latestAnomalyTitle: "",
    latestAnomalyUrl: "",
    recentClues: [],
    recentIncidents: [],
    recentBlogNotices: [],
  };
  const rawClues = Array.isArray(base.recentClues) ? base.recentClues : [];
  const cleanRawClues = rawClues.filter((clue) => !isCommercialResellerClue(clue));
  const filteredResellerCount = rawClues.length - cleanRawClues.length;
  let changed = filteredResellerCount > 0 || Boolean(base.mergedFromMultipleSources) || base.state === "anomaly-alert";
  const recentClues = cleanRawClues.map((clue) => {
    const titleText = String(clue?.title || "");
    const text = `${titleText} ${clue?.summary || ""}`;
    const isPersonalRoutine = PERSONAL_ROUTINE_RESET_RE.test(titleText);
    const isCrossVendor = isCrossVendorMismatchedClue(vendorId, clue);
    const titleConfirmed =
      !isPersonalRoutine &&
      !isCrossVendor &&
      COMMUNITY_CONFIRMED_RESET_RE.test(titleText) &&
      !COMMUNITY_UNCERTAINTY_RE.test(titleText) &&
      !SPECULATIVE_COMMUNITY_RESET_RE.test(titleText);
    const uncertain = titleConfirmed ? false : COMMUNITY_UNCERTAINTY_RE.test(text);
    const futureTense = COMMUNITY_RESET_PREVIEW_RE.test(text);
    const preview = futureTense && !uncertain && !isPersonalRoutine && !isCrossVendor;
    const confirmed = !isPersonalRoutine && !isCrossVendor && (titleConfirmed || COMMUNITY_CONFIRMED_RESET_RE.test(text)) && !uncertain;
    const isComparisonOrPreReset =
      COMPARISON_POST_RE.test(titleText) || (!confirmed && PRE_RESET_ONLY_RE.test(text));
    const speculative = titleConfirmed ? false : isSpeculativeCommunityResetClue(clue);
    if (clue?.signalKind === "post-reset-anomaly" && (isCrossVendor || DEBUNKING_ANOMALY_RE.test(titleText))) {
      changed = true;
      return {
        ...clue,
        signalKind: "quota-discussion",
        corroborationWeight: 0.4,
      };
    }
    if (clue?.signalKind === "reset-confirmed") {
      if (!refuteResets && !isComparisonOrPreReset && !speculative && !uncertain && confirmed) {
        return preview && !clue.hasResetPreview ? { ...clue, hasResetPreview: true } : clue;
      }
      changed = true;
      return {
        ...clue,
        signalKind: !refuteResets && preview ? "reset-preview" : "quota-discussion",
        ...(!refuteResets && preview ? { hasResetPreview: true } : {}),
        ...(refuteResets ? { telemetricallyRefuted: true } : {}),
        corroborationWeight: 0.4,
      };
    }
    if (clue?.signalKind === "reset-preview") {
      return clue.hasResetPreview ? clue : { ...clue, hasResetPreview: true };
    }
    if (clue?.signalKind === "quota-discussion") {
      if (!refuteResets && !isComparisonOrPreReset && !speculative && !uncertain && titleConfirmed) {
        changed = true;
        return {
          ...clue,
          signalKind: "reset-confirmed",
          ...(preview ? { hasResetPreview: true } : {}),
        };
      }
      if (preview) {
        return { ...clue, signalKind: "reset-preview", hasResetPreview: true };
      }
    }
    return clue;
  });

  if (!changed) {
    return { ...base, recentClues };
  }

  const h12 = 12 * 3600_000;
  const h24 = 24 * 3600_000;
  const reset24 = recentClues.filter((c) => {
    const ts = parseTimestampMs(c.publishedAt || c.timestamp);
    return c.signalKind === "reset-confirmed" && ts > 0 && now - ts <= h24;
  });
  const reset12 = reset24.filter((c) => now - parseTimestampMs(c.publishedAt || c.timestamp) <= h12);
  const anomaly24 = recentClues.filter((c) => {
    const ts = parseTimestampMs(c.publishedAt || c.timestamp);
    return c.signalKind === "post-reset-anomaly" && ts > 0 && now - ts <= h24;
  });
  const anomaly12 = anomaly24.filter((c) => now - parseTimestampMs(c.publishedAt || c.timestamp) <= h12);
  const authorKey = (c) => String(c.authorKey || c.author || c.id || "").toLowerCase();
  const uniqueResetAuthors12h = new Set(reset12.map(authorKey)).size;
  const uniqueResetAuthors24h = new Set(reset24.map(authorKey)).size;
  const uniqueAnomalyAuthors12h = new Set(anomaly12.map(authorKey)).size;
  const uniqueAnomalyAuthors24h = new Set(anomaly24.map(authorKey)).size;
  const hasActiveIncident = (Array.isArray(incidents) ? incidents : []).some(
    (inc) => inc.status !== "resolved" && inc.status !== "postmortem" && inc.impact !== "none",
  );
  let state = "quiet";
  if (uniqueResetAuthors12h >= 2 || reset12.length >= 2) {
    state = "community-corroborated";
  } else if (uniqueAnomalyAuthors12h >= 2) {
    state = "anomaly-alert";
  } else if (reset24.length >= 1) {
    state = "community-clued";
  } else if (hasActiveIncident) {
    state = "incident-active";
  }
  const latestReset = recentClues.find((c) => c.signalKind === "reset-confirmed") || null;
  return {
    ...base,
    state,
    resetCount12h: reset12.length,
    resetCount24h: reset24.length,
    uniqueResetAuthors12h,
    uniqueResetAuthors24h,
    anomalyCount12h: anomaly12.length,
    anomalyCount24h: anomaly24.length,
    uniqueAnomalyAuthors24h,
    latestResetAt: latestReset?.publishedAt || "",
    latestResetTitle: latestReset?.title || "",
    latestResetUrl: latestReset?.url || "",
    recentClues,
  };
}

const escapeXml = (value) =>
  String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const decodeXml = (text) =>
  String(text || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(x[\da-f]+|\d+);/gi, (_, n) => {
      const cp = n[0].toLowerCase() === "x" ? parseInt(n.slice(1), 16) : Number(n);
      return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : "";
    })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

const stripTags = (text) => decodeXml(decodeXml(text)).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

function parseAntigravityRssFallback(xml, now = Date.now()) {
  if (typeof xml !== "string" || !/<rss\b/i.test(xml)) return [];
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)]
    .map(([, block], index) => {
      const tag = (name) => block.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}>`, "i"))?.[1] || "";
      const title = stripTags(tag("title"));
      const url = stripTags(tag("link") || tag("guid"));
      const summary = stripTags(tag("description")).slice(0, 260);
      const publishedRaw = stripTags(tag("pubDate"));
      const ts = Date.parse(publishedRaw);
      if (!title || !url || !Number.isFinite(ts) || now - ts > 14 * 86400_000) return null;
      return {
        id: `antigravity-blog:${url || index}`,
        vendor: "antigravity",
        title,
        summary,
        url,
        publishedAt: new Date(ts).toISOString(),
        timestamp: ts,
        mentionsQuotaOrReset: /quota|reset|limit|gemini|credits|pro|ultra|thanksgiving/i.test(`${title} ${summary}`),
      };
    })
    .filter(Boolean)
    .slice(0, 5);
}

function parseIncidentsFallback(payload, vendor, now = Date.now()) {
  const list = Array.isArray(payload?.incidents) ? payload.incidents : [];
  return list
    .slice(0, 8)
    .map((inc) => {
      const updatedTs = Date.parse(String(inc?.updated_at || inc?.created_at || ""));
      const status = String(inc?.status || "");
      const resolved = status === "resolved" || status === "postmortem";
      if (!Number.isFinite(updatedTs) || (resolved && now - updatedTs > 72 * 3600_000)) return null;
      const updates = Array.isArray(inc?.incident_updates) ? inc.incident_updates : [];
      const latestUpdate = String(updates[0]?.body || "").replace(/\s+/g, " ").trim().slice(0, 240);
      const name = String(inc?.name || "").trim();
      return {
        id: String(inc?.id || `${vendor}-${updatedTs}`),
        vendor,
        name,
        status: status || "investigating",
        impact: String(inc?.impact || "none"),
        url: String(inc?.shortlink || ""),
        updatedAt: new Date(updatedTs).toISOString(),
        createdAt: String(inc?.created_at || ""),
        latestUpdate,
        quotaRelated: /quota|rate\s*limit|usage|reset|billing|limit|elevated\s*errors/i.test(`${name} ${latestUpdate}`),
      };
    })
    .filter(Boolean);
}

async function readJsonSafe(url, fetchImpl, timeoutMs = 6000) {
  const response = await fetchImpl(url, {
    headers: { Accept: "application/json", "User-Agent": "wuaihot-public-intelligence/1.0" },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: "error",
  });
  if (!response.ok) throw Error(`http_${response.status}`);
  return await response.json();
}

async function readTextSafe(url, fetchImpl, timeoutMs = 6000) {
  const response = await fetchImpl(url, {
    headers: { Accept: "application/rss+xml, application/xml, text/xml;q=0.9", "User-Agent": "wuaihot-public-intelligence/1.0" },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: "error",
  });
  if (!response.ok) throw Error(`http_${response.status}`);
  return await response.text();
}

export function parseTimestampMs(value) {
  const raw = String(value || "").trim();
  if (!raw) return 0;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function resolveCommunityEndpoints(env = process.env) {
  const candidates = [];
  const push = (url, sourceType) => {
    const clean = String(url || "").trim();
    if (!clean) return;
    if (!candidates.some((entry) => entry.url === clean)) {
      candidates.push({ url: clean, sourceType });
    }
  };
  const explicit = String(env.AI_QUOTA_COMMUNITY_URL || "").trim();
  if (explicit) {
    push(explicit, explicit.includes("/trends/") ? "trends-api" : "explicit");
  }
  const trendsPublicBase = String(
    env.VITE_TRENDS_PUBLIC_API || env.TRENDS_PUBLIC_API || env.VITE_TRENDS_DISPLAY_API || env.TRENDS_DISPLAY_API || "",
  )
    .trim()
    .replace(/\/+$/, "");
  if (trendsPublicBase) {
    push(`${trendsPublicBase}/ai-quota-community`, "trends-api");
  }
  const trendsDirectoryBase = String(env.VITE_TRENDS_DIRECTORY_API || env.TRENDS_DIRECTORY_API || "")
    .trim()
    .replace(/\/+$/, "");
  if (trendsDirectoryBase) {
    push(`${trendsDirectoryBase}/public/v1/ai-quota-community`, "trends-api");
  }
  const catalogUrl = String(env.TRENDS_CATALOG_URL || "").trim();
  if (catalogUrl && catalogUrl.includes("/catalog.json")) {
    push(`${catalogUrl.replace(/\/catalog\.json.*$/, "")}/public/v1/ai-quota-community`, "trends-api");
  }
  const fallbackBase = String(env.INTERNAL_API_BASE_URL || env.INTERNAL_API_FALLBACK_BASE_URL || env.VITE_GLOBAL_API || "")
    .trim()
    .replace(/\/+$/, "");
  if (fallbackBase) {
    push(`${fallbackBase}/ai-quota-community`, "fallback-api");
  }
  return candidates;
}

export function resolveCommunityEndpoint(env = process.env) {
  return resolveCommunityEndpoints(env)[0]?.url || "";
}

export function buildQuotaRadarSnapshot({
  socialItems = [],
  socialFeeds = [],
  communityParams = null,
  communitySource = "",
  antigravityProbe = null,
  openaiProbe = null,
  fallbackIncidents = [],
  fallbackBlogNotices = [],
  readerLocale = "zh-CN",
  now = Date.now(),
}) {
  const loc = normalizeRadarLocale(readerLocale);
  const vendorIds = [...SUPPORTED_VENDORS];
  const communityVendors = communityParams?.vendors || {};
  const allIncidents = Array.isArray(communityParams?.statusIncidents)
    ? communityParams.statusIncidents
    : fallbackIncidents;
  const allBlogNotices = Array.isArray(communityParams?.officialBlog)
    ? communityParams.officialBlog
    : fallbackBlogNotices;

  const quotaSocialItems = socialItems
    .flatMap((item) => {
      const scheduledPreview = scheduledResetPreviewForItem(item);
      const expectedResetAt = scheduledPreview?.expectedResetAt || "";
      const expectedTimePrecision = scheduledPreview?.expectedTimePrecision || "approximate";
      const nextPreview = extractNextResetPreview(item);
      if (!expectedResetAt && !nextPreview && !aiQuotaResetNotice(item)) return [];
      const vendor = aiQuotaVendor(item) || socialQuotaVendor(item) || "openai";
      const statusKind = expectedResetAt ? "expected" : aiQuotaResetStatus(item) || "declared";
      const isExpectedPreview = Boolean(expectedResetAt) || isResetPreview({ statusKind });
      const localizedAnalysisTitle = String(item.extra?.aiAnalysis?.locales?.[loc]?.title || "").trim();
      const title = expectedResetAt
        ? localizedAnalysisTitle || (vendor === "openai" ? getRadarUiCopy(loc).codexResetPreviewTitle : String(item.title || item.originalTitle || ""))
        : nextPreview && (statusKind === "success" || statusKind === "confirmed")
          ? getRadarUiCopy(loc).codexResetDoneAndPreviewTitle
          : String(item.title || item.originalTitle || "");
      return [{
        id: String(item.id || ""),
        vendor,
        kind: "official-reset",
        statusKind,
        ...(expectedResetAt ? { expectedResetAt, expectedTimePrecision, hasResetPreview: true } : {}),
        ...(!expectedResetAt && isExpectedPreview ? { hasResetPreview: true } : {}),
        ...(nextPreview || {}),
        title,
        desc: String(item.desc || item.originalDesc || ""),
        originalTitle: String(item.originalTitle || item.title || ""),
        originalDesc: String(item.originalDesc || item.desc || ""),
        url: String(item.url || ""),
        publishedAt: String(item.publishedAt || ""),
        author: String(item.author || ""),
        source: String(item.extra?.aiSignal?.primarySource || ""),
        sourceLabel: String(item.extra?.aiSignal?.primarySourceLabel || ""),
        authorRole: String(item.extra?.socialPost?.authorRole || "official"),
        eventGroup: item.extra?.socialPost?.eventGroup || null,
        displayMetric: item.displayMetric || null,
      }];
    });
  const previewAge = now - parseTimestampMs(REVIEWED_CODEX_PREVIEW.publishedAt);
  if (previewAge >= 0 && previewAge <= 7 * 86400_000 &&
      !quotaSocialItems.some(item => item.url === REVIEWED_CODEX_PREVIEW.url)) {
    quotaSocialItems.push({
      ...REVIEWED_CODEX_PREVIEW,
      title: getRadarUiCopy(loc).codexResetPreviewTitle,
      desc: REVIEWED_CODEX_PREVIEW.originalDesc,
    });
  }
  const dec2Age = now - parseTimestampMs(REVIEWED_CODEX_DEC2_COMPLETION.publishedAt);
  if (dec2Age >= 0 && dec2Age <= 7 * 86400_000 &&
      !quotaSocialItems.some(item => item.url === REVIEWED_CODEX_DEC2_COMPLETION.url)) {
    quotaSocialItems.push({
      ...REVIEWED_CODEX_DEC2_COMPLETION,
      title: getRadarUiCopy(loc).codexResetDoneAndPreviewTitle,
      desc: REVIEWED_CODEX_DEC2_COMPLETION.originalDesc,
    });
  }
  const dec3Age = now - parseTimestampMs(REVIEWED_CODEX_DEC3_COMPLETION.publishedAt);
  if (dec3Age >= 0 && dec3Age <= 7 * 86400_000 &&
      !quotaSocialItems.some(item => item.url === REVIEWED_CODEX_DEC3_COMPLETION.url)) {
    quotaSocialItems.push({
      ...REVIEWED_CODEX_DEC3_COMPLETION,
      title: getRadarUiCopy(loc).codexResetDec3ConfirmedTitle,
      desc: REVIEWED_CODEX_DEC3_COMPLETION.originalDesc,
    });
  }
  const dec11Age = now - parseTimestampMs(REVIEWED_CODEX_DEC11_PREVIEW.publishedAt);
  if (dec11Age >= 0 && dec11Age <= 7 * 86400_000 &&
      !quotaSocialItems.some(item => item.url === REVIEWED_CODEX_DEC11_PREVIEW.url)) {
    quotaSocialItems.push({
      ...REVIEWED_CODEX_DEC11_PREVIEW,
      title: getRadarUiCopy(loc).codexResetPreviewTitle,
      desc: REVIEWED_CODEX_DEC11_PREVIEW.originalDesc,
    });
  }
  const dec14MergeAge = now - parseTimestampMs(REVIEWED_CODEX_DEC14_CHAT_WORK_MERGE.publishedAt);
  if (dec14MergeAge >= 0 && dec14MergeAge <= 5 * 86400_000 &&
      !quotaSocialItems.some(item => item.id === REVIEWED_CODEX_DEC14_CHAT_WORK_MERGE.id)) {
    const uiCopy = getRadarUiCopy(loc);
    quotaSocialItems.push({
      ...REVIEWED_CODEX_DEC14_CHAT_WORK_MERGE,
      title: uiCopy.codexChatWorkMergeTitle,
      desc: uiCopy.codexChatWorkMergeDesc || REVIEWED_CODEX_DEC14_CHAT_WORK_MERGE.originalDesc,
    });
  }
  quotaSocialItems.sort((a, b) => parseTimestampMs(b.publishedAt) - parseTimestampMs(a.publishedAt));

  const timelineEvents = [];
  const vendors = vendorIds.map((vendorId) => {
    const meta = VENDOR_META[vendorId];
    const officialItems = quotaSocialItems.filter((item) => item.vendor === vendorId);
    const latestOfficial = officialItems[0] || null;
    const latestNotifiableOfficial =
      latestOfficial && !isResetPreview(latestOfficial) && latestOfficial.statusKind !== "partial-rollout"
        ? latestOfficial
        : null;
    const officialRecent =
      latestOfficial && Number.isFinite(Date.parse(latestOfficial.publishedAt))
        ? now - Date.parse(latestOfficial.publishedAt) <= 36 * 3600_000
        : false;
    const rawVendorProbe =
      vendorId === "antigravity" ? antigravityProbe : vendorId === "openai" ? openaiProbe : null;
    const expectedResetMs = parseTimestampMs(latestOfficial?.expectedResetAt);
    const previewExpiredWithin7d =
      isResetPreview(latestOfficial) &&
      expectedResetMs > 0 &&
      expectedResetMs < now &&
      now - expectedResetMs <= 7 * 86400_000;
    const previewExpired = previewExpiredWithin7d && now - expectedResetMs <= 24 * 3600_000;
    const openaiWindowStartMs = parseTimestampMs(rawVendorProbe?.latestWindowStart7dAt);
    const latestUsageUpdatedAtMs = parseTimestampMs(rawVendorProbe?.latestUsageUpdatedAt);
    const usageTelemetryFreshForRefutation =
      !latestUsageUpdatedAtMs || now - latestUsageUpdatedAtMs <= 12 * 3600_000;
    const openaiPostPreviewResetVerified = Boolean(
      vendorId === "openai" &&
        previewExpiredWithin7d &&
        rawVendorProbe?.status === "ok" &&
        Number(rawVendorProbe?.activeSubscribedAccounts || 0) > 0 &&
        openaiWindowStartMs >= expectedResetMs - 30 * 60_000 &&
        openaiWindowStartMs <= expectedResetMs + 24 * 3600_000 &&
        openaiWindowStartMs <= now + 5 * 60_000 &&
        (now - openaiWindowStartMs > 24 * 3600_000 ||
          Number(rawVendorProbe?.minWeeklyUtilization ?? 100) <= 25),
    );
    const openaiPostPreviewRecent = Boolean(
      openaiPostPreviewResetVerified && now - openaiWindowStartMs <= 24 * 3600_000,
    );
    const probeRefuted = Boolean(
      !openaiPostPreviewRecent &&
        rawVendorProbe?.verdict === "refuted-in-use" &&
        usageTelemetryFreshForRefutation &&
        !officialRecent &&
        !previewExpired,
    );
    const rawCommunitySummary = communityVendors[vendorId] || null;
    const incidents = (
      Array.isArray(rawCommunitySummary?.recentIncidents) && rawCommunitySummary.recentIncidents.length
        ? rawCommunitySummary.recentIncidents
        : allIncidents.filter((inc) => inc.vendor === vendorId)
    ).slice(0, 4);
    const communitySummary = sanitizeCommunitySummary(vendorId, rawCommunitySummary, incidents, now, {
      refuteResets: probeRefuted,
    });
    const latestCommunityResetTs = parseTimestampMs(communitySummary.latestResetAt);
    const openaiCommunityWithFreshWindowVerified = Boolean(
      vendorId === "openai" &&
        !rawVendorProbe?.manualResetConsumedRecently &&
        rawVendorProbe?.status === "ok" &&
        Number(rawVendorProbe?.activeSubscribedAccounts || 0) > 0 &&
        openaiWindowStartMs > 0 &&
        now - openaiWindowStartMs >= -5 * 60_000 &&
        now - openaiWindowStartMs <= 12 * 3600_000 &&
        Number(rawVendorProbe?.minWeeklyUtilization ?? 100) <= 25 &&
        communitySummary.resetCount12h >= 1 &&
        latestCommunityResetTs > 0 &&
        Math.abs(openaiWindowStartMs - latestCommunityResetTs) <= 12 * 3600_000,
    );
    const confirmedCommunityTimestamps = (Array.isArray(communitySummary.recentClues) ? communitySummary.recentClues : [])
      .filter((c) => c?.signalKind === "reset-confirmed" && c?.feedId !== "sub2api-probe")
      .map((c) => parseTimestampMs(c.publishedAt || c.timestamp))
      .filter((ts) => {
        if (!ts || ts > now + 5 * 60_000) return false;
        if (openaiPostPreviewResetVerified && expectedResetMs > 0) {
          return ts >= expectedResetMs - 30 * 60_000;
        }
        if (openaiWindowStartMs > 0) {
          return Math.abs(openaiWindowStartMs - ts) <= 12 * 3600_000;
        }
        return now - ts <= 12 * 3600_000;
      });
    const earliestWaveCommunityTs = confirmedCommunityTimestamps.length
      ? Math.min(...confirmedCommunityTimestamps)
      : 0;
    const openaiAnchorBaseMs = openaiPostPreviewResetVerified
      ? Math.max(openaiWindowStartMs, expectedResetMs)
      : openaiWindowStartMs;
    const openaiObservedAnchorMs =
      earliestWaveCommunityTs > 0 && openaiAnchorBaseMs > 0
        ? Math.min(openaiAnchorBaseMs, earliestWaveCommunityTs)
        : openaiAnchorBaseMs;
    const vendorProbe =
      rawVendorProbe?.verdict === "reset-observed"
        ? rawVendorProbe
        : openaiPostPreviewResetVerified || openaiCommunityWithFreshWindowVerified
          ? {
              ...rawVendorProbe,
              verdict: "reset-observed",
              lastObservedResetAt:
                rawVendorProbe.lastObservedResetAt ||
                new Date(openaiObservedAnchorMs).toISOString(),
            }
          : rawVendorProbe;
    const clues = Array.isArray(communitySummary.recentClues) ? [...communitySummary.recentClues] : [];
    const probeObservedAt = vendorProbe?.verdict === "reset-observed"
      ? vendorProbe.lastObservedResetAt || vendorProbe.checkedAt || new Date(now).toISOString()
      : "";
    const probeObservedMs = parseTimestampMs(probeObservedAt);
    const probeObservedRecent = Boolean(
      probeObservedMs > 0 && now - probeObservedMs <= 24 * 3600_000,
    );
    const probeCluePrefix = `sub2api-${vendorId}:`;
    if (probeObservedAt && !clues.some((c) => String(c?.id || "").startsWith(probeCluePrefix))) {
      const probeCopy = PROBE_CLUE_COPY[loc] || PROBE_CLUE_COPY["zh-CN"];
      const activeCount = vendorProbe.activeSubscribedAccounts || 1;
      const isBankedCardGrant = vendorId === "openai" && vendorProbe.lastObservedResetKind === "banked_reset";
      const probeTitle =
        vendorId === "openai"
          ? isBankedCardGrant
            ? probeCopy.openaiBankedGrantTitle
            : probeCopy.openaiTitle
          : probeCopy.antigravityTitle;
      const probeSummary =
        vendorId === "openai"
          ? isBankedCardGrant
            ? probeCopy.openaiBankedGrantSummary(activeCount)
            : probeCopy.openaiSummary(activeCount)
          : probeCopy.antigravitySummary(activeCount);
      clues.unshift({
        id: `${probeCluePrefix}${probeObservedAt}`,
        vendor: vendorId,
        signalKind: "reset-confirmed",
        ...(isBankedCardGrant ? { resetKind: "banked_reset" } : {}),
        title: probeTitle,
        summary: probeSummary,
        url: meta.officialStatusUrl,
        author: "Sub2API Probe",
        publishedAt: probeObservedAt,
        feedId: "sub2api-probe",
        feedLabel: probeCopy.feedLabel,
        telemetricallyVerified: true,
      });
    }
    const blogNotices = (
      Array.isArray(communitySummary.recentBlogNotices) && communitySummary.recentBlogNotices.length
        ? communitySummary.recentBlogNotices
        : allBlogNotices.filter((post) => post.vendor === vendorId)
    ).slice(0, 4);

    for (const item of officialItems) timelineEvents.push(item);
    for (const clue of clues) {
      const kind = COMMUNITY_TIMELINE_KINDS.get(clue.signalKind);
      if (!kind) continue;
      timelineEvents.push({
        id: clue.id,
        vendor: vendorId,
        kind,
        statusKind: kind === "community-anomaly" ? "anomaly-alert" : kind === "community-preview" ? "preview" : "observed",
        ...(clue.hasResetPreview || kind === "community-preview" ? { hasResetPreview: true } : {}),
        title: clue.title,
        desc: clue.summary || clue.title,
        url: clue.url,
        publishedAt: clue.publishedAt,
        author: clue.author || "",
        source: clue.feedId,
        sourceLabel: clue.feedLabel || "",
        authorRole: "community",
      });
    }

    const activeIncident = incidents.some(
      (inc) => inc.status !== "resolved" && inc.status !== "postmortem" && inc.impact !== "none",
    );

    const previewExpiredWithCommunity =
      previewExpired &&
      communitySummary.resetCount12h >= 1 &&
      parseTimestampMs(communitySummary.latestResetAt) > expectedResetMs;

    const previewConfirmedInClues =
      previewExpiredWithin7d &&
      clues.some((c) => {
        if (c?.signalKind !== "reset-confirmed") return false;
        const ts = parseTimestampMs(c.publishedAt || c.timestamp);
        return ts > expectedResetMs && ts <= now + 5 * 60_000;
      });

    const latestOfficialTs = parseTimestampMs(latestOfficial?.publishedAt);
    const isPartialRolloutOfficial = Boolean(
      latestOfficial?.statusKind === "partial-rollout" &&
        latestOfficialTs > 0 &&
        now - latestOfficialTs >= -5 * 60_000 &&
        now - latestOfficialTs <= 72 * 3600_000,
    );
    const communityNewerWaveCorroborated =
      !isPartialRolloutOfficial &&
      communitySummary.state === "community-corroborated" &&
      latestCommunityResetTs > 0 &&
      now - latestCommunityResetTs <= 12 * 3600_000 &&
      (!latestOfficialTs || latestCommunityResetTs - latestOfficialTs >= 4 * 3600_000);

    const archiveEvents = mergeVendorArchiveEvents(vendorId, officialItems, clues, loc, {
      communitySummary,
      now,
      ...(previewExpiredWithCommunity || previewConfirmedInClues
        ? { previewConfirmedAt: latestOfficial?.expectedResetAt }
        : {}),
      ...(isPartialRolloutOfficial && !probeObservedRecent
        ? {
            partialRolloutSince: latestOfficial.publishedAt,
            partialRolloutScope: latestOfficial.scope || "Pro 首批（Plus/Business 陆续推送）",
          }
        : {}),
    });
    const cadence = computeVendorCadence(vendorId, archiveEvents, now, loc);
    const lastResetMs = parseTimestampMs(cadence.lastResetAt);
    const ledgerResetRecent = Boolean(
      lastResetMs > 0 &&
        now - lastResetMs >= -5 * 60_000 &&
        now - lastResetMs <= 24 * 3600_000 &&
        (cadence.lastResetType === "full_reset" || cadence.lastResetType === "banked_reset"),
    );
    const previewSupersededByReset = Boolean(
      isResetPreview(latestOfficial) &&
        expectedResetMs > 0 &&
        lastResetMs >= expectedResetMs - 30 * 60_000,
    );

    let overallStatus = "quiet";
    if (probeObservedRecent || previewExpiredWithCommunity || communityNewerWaveCorroborated) {
      overallStatus = "observed";
    } else if (isPartialRolloutOfficial) {
      overallStatus = "partial-rollout";
    } else if (latestOfficial && officialRecent && !previewSupersededByReset) {
      overallStatus =
        latestOfficial.statusKind === "declared" && communitySummary.state === "community-corroborated"
          ? "observed"
          : latestOfficial.statusKind;
    } else if (ledgerResetRecent) {
      overallStatus = "observed";
    } else if (
      communitySummary.state === "community-corroborated" ||
      communitySummary.state === "anomaly-alert" ||
      communitySummary.state === "community-clued"
    ) {
      overallStatus =
        vendorProbe?.verdict === "idle-no-contradiction" && communitySummary.state === "community-clued"
          ? activeIncident
            ? "incident-active"
            : "quiet"
          : communitySummary.state;
    } else if (activeIncident) {
      overallStatus = "incident-active";
    }

    const latestCommunitySignal = clues.find(
      (c) => c.signalKind === "reset-confirmed" || c.signalKind === "post-reset-anomaly",
    );
    const latestVendorSignalAt = Math.max(
      parseTimestampMs(latestOfficial?.publishedAt),
      parseTimestampMs(latestCommunitySignal?.publishedAt),
    );
    const notifyEvent =
      latestCommunitySignal &&
      parseTimestampMs(latestCommunitySignal.publishedAt) >=
        parseTimestampMs((latestNotifiableOfficial || latestOfficial)?.publishedAt)
        ? {
            id: latestCommunitySignal.id,
            title: latestCommunitySignal.title,
            url: latestCommunitySignal.url,
            publishedAt: latestCommunitySignal.publishedAt,
            kind: latestCommunitySignal.signalKind,
          }
        : latestNotifiableOfficial
          ? {
              id: latestNotifiableOfficial.id,
              title: latestNotifiableOfficial.title,
              url: latestNotifiableOfficial.url,
              publishedAt: latestNotifiableOfficial.publishedAt,
              kind: "official-reset",
            }
          : null;

    const monitoredAccounts = AI_X_ACCOUNTS.filter((a) => a.vendor === vendorId).map((a) => {
      const f = socialFeeds.find((x) => x.source === a.source);
      return {
        username: a.username,
        name: a.name,
        source: a.source,
        role: a.role,
        freshnessState: f?.freshnessState || "unknown",
        lastSuccessfulAt: f?.lastSuccessfulAt || "",
      };
    });

    const outlook = computeResetOutlook(vendorId, cadence, {
      community: communitySummary,
      incidents,
      overallStatus,
      now,
      locale: loc,
    });
    const modelPools = getLocalizedModelPools(loc, vendorId)[0] || null;

    return {
      ...meta,
      overallStatus,
      latestSignalAt: latestVendorSignalAt ? new Date(latestVendorSignalAt).toISOString() : "",
      notifyEvent,
      latestOfficial,
      officialItems: officialItems.slice(0, 6),
      community: communitySummary,
      incidents,
      blogNotices,
      monitoredAccounts,
      cadence,
      outlook,
      modelPools,
      ...(vendorProbe ? { accountProbe: vendorProbe } : {}),
      archiveEvents: archiveEvents.slice(0, 32),
    };
  });

  const vendorEventsMap = Object.fromEntries(vendors.map((v) => [v.id, v.archiveEvents || []]));
  const heatmap = buildCombinedHeatmap(vendorEventsMap, 32, now, loc);

  const dedupedEvents = [...new Map(timelineEvents.map((e) => [e.id, e])).values()].sort(
    (a, b) => parseTimestampMs(b.publishedAt) - parseTimestampMs(a.publishedAt),
  );

  return {
    code: 200,
    schema: "ai-quota-radar-v1",
    locale: loc,
    generatedAt: new Date(now).toISOString(),
    communityFeedState: communityParams ? "ok" : "degraded",
    communitySource: communityParams ? communitySource || "fallback-api" : "direct-fallback",
    communityFeeds: Array.isArray(communityParams?.feeds) ? communityParams.feeds : [],
    vendors,
    heatmap,
    events: dedupedEvents.slice(0, 40),
    latestEventIds: Object.fromEntries(vendors.map((v) => [v.id, v.notifyEvent?.id || ""])),
  };
}

export async function loadLiveQuotaRadarSnapshot({
  readerLocale = "zh-CN",
  env = process.env,
  fetchImpl = fetch,
  force = false,
  allowStale = false,
} = {}) {
  const loc = normalizeRadarLocale(readerLocale);
  const cacheKey = `radar:${loc}`;
  const now = Date.now();
  let entry = !force ? cache.get(cacheKey) : null;
  if (!entry || now - entry.at >= CACHE_TTL_MS) {
    if (!pending.has(cacheKey)) {
      pending.set(
        cacheKey,
        (async () => {
          const communityCandidates = resolveCommunityEndpoints(env);
          const [socialResult, communityResolved, antigravityProbe, openaiProbe] = await Promise.all([
            loadAiSocial(fetchImpl, env, { force }).catch(() => ({ data: [], feeds: [] })),
            (async () => {
              let merged = null;
              let mergedSources = 0;
              for (const candidate of communityCandidates) {
                const resJson = await readJsonSafe(candidate.url, fetchImpl, 8000).catch(() => null);
                if (!resJson?.params) continue;
                mergedSources += 1;
                if (!merged) {
                  merged = { params: resJson.params, sourceType: candidate.sourceType };
                } else {
                  const existingIds = new Set((merged.params.feeds || []).map((f) => f.id));
                  const extraFeeds = (Array.isArray(resJson.params.feeds) ? resJson.params.feeds : []).filter(
                    (f) => f?.id && !existingIds.has(f.id),
                  );
                  merged.params = {
                    ...merged.params,
                    vendors: mergeCommunityVendorPayloads(merged.params.vendors, resJson.params.vendors),
                    feeds: [...(merged.params.feeds || []), ...extraFeeds],
                  };
                }
                if (mergedSources >= 2 && merged.params?.vendors?.grok) break;
              }
              return merged;
            })(),
            probeAntigravityQuotaWithSub2Api({ env, fetchImpl, force, now: Date.now() }).catch(() => null),
            probeOpenAiQuotaWithSub2Api({ env, fetchImpl, force, now: Date.now() }).catch(() => null),
          ]);
          if (communityResolved?.params) {
            lastCommunityParams = communityResolved;
          }
          const resolvedCommunityParams = communityCandidates.length
            ? communityResolved?.params || lastCommunityParams?.params || null
            : null;
          const resolvedCommunitySource = communityResolved?.sourceType || lastCommunityParams?.sourceType || "";
          let fallbackIncidents = [];
          let fallbackBlogNotices = [];
          if (!resolvedCommunityParams) {
            const [claudeInc, openaiInc, blogXml] = await Promise.all([
              readJsonSafe("https://status.claude.com/api/v2/incidents.json", fetchImpl, 5000).catch(() => null),
              readJsonSafe("https://status.openai.com/api/v2/incidents.json", fetchImpl, 5000).catch(() => null),
              readTextSafe("https://antigravity.google/blog/rss.xml", fetchImpl, 5000).catch(() => ""),
            ]);
            fallbackIncidents = [
              ...parseIncidentsFallback(claudeInc, "claude"),
              ...parseIncidentsFallback(openaiInc, "openai"),
            ];
            fallbackBlogNotices = parseAntigravityRssFallback(blogXml);
          }
          const projected = projectAiSocialPublicRows(socialResult.data || [], { readerLocale: loc });
          const snapshot = buildQuotaRadarSnapshot({
            socialItems: projected.data || [],
            socialFeeds: socialResult.feeds || [],
            communityParams: resolvedCommunityParams,
            communitySource: resolvedCommunitySource,
            antigravityProbe,
            openaiProbe,
            fallbackIncidents,
            fallbackBlogNotices,
            readerLocale: loc,
            now: Date.now(),
          });
          const record = { at: Date.now(), snapshot };
          cache.set(cacheKey, record);
          return record;
        })().finally(() => pending.delete(cacheKey)),
      );
    }
    if (allowStale && entry && now - entry.at < MAX_RADAR_SNAPSHOT_AGE_MS) {
      void pending.get(cacheKey).catch(() => {});
      return { ...entry.snapshot, snapshotStale: true };
    }
    entry = await pending.get(cacheKey);
  }
  return entry.snapshot;
}

const RSS_COPY = {
  "zh-CN": {
    channelTitle: "AI 额度重置雷达 - Antigravity / ChatGPT / Claude / Grok",
    channelDesc: "实时跟踪 Antigravity、ChatGPT (Codex)、Claude 与 xAI Grok 官方额度重置声明、linux.do 社区实测与限时补贴信号。",
    anomaly: "消耗异常预警",
    community: "社区重置实测",
    preview: "社区预告",
    official: "官方/核心团队",
  },
  "zh-TW": {
    channelTitle: "AI 額度重置雷達 - Antigravity / ChatGPT / Claude / Grok",
    channelDesc: "即時追蹤 Antigravity、ChatGPT (Codex)、Claude 與 xAI Grok 官方額度重置公告、社群實測與限時補貼。",
    anomaly: "消耗異常預警",
    community: "社群重置實測",
    preview: "社群預告",
    official: "官方/核心團隊",
  },
  en: {
    channelTitle: "AI Quota Reset Radar - Antigravity / ChatGPT / Claude / Grok",
    channelDesc: "Live tracking for official quota resets, banked cards, promo credits & linux.do signals across Antigravity, ChatGPT Codex, Claude & xAI Grok.",
    anomaly: "Drain Anomaly Alert",
    community: "Community Reset",
    preview: "Community preview",
    official: "Official / Team",
  },
  ja: {
    channelTitle: "AI クォータリセットレーダー - Antigravity / ChatGPT / Claude / Grok",
    channelDesc: "Antigravity・ChatGPT Codex・Claude・xAI Grok の公式クォータリセット・カード配布・コミュニティ検証をリアルタイム追跡。",
    anomaly: "消費異常アラート",
    community: "コミュニティ確認",
    preview: "コミュニティの予告",
    official: "公式・コアチーム",
  },
  ko: {
    channelTitle: "AI 할당량 초기화 레이더 - Antigravity / ChatGPT / Claude / Grok",
    channelDesc: "Antigravity, ChatGPT Codex, Claude, xAI Grok의 공식 할당량 초기화, 예약 카드, 프로모션 및 커뮤니티 실측을 실시간 추적합니다.",
    anomaly: "소모 이상 경보",
    community: "커뮤니티 실측",
    preview: "커뮤니티 예고",
    official: "공식 / 핵심 팀",
  },
};

export function renderQuotaRadarRss(snapshot, siteUrl = "https://hot.wuaishare.cn", vendorFilter = "") {
  const baseUrl = String(siteUrl || "https://hot.wuaishare.cn").replace(/\/+$/, "");
  const loc = normalizeRadarLocale(snapshot?.locale);
  const slug = VENDOR_SLUG_BY_ID[vendorFilter] || "";
  const pageUrl = slug ? `${baseUrl}/ai-quota-radar/${slug}` : `${baseUrl}/ai-quota-radar`;
  const selfUrl = `${baseUrl}/api/ai-quota-resets.rss${vendorFilter ? `?vendor=${vendorFilter}&locale=${loc}` : ""}`;
  const t = RSS_COPY[loc];

  const itemsXml = (Array.isArray(snapshot?.events) ? snapshot.events : [])
    .slice(0, 30)
    .map((event) => {
      const pubDate = event.publishedAt ? new Date(event.publishedAt).toUTCString() : new Date().toUTCString();
      const vendorMeta = VENDOR_META[event.vendor]?.shortName || event.vendor || "AI";
      const kindLabel = event.kind === "community-preview" ? t.preview :
        event.kind === "community-anomaly"
          ? t.anomaly
          : event.kind === "community-reset"
            ? t.community
            : t.official;
      return `    <item>
      <title>${escapeXml(`[${vendorMeta} · ${kindLabel}] ${event.title}`)}</title>
      <link>${escapeXml(event.url || pageUrl)}</link>
      <guid isPermaLink="false">${escapeXml(event.id || event.url)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <category>${escapeXml(vendorMeta)}</category>
      <description>${escapeXml(event.desc || event.title)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(t.channelTitle)}</title>
    <link>${escapeXml(pageUrl)}</link>
    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(t.channelDesc)}</description>
    <language>${escapeXml(loc)}</language>
    <lastBuildDate>${escapeXml(new Date(snapshot?.generatedAt || Date.now()).toUTCString())}</lastBuildDate>
${itemsXml}
  </channel>
</rss>\n`;
}

const toIcsUtc = (isoOrMs) => {
  const d = new Date(isoOrMs);
  if (!Number.isFinite(d.getTime())) return "";
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
};

const escapeIcs = (value) =>
  String(value ?? "")
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replace(/\r?\n/g, "\\n");

const ICS_COPY = {
  "zh-CN": {
    calName: "吾爱热榜 · AI 额度重置日历",
    kinds: { banked_reset: "重置卡", promo_credits: "限时补贴", policy: "限额优化", community_reset: "社区实测", full_reset: "全员重置" },
    scope: "适用范围",
    source: "原文链接",
    seeOfficial: "见官方说明",
    expPrefix: "⏳ 到期提醒：",
    expSuffix: "免费重置卡截止兑换",
    expBody: "请于到期前使用",
    expAlarm: "将在 12 小时后过期",
  },
  "zh-TW": {
    calName: "吾愛熱榜 · AI 額度重置日曆",
    kinds: { banked_reset: "重置卡", promo_credits: "限時補貼", policy: "限額最佳化", community_reset: "社群實測", full_reset: "全員重置" },
    scope: "適用範圍",
    source: "原文連結",
    seeOfficial: "見官方說明",
    expPrefix: "⏳ 到期提醒：",
    expSuffix: "免費重置卡截止兌換",
    expBody: "請於到期前使用",
    expAlarm: "將在 12 小時後過期",
  },
  en: {
    calName: "wuaihot · AI Quota Reset Calendar",
    kinds: { banked_reset: "Banked Card", promo_credits: "Promo Credits", policy: "Policy Update", community_reset: "Community Verified", full_reset: "Global Reset" },
    scope: "Eligibility",
    source: "Source URL",
    seeOfficial: "See official note",
    expPrefix: "⏳ Expiring Soon: ",
    expSuffix: " banked reset card deadline",
    expBody: "Redeem before expiry via",
    expAlarm: " expires in 12 hours",
  },
  ja: {
    calName: "wuaihot · AI クォータリセットカレンダー",
    kinds: { banked_reset: "リセット券", promo_credits: "特典クレジット", policy: "仕様変更", community_reset: "コミュニティ報告", full_reset: "全体リセット" },
    scope: "対象範囲",
    source: "一次ソース",
    seeOfficial: "公式案内参照",
    expPrefix: "⏳ 期限通知：",
    expSuffix: " 無料リセット券の利用期限",
    expBody: "期限までに設定画面から適用してください：",
    expAlarm: " の期限まであと12時間です",
  },
  ko: {
    calName: "wuaihot · AI 할당량 초기화 캘린더",
    kinds: { banked_reset: "예약 카드", promo_credits: "프로모션", policy: "정책 변경", community_reset: "커뮤니티 확인", full_reset: "전체 초기화" },
    scope: "적용 대상",
    source: "원문 링크",
    seeOfficial: "공식 안내 참조",
    expPrefix: "⏳ 만료 알림: ",
    expSuffix: " 무료 예약 초기화 카드 마감",
    expBody: "만료 전에 사용하세요:",
    expAlarm: " 만료 12시간 전입니다",
  },
};

export function renderQuotaRadarIcs(snapshot, siteUrl = "https://hot.wuaishare.cn", vendorFilter = "") {
  const baseUrl = String(siteUrl || "https://hot.wuaishare.cn").replace(/\/+$/, "");
  const loc = normalizeRadarLocale(snapshot?.locale);
  const slug = VENDOR_SLUG_BY_ID[vendorFilter] || "";
  const pageUrl = slug ? `${baseUrl}/ai-quota-radar/${slug}` : `${baseUrl}/ai-quota-radar`;
  const stamp = toIcsUtc(snapshot?.generatedAt || Date.now());
  const c = ICS_COPY[loc];
  const vevents = [];

  for (const vendor of Array.isArray(snapshot?.vendors) ? snapshot.vendors : []) {
    const shortName = vendor.shortName || vendor.name || vendor.id;
    for (const item of Array.isArray(vendor.archiveEvents) ? vendor.archiveEvents.slice(0, 12) : []) {
      const start = toIcsUtc(item.date);
      if (!start) continue;
      const endMs = parseTimestampMs(item.date) + 30 * 60_000;
      const kindTag = c.kinds[item.kind] || c.kinds.full_reset;
      vevents.push([
        "BEGIN:VEVENT",
        `UID:${escapeIcs(`${vendor.id}-${item.id}@hot.wuaishare.cn`)}`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${start}`,
        `DTEND:${toIcsUtc(endMs)}`,
        `SUMMARY:${escapeIcs(`[${shortName} · ${kindTag}] ${item.title}`)}`,
        `DESCRIPTION:${escapeIcs(`${c.scope}: ${item.scope || c.seeOfficial}\n${c.source}: ${item.url || pageUrl}`)}`,
        `URL:${escapeIcs(item.url || pageUrl)}`,
        "END:VEVENT",
      ].join("\r\n"));
    }

    for (const grant of Array.isArray(vendor.cadence?.activeBankedGrants) ? vendor.cadence.activeBankedGrants : []) {
      if (!grant?.usableUntil || !parseTimestampMs(grant.usableUntil)) continue;
      const expStart = toIcsUtc(grant.usableUntil);
      const expEnd = toIcsUtc(parseTimestampMs(grant.usableUntil) + 30 * 60_000);
      vevents.push([
        "BEGIN:VEVENT",
        `UID:${escapeIcs(`expiry-${vendor.id}-${grant.id}@hot.wuaishare.cn`)}`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${expStart}`,
        `DTEND:${expEnd}`,
        `SUMMARY:${escapeIcs(`${c.expPrefix}${shortName} ${c.expSuffix}`)}`,
        `DESCRIPTION:${escapeIcs(`${c.expBody} ${grant.claimPath || "Settings > Usage"}.\n${c.source}: ${grant.url || pageUrl}`)}`,
        `URL:${escapeIcs(grant.url || pageUrl)}`,
        "BEGIN:VALARM",
        "TRIGGER:-PT12H",
        "ACTION:DISPLAY",
        `DESCRIPTION:${escapeIcs(`${shortName}${c.expAlarm}`)}`,
        "END:VALARM",
        "END:VEVENT",
      ].join("\r\n"));
    }
  }

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//wuaihot//AI Quota Reset Radar//CN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcs(c.calName)}`,
    "X-WR-TIMEZONE:UTC",
    ...vevents,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export async function handleAiQuotaResets({ req, res, pathValue, env = process.env, fetchImpl = fetch }) {
  if (!["ai-quota-resets", "ai-quota-resets.rss", "ai-quota-resets.ics"].includes(pathValue)) return false;
  const fail = (code, message) => {
    res.setHeader("cache-control", "no-store");
    res.status(code).json({ code, message });
    return true;
  };
  if (!["GET", "HEAD"].includes(req.method)) {
    res.setHeader("allow", "GET, HEAD");
    return fail(405, "Method not allowed");
  }
  const allowedQuery = new Set(["path", "locale", "format", "vendor", "cache"]);
  if (Object.keys(req.query || {}).some((k) => !allowedQuery.has(k))) {
    return fail(400, "Unsupported query");
  }
  const readerLocale = String(req.query?.locale || "zh-CN");
  if (!SUPPORTED_RADAR_LOCALES.includes(readerLocale)) {
    return fail(400, "Unsupported locale");
  }
  const vendorFilter = String(req.query?.vendor || "").trim().toLowerCase();
  if (vendorFilter && !SUPPORTED_VENDORS.includes(vendorFilter)) {
    return fail(400, "Unsupported vendor");
  }
  const formatQuery = String(req.query?.format || "").toLowerCase();
  const wantsIcs = pathValue === "ai-quota-resets.ics" || formatQuery === "ics";
  const wantsRss = pathValue === "ai-quota-resets.rss" || formatQuery === "rss";
  const force = String(req.query?.cache || "").toLowerCase() === "false";

  try {
    let snapshot = await loadLiveQuotaRadarSnapshot({ readerLocale, env, fetchImpl, force, allowStale: !wantsIcs && !wantsRss });
    if (vendorFilter) {
      snapshot = {
        ...snapshot,
        vendors: snapshot.vendors.filter((v) => v.id === vendorFilter),
        events: snapshot.events.filter((e) => e.vendor === vendorFilter),
      };
    }

    if (wantsIcs) {
      res.setHeader("content-type", "text/calendar; charset=utf-8");
      res.setHeader("content-disposition", 'inline; filename="ai-quota-resets.ics"');
      res.setHeader("cache-control", "public, max-age=300, stale-while-revalidate=600");
      res.status(200).send(renderQuotaRadarIcs(snapshot, env.VITE_SITE_URL, vendorFilter));
      return true;
    }

    if (wantsRss) {
      res.setHeader("content-type", "application/rss+xml; charset=utf-8");
      res.setHeader("cache-control", "public, max-age=60, stale-while-revalidate=120");
      res.status(200).send(renderQuotaRadarRss(snapshot, env.VITE_SITE_URL, vendorFilter));
      return true;
    }

    res.setHeader("cache-control", force || snapshot.snapshotStale ? "no-store" : "public, max-age=60, stale-while-revalidate=120");
    res.status(200).json(snapshot);
    return true;
  } catch {
    return fail(503, "AI quota radar temporarily unavailable");
  }
}

const WEBHOOK_TEST_TEXT = {
  "zh-CN": "✅ 吾爱热榜 AI 额度重置雷达 Webhook 连通测试成功！后续可通过浏览器通知或 GitHub Actions 自动接收 Antigravity / ChatGPT / Claude / Grok 额度重置提醒。",
  "zh-TW": "✅ 吾愛熱榜 AI 額度重置雷達 Webhook 連通測試成功！後續可即時接收 Antigravity / ChatGPT / Claude / Grok 額度重置提醒。",
  en: "✅ wuaihot AI Quota Radar webhook test succeeded! Your bot channel is verified for Antigravity, ChatGPT, Claude & Grok quota alerts.",
  ja: "✅ wuaihot AI クォータリセットレーダー Webhook テスト成功！Antigravity / ChatGPT / Claude / Grok の通知連携が正常に構成されました。",
  ko: "✅ wuaihot AI 할당량 초기화 레이더 Webhook 연결 테스트 성공! Antigravity / ChatGPT / Claude / Grok 초기화 알림 수신이 확인되었습니다.",
};

function resolveAllowlistedWebhookTarget(body) {
  const channel = String(body?.channel || "").trim().toLowerCase();
  const locale = normalizeRadarLocale(body?.locale);
  const message = WEBHOOK_TEST_TEXT[locale];

  if (channel === "telegram") {
    const token = String(body?.botToken || "").trim();
    const chatId = String(body?.chatId || "").trim();
    if (!/^\d{6,14}:[A-Za-z0-9_-]{20,64}$/.test(token)) {
      return { ok: false, error: "Invalid Telegram bot token format" };
    }
    if (!/^-?\d{4,20}$|^@[A-Za-z0-9_]{3,64}$/.test(chatId)) {
      return { ok: false, error: "Invalid Telegram chat_id" };
    }
    return {
      ok: true,
      targetUrl: `https://api.telegram.org/bot${token}/sendMessage`,
      payload: { chat_id: chatId, text: message },
      channel,
    };
  }

  let parsed;
  try {
    parsed = new URL(String(body?.webhookUrl || "").trim());
  } catch {
    return { ok: false, error: "Invalid webhook URL" };
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.port) {
    return { ok: false, error: "Only clean HTTPS official webhook URLs are allowed" };
  }

  if (channel === "feishu") {
    if (parsed.hostname !== "open.feishu.cn" || !parsed.pathname.startsWith("/open-apis/bot/v2/hook/")) {
      return { ok: false, error: "Feishu webhook must use https://open.feishu.cn/open-apis/bot/v2/hook/..." };
    }
    return {
      ok: true,
      targetUrl: parsed.href,
      payload: { msg_type: "text", content: { text: message } },
      channel,
    };
  }

  if (channel === "wecom") {
    if (parsed.hostname !== "qyapi.weixin.qq.com" || parsed.pathname !== "/cgi-bin/webhook/send" || !parsed.searchParams.get("key")) {
      return { ok: false, error: "WeCom webhook must use https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=..." };
    }
    return {
      ok: true,
      targetUrl: parsed.href,
      payload: { msgtype: "text", text: { content: message } },
      channel,
    };
  }

  return { ok: false, error: "Unsupported webhook channel" };
}

/**
 * Stateless SSRF-guarded test ping proxy for user-owned Feishu / WeCom / Telegram bots.
 * Zero server persistence; only strict official HTTPS domains allowed with redirects blocked.
 */
export async function handleAiQuotaWebhookTest({
  req,
  res,
  pathValue,
  readBodyFn = null,
  fetchImpl = fetch,
}) {
  if (pathValue !== "ai-quota-webhook-test") return false;
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") {
    res.setHeader("allow", "POST");
    res.status(405).json({ code: 405, message: "Method not allowed" });
    return true;
  }

  let bodyObj = req.body;
  if (!bodyObj || typeof bodyObj !== "object") {
    const raw = typeof readBodyFn === "function" ? await readBodyFn(req) : "";
    if (!raw || raw.length > 16 * 1024) {
      res.status(400).json({ code: 400, message: "Invalid or oversized JSON payload" });
      return true;
    }
    try {
      bodyObj = JSON.parse(raw);
    } catch {
      res.status(400).json({ code: 400, message: "Malformed JSON body" });
      return true;
    }
  }

  const resolved = resolveAllowlistedWebhookTarget(bodyObj);
  if (!resolved.ok) {
    res.status(400).json({ code: 400, message: resolved.error });
    return true;
  }

  try {
    const upstream = await fetchImpl(resolved.targetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "User-Agent": "wuaihot-ai-quota-webhook-test/1.0" },
      body: JSON.stringify(resolved.payload),
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    const upstreamJson = await upstream.json().catch(() => null);
    const providerOk =
      upstream.ok &&
      (resolved.channel === "feishu"
        ? upstreamJson?.code === 0 || upstreamJson?.StatusCode === 0
        : resolved.channel === "wecom"
          ? upstreamJson?.errcode === 0
          : upstreamJson?.ok === true);

    if (!providerOk) {
      res.status(502).json({
        code: 502,
        ok: false,
        channel: resolved.channel,
        upstreamStatus: upstream.status,
        message: "Bot endpoint rejected the test payload; verify webhook key/token",
      });
      return true;
    }

    res.status(200).json({
      code: 200,
      ok: true,
      channel: resolved.channel,
      message: "Test ping delivered",
    });
    return true;
  } catch {
    res.status(502).json({ code: 502, ok: false, channel: resolved.channel, message: "Failed to reach official bot gateway" });
    return true;
  }
}
