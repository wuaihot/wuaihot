import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const DEFAULT_TIMEOUT_MS = 6000;
const OBSERVED_RESET_TTL_MS = 12 * 3600_000;
const EARLY_RESET_MARGIN_MS = 15 * 60_000;
const ACCOUNT_DISCOVERY_TTL_MS = 15 * 60_000;
const MAX_OPENAI_DISCOVERY_PAGES = 20;
const PAID_OPENAI_PLANS = new Set(["plus", "pro", "team", "business", "enterprise"]);
const DEFAULT_PERSIST_PATH = path.join(os.tmpdir(), "wuaihot-sub2api-probe-state-v1.json");

const parseTs = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
};

export function createSub2ApiProbeState() {
  return {
    accounts: new Map(),
    lastObservedResetAt: 0,
    lastObservedResetKind: "",
    lastManualResetConsumedAt: 0,
    discoveredAccounts: [],
    discoveredTotal: 0,
    discoveredAt: 0,
    _hydratedFromDisk: false,
  };
}

const defaultProbeState = createSub2ApiProbeState();
const defaultOpenAiProbeState = createSub2ApiProbeState();

function resolvePersistPath(env, state, explicitPath) {
  if (explicitPath) return String(explicitPath);
  if (state !== defaultProbeState && state !== defaultOpenAiProbeState) return "";
  if (String(env?.DISABLE_SUB2API_PROBE_PERSIST || "").trim() === "true") return "";
  const custom = String(env?.SUB2API_PROBE_STATE_FILE || "").trim();
  return custom || DEFAULT_PERSIST_PATH;
}

function hydrateProbeState(filePath, key, state) {
  if (!filePath || state._hydratedFromDisk) return;
  state._hydratedFromDisk = true;
  try {
    if (!fs.existsSync(filePath)) return;
    const raw = JSON.parse(fs.readFileSync(filePath, "utf8"));
    const saved = raw && typeof raw === "object" ? raw[key] : null;
    if (!saved || typeof saved !== "object") return;
    if (Array.isArray(saved.accounts)) {
      for (const pair of saved.accounts) {
        if (Array.isArray(pair) && pair.length === 2 && pair[1] && typeof pair[1] === "object") {
          state.accounts.set(pair[0], pair[1]);
        }
      }
    }
    if (Number.isFinite(Number(saved.lastObservedResetAt))) {
      state.lastObservedResetAt = Number(saved.lastObservedResetAt);
    }
    if (typeof saved.lastObservedResetKind === "string") {
      state.lastObservedResetKind = saved.lastObservedResetKind;
    }
    if (Number.isFinite(Number(saved.lastManualResetConsumedAt))) {
      state.lastManualResetConsumedAt = Number(saved.lastManualResetConsumedAt);
    }
    if (Array.isArray(saved.discoveredAccounts)) {
      state.discoveredAccounts = saved.discoveredAccounts;
    }
    if (Number.isFinite(Number(saved.discoveredTotal))) {
      state.discoveredTotal = Number(saved.discoveredTotal);
    }
    if (Number.isFinite(Number(saved.discoveredAt))) {
      state.discoveredAt = Number(saved.discoveredAt);
    }
  } catch {
    // Best-effort hydration must never block probing.
  }
}

