import { AI_X_ACCOUNTS } from "../config/ai-social.js";

const KNOWN_HISTORICAL_X = Object.freeze({
  _anshulr: { name: "Anshul Ramachandran", role: "employee", organization: "Google" },
  lydiahallie: { name: "Lydia Hallie", role: "employee", organization: "Anthropic" },
  openai: { name: "OpenAI", role: "official", organization: "OpenAI" },
  openaidevs: { name: "OpenAI Developers", role: "official", organization: "OpenAI" },
  anthropicai: { name: "Anthropic", role: "official", organization: "Anthropic" },
  claudedevs: { name: "Claude Devs", role: "official", organization: "Anthropic" },
  grok: { name: "Grok", role: "official", organization: "xAI" },
  bot: { name: "Grok Bot", role: "official", organization: "xAI" },
  spacexsi: { name: "SpaceXSI", role: "official", organization: "xAI" },
  elonmusk: { name: "Elon Musk", role: "employee", organization: "xAI" },
});

const VENDOR_ORG_DEFAULTS = Object.freeze({
  antigravity: { name: "Antigravity", handle: "@antigravity", org: "Google", verifyBadge: "org" },
  openai: { name: "OpenAI Developers", handle: "@OpenAIDevs", org: "OpenAI", verifyBadge: "org" },
  claude: { name: "Claude Devs", handle: "@ClaudeDevs", org: "Anthropic", verifyBadge: "org" },
  grok: { name: "Grok", handle: "@grok", org: "xAI", verifyBadge: "org" },
});

export const AVATAR_FILE_BY_HANDLE = Object.freeze({
  _mohansolo: "_mohansolo.jpg",
  thsottiaux: "thsottiaux.jpg",
  claudedevs: "claudedevs.png",
  bot: "bot.jpg",
  grok: "grok.jpg",
  openaidevs: "openaidevs.jpg",
  openai: "openai.jpg",
  antigravity: "antigravity.png",
  anthropicai: "anthropicai.jpg",
  claudeai: "claudeai.jpg",
  bcherny: "bcherny.jpg",
  trq212: "trq212.jpg",
  elonmusk: "elonmusk.jpg",
  spacexsi: "spacexsi.jpg",
  _anshulr: "_anshulr.jpg",
  lydiahallie: "lydiahallie.jpg",
});

const VENDOR_DEFAULT_AVATAR = Object.freeze({
  antigravity: "antigravity.png",
  openai: "openai.jpg",
  claude: "claudeai.jpg",
  grok: "grok.jpg",
});

/**
 * Extract normalized `@username` handle from an X/Twitter status URL.
 */
export function extractXHandleFromUrl(url = "") {
  const raw = String(url || "").trim();
  if (!raw) return "";
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();
    if (!/(?:^|\.)(?:x\.com|twitter\.com)$/.test(host)) return "";
    const segments = u.pathname.split("/").filter(Boolean);
    if (!segments.length) return "";
    const candidate = segments[0].replace(/^@/, "");
    if (!candidate || ["i", "intent", "search", "explore"].includes(candidate.toLowerCase())) {
      return "";
    }
    return `@${candidate}`;
  } catch {
    return "";
  }
}

/**
 * Extract concise single-line excerpt from an original X post body for preview cards.
 */
export function extractPostHighlightSnippet(text = "", maxLen = 140) {
  const clean = String(text || "")
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (!clean.length) return "";
  const firstMeaningful = clean[0];
  if (firstMeaningful.length <= maxLen) return firstMeaningful;
  return `${firstMeaningful.slice(0, Math.max(12, maxLen - 1)).trimEnd()}…`;
}

