export const tiboDotConfirmedResetCompletion=(text)=>/^(?:my\s+dot\s+just\s+confirmed\s+(?:that\s+)?(?:the\s+)?reset\s+(?:is\s+done|completed|finished)|dot\s+confirmed\s+(?:that\s+)?(?:the\s+)?reset\s+(?:is\s+done|completed|finished))[.!]?$/i.test(String(text||'').trim());

// A source-backed completion claim is bound to the *author's own quoted ETA*.
// "It's done" is not evidence of every account's balance or plan eligibility.
export function tiboResetCompletionKind(text,quoted) {
  const message=String(text||'').trim();
  if(tiboDotConfirmedResetCompletion(message)
    &&(!quoted||String(quoted?.username||'').toLowerCase()==='thsottiaux'))return 'declared-done';
  if(String(quoted?.username||'').toLowerCase()!=='thsottiaux')return '';
  const context=String(quoted?.text||'').trim();
  if(/^Put the reset in the bag\.\s*All propagated\.?$/i.test(message)
    &&/^Global reset (?:landing )?by EOD\b/i.test(context))return 'propagated';
  // The short primary only proves the author's own completion claim when
  // it directly quotes his verified timestamp post. The timestamp by itself
  // does NOT prove when an individual balance changed.
  if(/^It is all propagated\.(?:\s+Enjoy some mad codexing tomorrow\.\s+Fun week ahead too\.\s+https:\/\/t\.co\/[A-Za-z0-9]{8,20})?$/i.test(message)
    && /^By midnight PST\.?$/i.test(context)
    && /^https:\/\/x\.com\/thsottiaux\/status\/\d{1,24}$/.test(String(quoted?.url||'')))
    return 'propagated-eta';
  if(/^What would you like with your side of reset\?\s*It's done\.?$/i.test(message)
    &&/^Global reset landing by EOD PST time\b/i.test(context)
    &&/^https:\/\/x\.com\/thsottiaux\/status\/\d{1,24}$/.test(String(quoted?.url||'')))return 'declared-done';
  // Day 10: same-author completion quoting his exact two-hour rollout ETA.
  // The post confirms the author's declared completion, never individual balances.
  if(/^Done and dusted\.?$/i.test(message)
    &&/^Landing within the next 2 hours\.?$/i.test(context)
    &&/^https:\/\/x\.com\/thsottiaux\/status\/\d{1,24}$/.test(String(quoted?.url||'')))return 'declared-done';
  // Same-author propagation completion quoting his own scheduled Global reset post.
  if(/\b(?:all\s+done|all\s+propagated|it['’]?s\s+done)\b/i.test(message)
    &&/\b(?:propagat(?:e|ed|ing|ion)|reset)\b/i.test(message)
    &&/^Global reset\b/i.test(context)
    &&/^https:\/\/x\.com\/thsottiaux\/status\/\d{1,24}$/.test(String(quoted?.url||'')))return 'propagated';
  return '';
}
// Employee commentary about a possible future usage plan is a separate
// proposal, never an accomplished reset or an official product announcement.
export const tiboUsagePlanIntent=text=>/^Good plans are simple\.\s*I have one that should result in significantly more usage for everyone\.\s*Hope to get it done soon\.?$/i.test(String(text||'').trim());

// Tibo sometimes adds a short preface before "Day N / Reset". Parse only
// an explicit reset marker near the start of his own original post; a Day
// number or reset joke alone never establishes completion or eligibility.
export function tiboDayResetNumber(text) {
  const message=String(text||'').trim();
  const match=message.match(/\bDay\s+(\d{1,3})\s*[/:-]\s*(?:Reset|Le\s+limit\s+reset)\b/i);
  if(!match||match.index>160)return 0;
  const day=Number(match[1]);
  return Number.isSafeInteger(day)&&day>=1&&day<=100?day:0;
}

// A narrowly source-verifiable Day ship: an operational capacity fix is a
// product update, not a quota reset. Do not admit a generic Day N diary entry.
export function tiboDayCapacityImprovement(text) {
  const value=String(text||'').trim();
  const match=/^Day\s+(\d{1,3})\s*[/:-]/i.exec(value);
  if(!match||!/\bwe(?:'ve| have) landed a series of changes and more compute\b/i.test(value)
    ||!/selected model is at capacity/i.test(value)
    ||!/continue by itself/i.test(value))return 0;
  const day=Number(match[1]);
  return Number.isSafeInteger(day)&&day>=1&&day<=100?day:0;
}
// A narrowly provable Tibo Day ship: improved Codex & Work effective usage
// through cross-subagent context reuse, cache retention and request routing.
// This is NOT a quota increase/reset; a generic 'Day N' does not qualify.
export function tiboDayContextReuseImprovement(text) {
  const value=String(text||'').trim();
  const match=/^Day\s+(\d{1,3})\s*[/:-]/i.exec(value);
  if(!match
    || !/we(?:['’]ve| have) made improvements to Codex\s*(?:&|&amp;)\s*Work that increase the effective usage you get/i.test(value)
    || !/reusing context across subagents/i.test(value)
    || !/keeping context cached longer/i.test(value)
    || !/improved request routing/i.test(value)
    || !/increase cache hits/i.test(value))return 0;
  const day=Number(match[1]);
  return Number.isSafeInteger(day)&&day>=1&&day<=100?day:0;
}
// Source-specific Day 14 desktop editing announcement. A numbered post
// is not a reset; constrain this to its independently observable feature.
export function tiboDayDesktopThreadEditImprovement(text) {
  const value=String(text||'').trim();
  const match=/^Day\s+(\d{1,3})\s*[/:-]/i.exec(value);
  if(!match ||
    !/small quality of life improvement/i.test(value) ||
    !/you can now edit previous messages within a thread in the desktop app/i.test(value))
    return 0;
  const day=Number(match[1]);
  return Number.isSafeInteger(day)&&day>=1&&day<=100?day:0;
}
// Source-backed upcoming reset: "reset day" does not prove completion.
// This is a semantic pattern, not a Day 17 hardcode or timing prediction.
export function tiboDayResetPreviewNumber(text) {
  const value=String(text||'').trim();
  const match=/^Day\s+(\d{1,3})\s*[/:-]\s*[\s\S]{0,130}?\b(?:it['’]s reset day today\b|today is reset day\b|today is a reset(?=[.!]|$))/i.exec(value);
  if(!match||/\b(?:not|never)\s+(?:a\s+)?reset day\b/i.test(value.slice(0,180)))return 0;
  const day=Number(match[1]);
  return Number.isSafeInteger(day)&&day>=1&&day<=100?day:0;
}
// An author's colloquial Day notice can mention a reset without proving
// that any user's balance changed. Do not broaden the canonical "Day N/ Reset"
// detector or interpret a generic cooking/diary post as a completed rollout.
export function tiboDayColloquialResetMention(text) {
  const value=String(text||'').trim();
  const match=/^Day\s+(\d{1,3})\s*[/:-]\s*Nevermind,\s*we(?:'|’)?re still cooking\.{3}\s*and reset\.\s*Enjoy\.?$/i.exec(value);
  const day=match?Number(match[1]):0;
  return Number.isSafeInteger(day)&&day>=1&&day<=100?day:0;
}
// The author's own literal Day 20 notice is a reset *mention* only.
// Do not treat "rest" as evidence of propagation or account eligibility.
export function tiboDayRestResetMention(text) {
  const value=String(text||'').trim();
  const match=/^Day\s+(\d{1,3})\s*[/:-]\s*Rest and reset\.?$/i.exec(value);
  const day=match?Number(match[1]):0;
  return Number.isSafeInteger(day)&&day>=1&&day<=100?day:0;
}
// Day-series source claim: API 12-hour caching and logged-in Codex/Work
// resume-cache improvements. It is NOT a usage reset, a quota increase,
// or proof of indefinite storage of a conversation.
export function tiboDayApiCacheImprovement(text) {
  const value=String(text||'').trim();
  const match=/^Day\s+(\d{1,3})\s*[/:-]/i.exec(value);
  if(!match||!/you can now cache for 12h in the API/i.test(value)||
    !/logged in users across Codex\s*(?:&|&amp;)\s*Work/i.test(value)||
    !/keep cache forever/i.test(value)||
    !/coming back to an old conversation/i.test(value)||
    !/resuming after a few hours/i.test(value)||
    !/guaranteed to hit the cache/i.test(value))return 0;
  const day=Number(match[1]);
  return Number.isSafeInteger(day)&&day>=1&&day<=100?day:0;
}
// A narrow first-party Day ship for texting a Dot. It is not a quota reset.
// Require the authored primary original, not the quoted announcement, to
// describe the message channel and at least one concrete interaction.
export function tiboDayDotMessagingImprovement(text) {
  const value=String(text||'').trim();
  const match=/^Day\s+(\d{1,3})\s*[/:-]\s*Text your dot just like anyone else\b/i.exec(value);
  if(!match||!/\b(?:share\/forward things|leave it voice notes|text .{1,40} to)\b/i.test(value))
    return 0;
  const day=Number(match[1]);
  return Number.isSafeInteger(day)&&day>=1&&day<=100?day:0;
}
// Every numbered first-party Day post deserves source-grounded review, not
// automatic publication. Unknown future product terms should not cause an
// author-owned original to disappear before the evidence reviewer sees it.
// The caller still applies the existing 7-day public-source time boundary.
export function firstPartyTiboDayReviewCandidate(item,account) {
  if(String(account?.username||'').toLowerCase()!=='thsottiaux'
    ||String(item?.extra?.aiSignal?.primarySource||'')!==String(account?.source||'')
    ||String(item?.extra?.socialPost?.sourceAccount||'').toLowerCase()!=='thsottiaux'
    ||item?.extra?.socialPost?.authorRole!==account?.role
    ||item?.extra?.socialPost?.originalState==='absent')return false;
  const primary=String(item?.originalDesc||'').trim();
  if(primary.length<24||primary.length>20000)return false;
  const match=/^Day\s+(\d{1,3})\s*[/:-]\s*\S/iu.exec(primary);
  if(!match)return false;
  const day=Number(match[1]);
  return Number.isSafeInteger(day)&&day>=1&&day<=100;
}
export function implicitAiDayProductCandidate(item,account) {
  return String(account?.username||'').toLowerCase()==='thsottiaux'
    &&String(item?.extra?.socialPost?.sourceAccount||'').toLowerCase()==='thsottiaux'
    &&(tiboDayCapacityImprovement(item?.originalDesc)>0 || tiboDayContextReuseImprovement(item?.originalDesc)>0 || tiboDayDesktopThreadEditImprovement(item?.originalDesc)>0 || tiboDayApiCacheImprovement(item?.originalDesc)>0 || tiboDayDotMessagingImprovement(item?.originalDesc)>0);
}

const RESET_NEGATION_RE =
  /\b(?:not|never|no|won['’]?t|wouldn['’]?t|aren['’]?t|isn['’]?t|didn['’]?t)\s+(?:a\s+|an\s+|going\s+to\s+|currently\s+)?reset(?:ting)?\b/i;

const SCHEDULED_CLOCK_RESET_RE =
  /\b(?:global\s+|quota\s+|usage\s+|weekly\s+|limit\s+)?reset(?:ting)?(?:\s+(?:usage|limits?|quotas?|tokens?))?(?:\s+(?:is\s+)?(?:lands?|landing|hits?|hitting|drops?|dropping|coming|goes?\s+live|rolling\s+out|scheduled))?(?:\s+(today|tomorrow))?\s+(?:by|around|at)\s+(1[0-2]|[1-9])(?::([0-5][0-9]))?\s*(am|pm)\s*(PST|PDT|PT|UTC|GMT)\b/i;

const SCHEDULED_EOD_RESET_RE =
  /\b(?:global\s+|quota\s+|usage\s+)?reset(?:ting)?(?:\s+(?:usage|limits?|quotas?|tokens?))?(?:\s+(?:is\s+)?(?:lands?|landing|hits?|hitting|drops?|dropping|coming|scheduled))?(?:\s+(today|tomorrow))?\s+by\s+(EOD|midnight)(?:\s+(PST|PDT|PT|UTC|GMT)(?:\s+time)?)?\b/i;

const SCHEDULED_SHORT_ETA_RE =
  /\b(?:(?:global\s+|quota\s+)?reset\s+)?landing\s+within\s+the\s+next\s+(\d{1,2})\s+hours?\b/i;

function resolveZoneOffsetHours(zoneRaw, publishedAtMs) {
  const zone = String(zoneRaw || "pst").toLowerCase();
  if (zone === "pst") return 8;
  if (zone === "pdt") return 7;
  if (zone === "utc" || zone === "gmt") return 0;
  if (zone === "pt" && Number.isFinite(publishedAtMs)) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Los_Angeles",
        timeZoneName: "shortOffset",
      }).formatToParts(new Date(publishedAtMs));
      const tzName = parts.find((p) => p.type === "timeZoneName")?.value || "";
      const m = /GMT([+-])(\d{1,2})/i.exec(tzName);
      if (m) return m[1] === "-" ? Number(m[2]) : -Number(m[2]);
    } catch {
      // fall back to PST winter offset
    }
  }
  return 8;
}

/**
 * Pure semantic detector for explicit, time-bound scheduled quota reset previews
 * anywhere inside an official or core-team post.
 */
export function hasScheduledResetPreviewText(text) {
  const primary = String(text || "").trim();
  if (!primary || RESET_NEGATION_RE.test(primary)) return false;
  if (/\?\s*$/.test(primary) && !/!/.test(primary)) return false;
  return (
    SCHEDULED_CLOCK_RESET_RE.test(primary) ||
    SCHEDULED_EOD_RESET_RE.test(primary) ||
    SCHEDULED_SHORT_ETA_RE.test(primary)
  );
}

/**
 * Parse an explicit future reset timestamp from a verified official/team post.
 * Supports mid-post announcements such as "Reset lands by 8pm PST",
 * "Global reset tomorrow around 4pm PST", "Reset landing by EOD PST",
 * and "Landing within the next 2 hours".
 */
export function parseScheduledResetPreview(text, publishedAtMs) {
  const primary = String(text || "").trim();
  if (!primary || !Number.isFinite(publishedAtMs) || RESET_NEGATION_RE.test(primary)) return null;
  if (/\?\s*$/.test(primary) && !/!/.test(primary)) return null;

  const clockMatch = SCHEDULED_CLOCK_RESET_RE.exec(primary);
  if (clockMatch) {
    const [, dayRaw, hourRaw, minRaw, meridiemRaw, zoneRaw] = clockMatch;
    const day = dayRaw ? dayRaw.toLowerCase() : "";
    const meridiem = meridiemRaw.toLowerCase();
    const offset = resolveZoneOffsetHours(zoneRaw, publishedAtMs);
    const localDay = new Date(publishedAtMs - offset * 3600_000);
    const hour24 = (Number(hourRaw) % 12) + (meridiem === "pm" ? 12 : 0);
    const minute = Number(minRaw || 0);
    let targetUtc = Date.UTC(
      localDay.getUTCFullYear(),
      localDay.getUTCMonth(),
      localDay.getUTCDate() + (day === "tomorrow" ? 1 : 0),
      hour24 + offset,
      minute,
      0,
    );
    if (!day && targetUtc <= publishedAtMs && targetUtc + 86_400_000 - publishedAtMs <= 24 * 3600_000) {
      targetUtc += 86_400_000;
    }
    if (targetUtc > publishedAtMs) {
      return {
        expectedResetAt: new Date(targetUtc).toISOString(),
        expectedTimePrecision: "approximate",
      };
    }
    return null;
  }

  const eodMatch = SCHEDULED_EOD_RESET_RE.exec(primary);
  if (eodMatch) {
    const [, dayRaw, , zoneRaw] = eodMatch;
    const day = dayRaw ? dayRaw.toLowerCase() : "";
    const offset = resolveZoneOffsetHours(zoneRaw || "pt", publishedAtMs);
    const localDay = new Date(publishedAtMs - offset * 3600_000);
    const targetUtc = Date.UTC(
      localDay.getUTCFullYear(),
      localDay.getUTCMonth(),
      localDay.getUTCDate() + (day === "tomorrow" ? 1 : 0),
      23 + offset,
      59,
      0,
    );
    if (targetUtc > publishedAtMs) {
      return {
        expectedResetAt: new Date(targetUtc).toISOString(),
        expectedTimePrecision: "eod",
      };
    }
    return null;
  }

  const shortMatch = SCHEDULED_SHORT_ETA_RE.exec(primary);
  if (shortMatch) {
    const hours = Number(shortMatch[1]);
    if (Number.isFinite(hours) && hours >= 1 && hours <= 24) {
      return {
        expectedResetAt: new Date(publishedAtMs + hours * 3600_000).toISOString(),
        expectedTimePrecision: "approximate",
      };
    }
  }

  return null;
}

// Short Tibo Day-series reset notices have source context even without product
// names. Allow analysis only; this does not approve publication or infer scope.
export function implicitAiResetCandidate(item, account) {
  const author = String(account?.username || '').toLowerCase();
  const source = String(item?.extra?.socialPost?.sourceAccount || '').toLowerCase();
  if (author !== 'thsottiaux' || source !== author) return false;
  const primary = String(item?.originalDesc || '').trim();
  const quote = item?.extra?.socialPost?.quoted;
  if(tiboResetCompletionKind(primary,quote)||tiboUsagePlanIntent(primary))return true;
  if(hasScheduledResetPreviewText(primary))return true;
  if (tiboDayResetNumber(primary) || tiboDayColloquialResetMention(primary) ||
      tiboDayRestResetMention(primary) || tiboDayResetPreviewNumber(primary)) return true;
  // A direct, time-bound global reset announcement is substantive even without
  // the word "tokens". Keep this narrow; generic reset jokes are not news.
  if (/\bglobal\s+reset\b/i.test(primary) && /\btokens?\b/i.test(primary)) return true;
  return /\breset\b/i.test(primary)
    && /\b(?:propagat(?:e|ed|ion)|all\s+done|confirmed|landed)\b/i.test(primary)
    && String(quote?.username || '').toLowerCase() === author
    && /\bglobal\s+reset\b/i.test(String(quote?.text || ''));
}
// A same-author confirmation may belong to the quoted announcement's Day series.
// This is event grouping, never evidence that another quota reset occurred.
export function socialSeriesDay(original,quoted,username){
  const primary=Number(String(original).match(/\bDay\s+(\d{1,3})\b/i)?.[1]||0);
  if(primary)return primary;
  if(quoted?.username?.toLowerCase()===String(username).toLowerCase() && /^\s*Confirmed\b.{0,60}\blanded\b/i.test(original))return Number(quoted.text.match(/\bDay\s+(\d{1,3})\b/i)?.[1]||0);
  return 0;
}

// First-party quota reset declarations from Google Antigravity and Anthropic
// Claude accounts. Pure literal pattern matching: no account eligibility
// promises, no third-party quotes, and negations are rejected.
export function sourceVerifiedVendorQuotaReset(text,accountOrSource){
  const source=typeof accountOrSource==='string'?accountOrSource:String(accountOrSource?.source||'');
  const username=typeof accountOrSource==='string'?'':String(accountOrSource?.username||'').toLowerCase();
  const vendor=typeof accountOrSource==='object'&&accountOrSource?.vendor?accountOrSource.vendor
    :(['google-author-mohansolo','antigravity-x'].includes(source)||['_mohansolo','antigravity'].includes(username))?'antigravity'
    :(['anthropic-x','claudeai-x','claude-devs-x','claude-author-bcherny','claude-author-trq212'].includes(source)||['anthropicai','claudeai','claudedevs','bcherny','trq212'].includes(username))?'claude'
    :(['xai-grok-x','xai-grokbot-x','xai-elonmusk-x','xai-spacexsi-x'].includes(source)||['grok','bot','elonmusk','spacexsi'].includes(username))?'grok'
    :'';
  if(!vendor)return null;
  const primary=String(text||'').trim();
  if(!primary||primary.length<10||primary.length>20000)return null;
  if(/\b(?:not|never|no|won't|wouldn't|aren't|isn't)\s+(?:a\s+|an\s+|going\s+to\s+|currently\s+)?reset(?:ting)?\b/i.test(primary))return null;
  if(/\?\s*$/.test(primary)&&!/!/.test(primary))return null;
  const quote=primary.split(/\n+/).map(s=>s.trim()).find(s=>s.length>=6)?.slice(0,500)||'';
  if(!quote)return null;
  const speaker=accountOrSource?.name||(username?username:vendor==='antigravity'?'Antigravity':vendor==='grok'?'Grok':'Claude');
  if(vendor==='antigravity'){
    const resetHit=/\breset(?:ting|s|ed)?\b[\s\S]{0,60}\b(?:gemini\s+)?(?:quota|usage|credits?|limits?)\b|\b(?:gemini|antigravity)\b[\s\S]{0,60}\bquota\b[\s\S]{0,40}\b(?:reset|refresh(?:ed|ing)?|restor(?:ed|ing))\b/i.test(primary);
    if(!resetHit)return null;
    const holiday=/\bthanksgiving\b/i.test(primary)?'（Thanksgiving）':'';
    const allUsers=/\ball\s+antigravity\s+users\b|\ball\s+users\b/i.test(primary);
    const titleZh=`${speaker}：宣布面向${allUsers?'所有 Antigravity 用户':'用户'}重置 Gemini 额度${holiday}`.slice(0,180);
    const summaryZh=`${speaker} 在原帖表示正在面向${allUsers?'所有 Antigravity 用户':'Antigravity 相关用户'}重置 Gemini 额度。原帖属于官方/团队成员公开发声，不单独保证具体个人账户的实时到账或档位上限，仍建议结合客户端实测与社区反馈确认。`;
    const factZh=`${speaker} 原帖宣布正在重置 Gemini / Antigravity 用户额度`.slice(0,500);
    return {vendor,titleZh,summaryZh,factZh,quote,kind:'quota-update',phase:'declared'};
  }
  if(vendor==='grok'){
    const grokHit=/\b(?:reset(?:ting|s|ed)?|free\s+reset)\b[\s\S]{0,60}\b(?:all\s+)?(?:usage\s*limits?|weekly\s*limits?|limits?|quota|tokens?)\b|\b(?:usage\s*limits?|weekly\s*limits?)\b[\s\S]{0,30}\b(?:are\s+)?reset\b|\buse\s+a\s+reset\s+token\b/i.test(primary);
    if(!grokHit)return null;
    const isToken=/\breset\s+token\b/i.test(primary);
    const titleZh=`${speaker}：${isToken?'发放 Grok 重置券（Reset Token）':'Grok / Grok Bot 用量额度迎来重置'}`.slice(0,180);
    const summaryZh=`${speaker} 在原帖确认 Grok 相关使用限制或重置券动态。Grok Chat / Build 与 Grok Bot 额度池相互独立，实际生效范围与到期规则以官方原文和桌面/移动端设置页显示为准。`;
    const factZh=`${speaker} 原帖宣布 Grok 相关用量限额重置或重置券动态`.slice(0,500);
    return {vendor,titleZh,summaryZh,factZh,quote,kind:'quota-update',phase:'declared'};
  }
  const claudeHit=/\b(?:reset(?:ting|s|ed)?|refresh(?:ing|ed)?|restor(?:e[ds]?|ing))\b[\s\S]{0,60}\b(?:quota|usage\s*limits?|rate\s*limits?|weekly\s*limits?|session\s*limits?|5[- ]?hour\s*limits?|models\s+and\s+limits|limits)\b|\b(?:quota|usage\s*limits?|weekly\s*limits?|rate\s*limits?)\b[\s\S]{0,40}\b(?:reset|refreshed|restored)\b|\b(?:one\s+free\s+full\s+reset|free\s+full\s+reset)\b/i.test(primary);
  if(!claudeHit)return null;
  const titleZh=`${speaker}：Claude 额度或使用限制迎来重置/恢复`.slice(0,180);
  const summaryZh=`${speaker} 在原帖提及 Claude 相关使用限制或额度重置/恢复动作。具体适用订阅档位（Pro/Max 等）与到账时点仍以官方公告与个人账户用量页为准。`;
  const factZh=`${speaker} 原帖宣布 Claude 相关使用限额或额度重置/恢复`.slice(0,500);
  return {vendor,titleZh,summaryZh,factZh,quote,kind:'quota-update',phase:'declared'};
}