function persistProbeState(filePath, key, state) {
  if (!filePath) return;
  try {
    let store = {};
    if (fs.existsSync(filePath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
        if (parsed && typeof parsed === "object") store = parsed;
      } catch {
        store = {};
      }
    }
    store[key] = {
      accounts: [...state.accounts.entries()].slice(-100),
      lastObservedResetAt: state.lastObservedResetAt || 0,
      lastObservedResetKind: state.lastObservedResetKind || "",
      lastManualResetConsumedAt: state.lastManualResetConsumedAt || 0,
      discoveredAccounts: Array.isArray(state.discoveredAccounts) ? state.discoveredAccounts.slice(0, 100) : [],
      discoveredTotal: state.discoveredTotal || 0,
      discoveredAt: state.discoveredAt || 0,
      savedAt: Date.now(),
    };
    const tmpPath = `${filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(store), "utf8");
    fs.renameSync(tmpPath, filePath);
  } catch {
    // Read-only / ephemeral filesystems safely ignore persistence errors.
  }
}

function inferBankedCreditGrantTimestamp(expiresAtMs, now) {
  if (!expiresAtMs || expiresAtMs <= now) return 0;
  for (const durationDays of [14, 30]) {
    const candidate = expiresAtMs - durationDays * 86400_000;
    if (candidate > 0 && candidate <= now + 5 * 60_000 && now - candidate <= 24 * 3600_000) {
      return candidate;
    }
  }
  return 0;
}

function normalizeTier(usage) {
  const tier = String(usage?.subscription_tier || "").trim().toUpperCase();
  if (tier === "PRO" || tier === "ULTRA" || tier === "FREE") return tier;
  const raw = String(usage?.subscription_tier_raw || "").trim().toLowerCase();
  if (raw.includes("ultra")) return "ULTRA";
  if (raw.includes("pro")) return "PRO";
  if (raw.includes("free")) return "FREE";
  return tier || "UNKNOWN";
}

function normalizeOpenAiPlan(account) {
  const raw = String(
    account?.extra?.chatgpt_plan_type ||
      account?.extra?.plan ||
      account?.extra?.subscription_tier ||
      account?.credentials?.chatgpt_plan_type ||
      account?.credentials?.plan_type ||
      "",
  )
    .trim()
    .toLowerCase();
  if (!raw) return "FREE";
  if (raw.includes("enterprise")) return "ENTERPRISE";
  if (raw.includes("business")) return "BUSINESS";
  if (raw.includes("team")) return "TEAM";
  if (raw.includes("pro")) return "PRO";
  if (raw.includes("plus")) return "PLUS";
  if (raw.includes("free")) return "FREE";
  return raw.toUpperCase();
}

function getOpenAiSubscriptionExpiresAtMs(account) {
  return (
    parseTs(account?.credentials?.subscription_expires_at) ||
    parseTs(account?.extra?.subscription_expires_at) ||
    parseTs(account?.extra?.subscription_active_until) ||
    parseTs(account?.extra?.chatgpt_subscription_active_until) ||
    parseTs(account?.extra?.plan_expires_at) ||
    0
  );
}

function isOpenAiSubscriptionExpired(account, now) {
  const expMs = Number(account?.subscriptionExpiresAtMs || 0) || getOpenAiSubscriptionExpiresAtMs(account);
  return expMs > 0 && expMs <= now;
}

function summarizeAccountUsage(account, usage, now) {
  const quotaMap = usage?.antigravity_quota && typeof usage.antigravity_quota === "object"
    ? usage.antigravity_quota
    : {};
  const modelQuota = {};
  const utilValues = [];
  for (const [model, entry] of Object.entries(quotaMap)) {
    const val = Number(entry?.utilization);
    if (!Number.isFinite(val) || val < 0) continue;
    utilValues.push(val);
    modelQuota[model] = { u: val, r: parseTs(entry?.reset_time || entry?.resets_at) };
  }
  const maxUtilization = utilValues.length ? Math.max(...utilValues) : 0;
  const effectiveRateLimitResetMs = Math.max(parseTs(account?.rate_limit_reset_at), parseTs(account?.overload_until));
  const rateLimited = effectiveRateLimitResetMs > now;
  const updatedAtMs = parseTs(usage?.updated_at) || now;

  return {
    id: account.id,
    tier: normalizeTier(usage),
    maxUtilization,
    modelQuota,
    rateLimitResetMs: effectiveRateLimitResetMs,
    rateLimited,
    inUse: maxUtilization > 0 || rateLimited,
    updatedAtMs,
  };
}

function extractOpenAiResetCreditState(account, usage) {
  const snapshot =
    (usage?.codex_reset_credit_snapshot && typeof usage.codex_reset_credit_snapshot === "object"
      ? usage.codex_reset_credit_snapshot
      : null) ||
    (account?.extra?.codex_reset_credit_snapshot &&
    typeof account.extra.codex_reset_credit_snapshot === "object"
      ? account.extra.codex_reset_credit_snapshot
      : null);
  if (!snapshot) {
    return { resetCreditKnown: false, resetCreditCount: 0, latestCreditExpiresAtMs: 0 };
  }
  const rawCount = Number(snapshot.available_count);
  const credits = Array.isArray(snapshot.credits) ? snapshot.credits : [];
  const creditsLen = credits.length;
  const resetCreditCount = Number.isFinite(rawCount) && rawCount >= 0 ? rawCount : creditsLen;
  let latestCreditExpiresAtMs = 0;
  for (const c of credits) {
    const expMs = parseTs(c?.expires_at || c?.usable_until || c?.expiresAt);
    if (expMs > latestCreditExpiresAtMs) latestCreditExpiresAtMs = expMs;
  }
  return { resetCreditKnown: true, resetCreditCount, latestCreditExpiresAtMs };
}

function summarizeOpenAiAccountUsage(account, usage, now) {
  const u5h = Number(usage?.five_hour?.utilization);
  const u7d = Number(usage?.seven_day?.utilization);
  const fiveHourUtilization = Number.isFinite(u5h) && u5h >= 0 ? u5h : 0;
  const sevenDayUtilization = Number.isFinite(u7d) && u7d >= 0 ? u7d : 0;
  const resetsAt5hMs = parseTs(usage?.five_hour?.resets_at);
  const resetsAt7dMs = parseTs(usage?.seven_day?.resets_at);
  const windowStart7dMs = resetsAt7dMs > 0 ? resetsAt7dMs - 7 * 86400_000 : 0;
  const rateLimitResetMs = parseTs(account?.rate_limit_reset_at);
  const overloadUntilMs = parseTs(account?.overload_until);
  const rateLimited =
    rateLimitResetMs > now ||
    overloadUntilMs > now ||
    sevenDayUtilization >= 100;
  const updatedAtMs = parseTs(usage?.updated_at) || now;
  const { resetCreditKnown, resetCreditCount, latestCreditExpiresAtMs } =
    extractOpenAiResetCreditState(account, usage);

  return {
    id: account.id,
    tier: account.tier || normalizeOpenAiPlan(account),
    fiveHourUtilization,
    sevenDayUtilization,
    maxUtilization: Math.max(fiveHourUtilization, sevenDayUtilization),
    resetsAt5hMs,
    resetsAt7dMs,
    windowStart7dMs,
    resetCreditKnown,
    resetCreditCount,
    latestCreditExpiresAtMs,
    rateLimited,
    updatedAtMs,
  };
}

async function fetchUsageBatchWithFallback({ baseUrl, headers, accountIds, force, fetchImpl }) {
  const run = (useForce, timeoutMs) =>
    fetchImpl(`${baseUrl}/api/v1/admin/accounts/usage/batch`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        account_ids: accountIds,
        force: Boolean(useForce),
      }),
      signal: AbortSignal.timeout(timeoutMs),
      redirect: "error",
    });

  try {
    return await run(force, force ? 22000 : DEFAULT_TIMEOUT_MS + 2000);
  } catch (batchErr) {
    if (force && batchErr?.name === "TimeoutError") {
      return await run(false, DEFAULT_TIMEOUT_MS);
    }
    throw batchErr;
  }
}

/**
 * Queries Sub2API admin endpoints for active subscribed Antigravity accounts
 * and summarizes quota state without exposing account identifiers or secrets.
 */
export async function probeAntigravityQuotaWithSub2Api({
  env = process.env,
  fetchImpl = fetch,
  force = false,
  now = Date.now(),
  state = defaultProbeState,
  stateFile = "",
} = {}) {
  const baseUrl = String(env?.SUB2API_BASE_URL || "").trim().replace(/\/+$/, "");
  const adminApiKey = String(env?.SUB2API_ADMIN_API_KEY || "").trim();
  if (!baseUrl || !adminApiKey) {
    return null;
  }
  const persistFile = resolvePersistPath(env, state, stateFile);
  hydrateProbeState(persistFile, "antigravity", state);

  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    "x-api-key": adminApiKey,
    "User-Agent": "wuaihot-sub2api-probe/1.0",
  };

  try {
    const listUrl = `${baseUrl}/api/v1/admin/accounts?platform=antigravity&page=1&page_size=100`;
    const listRes = await fetchImpl(listUrl, {
      method: "GET",
      headers,
      signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
      redirect: "error",
    });
    if (!listRes.ok) {
      return {
        configured: true,
        status: "unavailable",
        checkedAt: new Date(now).toISOString(),
        platform: "antigravity",
        error: `http_${listRes.status}`,
        verdict: "unavailable",
      };
    }

    const listJson = await listRes.json().catch(() => null);
    const items = Array.isArray(listJson?.data?.items) ? listJson.data.items : [];
    const activeCandidates = items.filter(
      (acc) =>
        acc &&
        String(acc.platform || "").toLowerCase() === "antigravity" &&
        String(acc.status || "").toLowerCase() === "active" &&
        acc.schedulable !== false &&
        acc.id != null,
    );

    if (activeCandidates.length === 0) {
      return {
        configured: true,
        status: "ok",
        checkedAt: new Date(now).toISOString(),
        platform: "antigravity",
        totalAccounts: items.length,
        activeSubscribedAccounts: 0,
        tiers: {},
        accountsWithUsage: 0,
        accountsRateLimited: 0,
        observedResetTransitions: 0,
        verdict: "no-active-subscription",
      };
    }

    const batchRes = await fetchUsageBatchWithFallback({
      baseUrl,
      headers,
      accountIds: activeCandidates.map((acc) => acc.id),
      force,
      fetchImpl,
    });
    if (!batchRes.ok) {
      return {
        configured: true,
        status: "unavailable",
        checkedAt: new Date(now).toISOString(),
        platform: "antigravity",
        totalAccounts: items.length,
        error: `usage_http_${batchRes.status}`,
        verdict: "unavailable",
      };
    }

    const batchJson = await batchRes.json().catch(() => null);
    const usageMap = batchJson?.data?.usage && typeof batchJson.data.usage === "object"
      ? batchJson.data.usage
      : {};

    const healthy = [];
    for (const acc of activeCandidates) {
      const usage = usageMap[String(acc.id)];
      if (!usage) continue;
      if (usage.is_forbidden || usage.is_banned || usage.needs_verify || usage.error_code) {
        continue;
      }
      healthy.push(summarizeAccountUsage(acc, usage, now));
    }

    const paidAccounts = healthy.filter((acc) => acc.tier === "PRO" || acc.tier === "ULTRA");
    const subscribed = paidAccounts.length > 0
      ? paidAccounts
      : healthy.filter((acc) => acc.tier !== "FREE");

    if (subscribed.length === 0) {
      return {
        configured: true,
        status: "ok",
        checkedAt: new Date(now).toISOString(),
        platform: "antigravity",
        totalAccounts: items.length,
        activeSubscribedAccounts: 0,
        tiers: {},
        accountsWithUsage: 0,
        accountsRateLimited: 0,
        observedResetTransitions: 0,
        verdict: "no-active-subscription",
      };
    }

    const tiers = {};
    let accountsWithUsage = 0;
    let accountsHighUsage = 0;
    let accountsRateLimited = 0;
    let observedResetTransitions = 0;
    let naturalResetTransitions = 0;

    for (const acc of subscribed) {
      tiers[acc.tier] = (tiers[acc.tier] || 0) + 1;
      if (acc.maxUtilization > 0) accountsWithUsage += 1;
      if (acc.maxUtilization >= 20) accountsHighUsage += 1;
      if (acc.rateLimited) accountsRateLimited += 1;

      const prev = state.accounts.get(acc.id);
      if (prev && acc.updatedAtMs > prev.updatedAtMs) {
        const prevModelQuota = prev.modelQuota && typeof prev.modelQuota === "object" ? prev.modelQuota : null;
        let earlyModelReset = false;
        let naturalModelReset = false;

        if (prevModelQuota) {
          for (const [model, prevEntry] of Object.entries(prevModelQuota)) {
            if (!prevEntry || prevEntry.u < 20) continue;
            const curEntry = acc.modelQuota?.[model];
            if (!curEntry || curEntry.u > 5 || prevEntry.u - curEntry.u < 15) continue;
            if (prevEntry.r > 0) {
              if (prevEntry.r > acc.updatedAtMs + EARLY_RESET_MARGIN_MS) {
                earlyModelReset = true;
              } else {
                naturalModelReset = true;
              }
            } else if (acc.maxUtilization === 0 && !acc.rateLimited) {
              earlyModelReset = true;
            }
          }
        } else {
          // Upgrading from legacy persisted state without per-model reset_time:
          // only fall back if current telemetry also has no reset_time schedule.
          const curHasSchedule = Object.values(acc.modelQuota || {}).some((e) => e && e.r > 0);
          if (!curHasSchedule && prev.maxUtilization >= 20 && acc.maxUtilization === 0 && !acc.rateLimited) {
            earlyModelReset = true;
          }
        }

        const prevRateLimitResetMs = Number(prev.rateLimitResetMs || 0);
        const earlyRateLimitReset =
          Boolean(prev.rateLimited) &&
          !acc.rateLimited &&
          (!prevRateLimitResetMs || prevRateLimitResetMs > acc.updatedAtMs + EARLY_RESET_MARGIN_MS);

        if (earlyModelReset || earlyRateLimitReset) {
          observedResetTransitions += 1;
        } else if (naturalModelReset) {
          naturalResetTransitions += 1;
        }
      }
      state.accounts.set(acc.id, {
        maxUtilization: acc.maxUtilization,
        modelQuota: acc.modelQuota,
        rateLimitResetMs: acc.rateLimitResetMs,
        rateLimited: acc.rateLimited,
        updatedAtMs: acc.updatedAtMs,
      });
    }

    const hasContradictingUsage = accountsHighUsage > 0 || accountsRateLimited > 0;
    if (observedResetTransitions > 0 && !hasContradictingUsage) {
      state.lastObservedResetAt = now;
    }

    persistProbeState(persistFile, "antigravity", state);

    const recentObservedReset =
      !hasContradictingUsage &&
      (observedResetTransitions > 0 ||
        (state.lastObservedResetAt > 0 &&
          now - state.lastObservedResetAt <= OBSERVED_RESET_TTL_MS &&
          accountsWithUsage === 0 &&
          accountsRateLimited === 0));

    let verdict = "idle-no-contradiction";
    if (recentObservedReset) {
      verdict = "reset-observed";
    } else if (accountsWithUsage > 0 || accountsRateLimited > 0) {
      verdict = "refuted-in-use";
    }

    return {
      configured: true,
      status: "ok",
      checkedAt: new Date(now).toISOString(),
      platform: "antigravity",
      totalAccounts: items.length,
      activeSubscribedAccounts: subscribed.length,
      tiers,
      accountsWithUsage,
      accountsRateLimited,
      observedResetTransitions,
      naturalResetTransitions,
      ...(state.lastObservedResetAt > 0 ? { lastObservedResetAt: new Date(state.lastObservedResetAt).toISOString() } : {}),
      verdict,
    };
  } catch (err) {
    return {
      configured: true,
      status: "unavailable",
      checkedAt: new Date(now).toISOString(),
      platform: "antigravity",
      error: err?.name === "TimeoutError" ? "timeout" : "fetch_error",
      verdict: "unavailable",
    };
  }
}

/**
 * Queries Sub2API admin endpoints for active paid OpenAI/ChatGPT subscription accounts
 * (Plus / Pro / Team / Business / Enterprise, including non-schedulable personal accounts)
 * and summarizes five-hour/seven-day quota telemetry without exposing account identifiers or secrets.
 */
export async function probeOpenAiQuotaWithSub2Api({
  env = process.env,
  fetchImpl = fetch,
  force = false,
  now = Date.now(),
  state = defaultOpenAiProbeState,
  stateFile = "",
} = {}) {
  const baseUrl = String(env?.SUB2API_BASE_URL || "").trim().replace(/\/+$/, "");
  const adminApiKey = String(env?.SUB2API_ADMIN_API_KEY || "").trim();
  if (!baseUrl || !adminApiKey) {
    return null;
  }

  const persistPath = resolvePersistPath(env, state, stateFile);
  hydrateProbeState(persistPath, "openai", state);

  const headers = {
    Accept: "application/json",
    "Content-Type": "application/json",
    "x-api-key": adminApiKey,
    "User-Agent": "wuaihot-sub2api-probe/1.0",
  };

  try {
    let paidCandidates = Array.isArray(state.discoveredAccounts) ? state.discoveredAccounts : [];
    let totalAccounts = Number(state.discoveredTotal || 0);
    let expiredSubscribedAccounts = 0;
    const discoveryFresh =
      paidCandidates.length > 0 &&
      state.discoveredAt > 0 &&
      now - state.discoveredAt < ACCOUNT_DISCOVERY_TTL_MS;

    if (!discoveryFresh) {
      const discovered = [];
      let total = 0;
      let discoveryIncomplete = false;
      let discoveryError = "";
      for (let page = 1; page <= MAX_OPENAI_DISCOVERY_PAGES; page += 1) {
        const listUrl = `${baseUrl}/api/v1/admin/accounts?platform=openai&page=${page}&page_size=100`;
        let listRes;
        try {
          listRes = await fetchImpl(listUrl, {
            method: "GET",
            headers,
            signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
            redirect: "error",
          });
        } catch (pageErr) {
          discoveryIncomplete = true;
          discoveryError = pageErr?.name === "TimeoutError" ? "timeout" : "fetch_error";
          if (page === 1 && paidCandidates.length === 0) {
            return {
              configured: true,
              status: "unavailable",
              checkedAt: new Date(now).toISOString(),
              platform: "openai",
              error: discoveryError,
              verdict: "unavailable",
            };
          }
          break;
        }
        if (!listRes.ok) {
          discoveryIncomplete = true;
          discoveryError = `http_${listRes.status}`;
          if (page === 1 && paidCandidates.length === 0) {
            return {
              configured: true,
              status: "unavailable",
              checkedAt: new Date(now).toISOString(),
              platform: "openai",
              error: discoveryError,
              verdict: "unavailable",
            };
          }
          break;
        }
        const listJson = await listRes.json().catch(() => null);
        const data = listJson?.data || {};
        if (Number.isFinite(Number(data.total))) total = Number(data.total);
        const items = Array.isArray(data.items) ? data.items : [];
        for (const acc of items) {
          if (
            !acc ||
            String(acc.platform || "").toLowerCase() !== "openai" ||
            String(acc.status || "").toLowerCase() !== "active" ||
            acc.id == null
          ) {
            continue;
          }
          const tier = normalizeOpenAiPlan(acc);
          if (!PAID_OPENAI_PLANS.has(tier.toLowerCase())) continue;
          const subscriptionExpiresAtMs = getOpenAiSubscriptionExpiresAtMs(acc);
          if (subscriptionExpiresAtMs > 0 && subscriptionExpiresAtMs <= now) {
            expiredSubscribedAccounts += 1;
            continue;
          }
          discovered.push({
            id: acc.id,
            tier,
            subscriptionExpiresAtMs,
            rate_limit_reset_at: acc.rate_limit_reset_at || null,
            overload_until: acc.overload_until || null,
            extra: acc.extra
              ? { codex_reset_credit_snapshot: acc.extra.codex_reset_credit_snapshot || null }
              : null,
          });
        }
        if (items.length < 100) break;
        if (page === MAX_OPENAI_DISCOVERY_PAGES && (!total || page * 100 < total)) {
          discoveryIncomplete = true;
          discoveryError = "discovery_page_limit";
        }
      }
      if (discovered.length > 0) {
        paidCandidates = discovered;
        totalAccounts = total || discovered.length;
        state.discoveredAccounts = paidCandidates;
        state.discoveredTotal = totalAccounts;
        state.discoveredAt = discoveryIncomplete ? 0 : now;
      } else if (discoveryIncomplete) {
        if (paidCandidates.length > 0) {
          // Keep previously discovered paid accounts instead of wiping state on transient pagination failures.
          totalAccounts = total || totalAccounts;
          state.discoveredAt = 0;
        } else {
          return {
            configured: true,
            status: "unavailable",
            checkedAt: new Date(now).toISOString(),
            platform: "openai",
            totalAccounts: total || totalAccounts,
            error: discoveryError || "discovery_incomplete",
            verdict: "unavailable",
          };
        }
      } else {
        paidCandidates = [];
        totalAccounts = total;
        state.discoveredAccounts = [];
        state.discoveredTotal = totalAccounts;
        // Never cache empty discovery for 15m so newly added paid accounts are picked up immediately.
        state.discoveredAt = 0;
      }
    }

    const activePaidCandidates = [];
    for (const acc of paidCandidates) {
      if (isOpenAiSubscriptionExpired(acc, now)) {
        expiredSubscribedAccounts += 1;
        continue;
      }
      activePaidCandidates.push(acc);
    }
    paidCandidates = activePaidCandidates;

    if (paidCandidates.length === 0) {
      state.discoveredAccounts = [];
      state.accounts.clear();
      persistProbeState(persistPath, "openai", state);
      return {
        configured: true,
        status: "ok",
        checkedAt: new Date(now).toISOString(),
        platform: "openai",
        totalAccounts,
        activeSubscribedAccounts: 0,
        expiredSubscribedAccounts,
        tiers: {},
        accountsWithUsage: 0,
        accountsRateLimited: 0,
        observedResetTransitions: 0,
        verdict: "no-active-subscription",
      };
    }

    const batchRes = await fetchUsageBatchWithFallback({
      baseUrl,
      headers,
      accountIds: paidCandidates.map((acc) => acc.id),
      force,
      fetchImpl,
    });
    if (!batchRes.ok) {
      return {
        configured: true,
        status: "unavailable",
        checkedAt: new Date(now).toISOString(),
        platform: "openai",
        totalAccounts,
        error: `usage_http_${batchRes.status}`,
        verdict: "unavailable",
      };
    }

    const batchJson = await batchRes.json().catch(() => null);
    const usageMap = batchJson?.data?.usage && typeof batchJson.data.usage === "object"
      ? batchJson.data.usage
      : {};

    // Refresh per-account reset credit snapshots so banked card grants & manual redemptions
    // are observed immediately instead of waiting for the 15-minute discovery cache TTL.
    let freshCandidates = paidCandidates;
    if (discoveryFresh && paidCandidates.length <= 10) {
      freshCandidates = await Promise.all(
        paidCandidates.map(async (acc) => {
          try {
            const detailRes = await fetchImpl(`${baseUrl}/api/v1/admin/accounts/${acc.id}`, {
              method: "GET",
              headers,
              signal: AbortSignal.timeout(DEFAULT_TIMEOUT_MS),
              redirect: "error",
            });
            if (!detailRes.ok) return acc;
            const detailJson = await detailRes.json().catch(() => null);
            const detail = detailJson?.data;
            if (!detail || typeof detail !== "object") return acc;
            const hasExplicitPlan = Boolean(
              detail?.extra?.chatgpt_plan_type ||
                detail?.extra?.plan ||
                detail?.extra?.subscription_tier ||
                detail?.credentials?.chatgpt_plan_type ||
                detail?.credentials?.plan_type,
            );
            const refreshedTier = hasExplicitPlan ? normalizeOpenAiPlan(detail) : acc.tier;
            const refreshedSubExpMs = getOpenAiSubscriptionExpiresAtMs(detail);
            return {
              ...acc,
              tier: refreshedTier || acc.tier,
              subscriptionExpiresAtMs: refreshedSubExpMs || acc.subscriptionExpiresAtMs || 0,
              rate_limit_reset_at: detail.rate_limit_reset_at ?? acc.rate_limit_reset_at,
              overload_until: detail.overload_until ?? acc.overload_until,
              extra: detail.extra
                ? { codex_reset_credit_snapshot: detail.extra.codex_reset_credit_snapshot || null }
                : acc.extra,
            };
          } catch {
            return acc;
          }
        }),
      );
      state.discoveredAccounts = freshCandidates;
    }

    const subscribed = [];
    for (const acc of freshCandidates) {
      if (!PAID_OPENAI_PLANS.has(String(acc.tier || "").toLowerCase())) continue;
      if (isOpenAiSubscriptionExpired(acc, now)) {
        expiredSubscribedAccounts += 1;
        continue;
      }
      const usage = usageMap[String(acc.id)];
      if (!usage) continue;
      if (usage.is_forbidden || usage.is_banned || usage.needs_verify || usage.error_code) {
        continue;
      }
      subscribed.push(summarizeOpenAiAccountUsage(acc, usage, now));
    }

    if (subscribed.length === 0) {
      state.accounts.clear();
      persistProbeState(persistPath, "openai", state);
      return {
        configured: true,
        status: "ok",
        checkedAt: new Date(now).toISOString(),
        platform: "openai",
        totalAccounts,
        activeSubscribedAccounts: 0,
        expiredSubscribedAccounts,
        tiers: {},
        accountsWithUsage: 0,
        accountsRateLimited: 0,
        observedResetTransitions: 0,
        verdict: "no-active-subscription",
      };
    }

    const tiers = {};
    let accountsWithUsage = 0;
    let accountsHighWeeklyUsage = 0;
    let accountsRateLimited = 0;
    let observedResetTransitions = 0;
    let observedResetCreditGrants = 0;
    let observedResetCreditConsumptions = 0;
    let totalResetCredits = 0;
    let latestWindowStart7dMs = 0;
    let latestUsageUpdatedAtMs = 0;
    let minWeeklyUtilization = 100;
    const bankedGrantAnchorCandidates = [];
    const resetTransitionAnchorCandidates = [];

    for (const acc of subscribed) {
      tiers[acc.tier] = (tiers[acc.tier] || 0) + 1;
      if (acc.maxUtilization > 0) accountsWithUsage += 1;
      if (acc.sevenDayUtilization >= 50) accountsHighWeeklyUsage += 1;
      if (acc.rateLimited) accountsRateLimited += 1;
      if (acc.resetCreditKnown) totalResetCredits += acc.resetCreditCount;
      if (acc.windowStart7dMs > latestWindowStart7dMs) {
        latestWindowStart7dMs = acc.windowStart7dMs;
      }
      if (acc.updatedAtMs > latestUsageUpdatedAtMs) {
        latestUsageUpdatedAtMs = acc.updatedAtMs;
      }
      if (acc.sevenDayUtilization < minWeeklyUtilization) {
        minWeeklyUtilization = acc.sevenDayUtilization;
      }

      const prev = state.accounts.get(acc.id);
      if (prev) {
        const creditsComparable = Boolean(prev.resetCreditKnown && acc.resetCreditKnown);
        const resetCreditGranted =
          creditsComparable && acc.resetCreditCount > prev.resetCreditCount;
        const resetCreditConsumed =
          creditsComparable && acc.resetCreditCount < prev.resetCreditCount;

        if (resetCreditGranted) {
          observedResetCreditGrants += 1;
          observedResetTransitions += 1;
          const inferredGrantTs = inferBankedCreditGrantTimestamp(acc.latestCreditExpiresAtMs, now);
          bankedGrantAnchorCandidates.push(inferredGrantTs || now);
        }
        if (resetCreditConsumed) {
          observedResetCreditConsumptions += 1;
          state.lastManualResetConsumedAt = now;
          // If usage/batch dropped slightly before the reset credit snapshot synced,
          // retract the mistaken usage-drop observation.
          if (
            state.lastObservedResetAt > 0 &&
            state.lastObservedResetKind === "full_reset" &&
            now - state.lastObservedResetAt <= 30 * 60_000
          ) {
            state.lastObservedResetAt = 0;
            state.lastObservedResetKind = "";
          }
        }

        const recentlyConsumedManualCard =
          resetCreditConsumed ||
          (state.lastManualResetConsumedAt > 0 &&
            now - state.lastManualResetConsumedAt <= 5 * 60_000);

        if (acc.updatedAtMs > prev.updatedAtMs && !recentlyConsumedManualCard) {
          const clearedBefore7dSchedule =
            !prev.resetsAt7dMs || prev.resetsAt7dMs > acc.updatedAtMs + EARLY_RESET_MARGIN_MS;
          const weeklyDropped =
            clearedBefore7dSchedule &&
            (prev.sevenDayUtilization >= 20 || prev.rateLimited) &&
            acc.sevenDayUtilization <= 15 &&
            prev.sevenDayUtilization - acc.sevenDayUtilization >= 15 &&
            !acc.rateLimited;
          const fiveHourClearedEarly =
            prev.fiveHourUtilization >= 20 &&
            acc.fiveHourUtilization === 0 &&
            prev.resetsAt5hMs > acc.updatedAtMs + EARLY_RESET_MARGIN_MS &&
            !acc.rateLimited;
          if (weeklyDropped || fiveHourClearedEarly) {
            observedResetTransitions += 1;
            const anchorTs =
              acc.windowStart7dMs > 0 &&
              acc.windowStart7dMs <= now + 5 * 60_000 &&
              now - acc.windowStart7dMs <= 24 * 3600_000
                ? acc.windowStart7dMs
                : acc.updatedAtMs > 0 && acc.updatedAtMs <= now
                  ? acc.updatedAtMs
                  : now;
            resetTransitionAnchorCandidates.push(anchorTs);
          }
        }
      }
      state.accounts.set(acc.id, {
        fiveHourUtilization: acc.fiveHourUtilization,
        sevenDayUtilization: acc.sevenDayUtilization,
        resetsAt5hMs: acc.resetsAt5hMs,
        resetsAt7dMs: acc.resetsAt7dMs,
        resetCreditKnown: acc.resetCreditKnown,
        resetCreditCount: acc.resetCreditCount,
        rateLimited: acc.rateLimited,
        updatedAtMs: acc.updatedAtMs,
      });
    }

    if (observedResetCreditGrants > 0) {
      state.lastObservedResetAt =
        bankedGrantAnchorCandidates.length > 0
          ? Math.max(...bankedGrantAnchorCandidates)
          : now;
      state.lastObservedResetKind = "banked_reset";
    } else if (observedResetTransitions > 0) {
      state.lastObservedResetAt =
        resetTransitionAnchorCandidates.length > 0
          ? Math.max(...resetTransitionAnchorCandidates)
          : now;
      state.lastObservedResetKind = "full_reset";
    }

    const isRecentBankedGrant =
      state.lastObservedResetKind === "banked_reset" &&
      state.lastObservedResetAt > 0 &&
      now - state.lastObservedResetAt <= OBSERVED_RESET_TTL_MS;
    const recentObservedReset =
      observedResetTransitions > 0 ||
      isRecentBankedGrant ||
      (state.lastObservedResetAt > 0 &&
        now - state.lastObservedResetAt <= OBSERVED_RESET_TTL_MS &&
        accountsHighWeeklyUsage === 0 &&
        accountsRateLimited === 0);
    const manualResetConsumedRecently = Boolean(
      state.lastManualResetConsumedAt > 0 &&
        now - state.lastManualResetConsumedAt <= OBSERVED_RESET_TTL_MS,
    );

    let verdict = "idle-no-contradiction";
    if (recentObservedReset) {
      verdict = "reset-observed";
    } else if (accountsHighWeeklyUsage > 0 || accountsRateLimited > 0) {
      verdict = "refuted-in-use";
    }

    persistProbeState(persistPath, "openai", state);

    return {
      configured: true,
      status: "ok",
      checkedAt: new Date(now).toISOString(),
      platform: "openai",
      totalAccounts,
      activeSubscribedAccounts: subscribed.length,
      tiers,
      accountsWithUsage,
      accountsRateLimited,
      minWeeklyUtilization,
      totalResetCredits,
      observedResetCreditGrants,
      observedResetCreditConsumptions,
      ...(manualResetConsumedRecently ? { manualResetConsumedRecently: true } : {}),
      ...(latestWindowStart7dMs > 0 ? { latestWindowStart7dAt: new Date(latestWindowStart7dMs).toISOString() } : {}),
      ...(latestUsageUpdatedAtMs > 0 ? { latestUsageUpdatedAt: new Date(latestUsageUpdatedAtMs).toISOString() } : {}),
      observedResetTransitions,
      ...(state.lastObservedResetAt > 0 ? { lastObservedResetAt: new Date(state.lastObservedResetAt).toISOString() } : {}),
      ...(state.lastObservedResetAt > 0 && state.lastObservedResetKind ? { lastObservedResetKind: state.lastObservedResetKind } : {}),
      verdict,
    };
  } catch (err) {
    return {
      configured: true,
      status: "unavailable",
      checkedAt: new Date(now).toISOString(),
      platform: "openai",
      error: err?.name === "TimeoutError" ? "timeout" : "fetch_error",
      verdict: "unavailable",
    };
  }
}