function lookupXIdentity(rawHandle, rawAuthor, authorRole, vendorId) {
  const cleanUsername = String(rawHandle || "").replace(/^@/, "").trim();
  const key = cleanUsername.toLowerCase();
  const accountMatch = key
    ? AI_X_ACCOUNTS.find((a) => a.username.toLowerCase() === key)
    : null;
  const fallbackMatch = key ? KNOWN_HISTORICAL_X[key] : null;
  const vendorFallback = VENDOR_ORG_DEFAULTS[vendorId] || {
    name: vendorId || "AI",
    handle: "",
    org: "",
    verifyBadge: "team",
  };

  const handle = cleanUsername ? `@${accountMatch?.username || cleanUsername}` : "";
  const cleanedAuthor = String(rawAuthor || "")
    .replace(/\s*\(@[^)]+\)\s*$/, "")
    .trim();
  const authorName =
    cleanedAuthor || accountMatch?.name || fallbackMatch?.name || vendorFallback.name;
  const role = String(
    accountMatch?.role || fallbackMatch?.role || authorRole || (handle ? "employee" : "official"),
  ).toLowerCase();
  const verifyBadge = role === "official" ? "org" : "team";
  const organization =
    accountMatch?.organization || fallbackMatch?.organization || vendorFallback.org;

  const resolvedHandle = handle || vendorFallback.handle;
  const avatarKey = resolvedHandle.replace(/^@/, "").toLowerCase();
  const avatarFile = AVATAR_FILE_BY_HANDLE[avatarKey] || VENDOR_DEFAULT_AVATAR[vendorId] || "";

  return {
    authorName,
    handle: resolvedHandle,
    organization,
    verifyBadge,
    avatarUrl: avatarFile ? `/avatars/x/${avatarFile}` : "",
    avatarInitial: (authorName[0] || vendorFallback.name[0] || "A").toUpperCase(),
  };
}

/**
 * Build uniform simulated official X post card & lightbox proof data from live or archive record.
 */
export function buildOfficialPostViewModel({
  vendorId = "",
  brandTitle = "",
  latestOfficial = null,
  lastHistoricalOfficial = null,
  isPreview = false,
  noteTime = "",
} = {}) {
  const activeRecord = latestOfficial || lastHistoricalOfficial;
  if (!activeRecord) return null;

  const isRecent = Boolean(latestOfficial);
  const url = String(activeRecord.url || "").trim();
  const rawHandle = extractXHandleFromUrl(url);
  const title = String(activeRecord.title || "").trim();
  const originalDesc = String(activeRecord.originalDesc || "").trim();
  const desc = String(activeRecord.desc || "").trim();
  const publishedAt = String(activeRecord.publishedAt || activeRecord.date || "").trim();

  const identity = lookupXIdentity(
    rawHandle,
    activeRecord.author || "",
    activeRecord.authorRole || "",
    vendorId,
  );

  // Only surface secondary English/original quote when it provides distinct original wording.
  const distinctOriginal =
    originalDesc && originalDesc !== title && originalDesc !== desc
      ? originalDesc
      : originalDesc && originalDesc !== title
        ? originalDesc
        : "";
  const originalQuote = extractPostHighlightSnippet(distinctOriginal);
  const originalPreview = extractPostHighlightSnippet(
    distinctOriginal.replace(/\s*\n+\s*/g, " "),
    220,
  );
  const chineseSummary = desc && desc !== title && desc !== originalDesc ? desc : "";

  return {
    id: String(activeRecord.id || `${vendorId}:${url || publishedAt}`),
    vendorId,
    brandTitle: brandTitle || vendorId,
    isRecent,
    isPreview: Boolean(isPreview),
    statusKind: String(activeRecord.statusKind || activeRecord.kind || "official-reset"),
    kind: String(activeRecord.kind || (isRecent ? "official-reset" : "full_reset")),
    title,
    chineseSummary,
    originalFull: distinctOriginal || originalDesc,
    originalQuote,
    originalPreview,
    scope: String(activeRecord.scope || ""),
    claimPath: String(activeRecord.claimPath || ""),
    usableUntil: String(activeRecord.usableUntil || ""),
    url,
    publishedAt,
    noteTime: String(noteTime || ""),
    authorName: identity.authorName,
    handle: identity.handle,
    organization: identity.organization,
    verifyBadge: identity.verifyBadge,
    avatarUrl: identity.avatarUrl,
    avatarInitial: identity.avatarInitial,
  };
}
