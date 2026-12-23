const cliValue = (name) => {
  const prefix = `--${name}=`;
  return process.argv.find((arg) => arg.startsWith(prefix))?.slice(prefix.length) || "";
};

const hasFlag = (name) => process.argv.includes(`--${name}`);
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { xhsVariantsFromCatalog, xhsVariantHealth, xhsVariantCadenceAdvisory } =
  require("./lib/trends-display-freshness.cjs");
const verifyXhsVariants = hasFlag("verify-xhs-variants");
const onlySource = cliValue("only-source");
if (onlySource && !/^[a-z0-9-]{1,60}$/.test(onlySource))
  throw new Error("Invalid --only-source value");

const siteOrigin = String(cliValue("site-origin") || "").replace(/\/$/, "");
const displayBase = String(
  cliValue("display-api") || (siteOrigin ? "" : process.env.TRENDS_DISPLAY_API || ""),
).replace(/\/$/, "");
if (!displayBase && !siteOrigin) {
  throw new Error(
    "TRENDS_DISPLAY_API, --display-api or --site-origin is required for Display health audit",
  );
}
if (siteOrigin) {
  const origin = new URL(siteOrigin);
  if (origin.protocol !== "https:" || origin.origin !== siteOrigin ||
      origin.username || origin.password || origin.search || origin.hash)
    throw new Error("Invalid site-origin: HTTPS origin only");
}

const concurrency = Math.max(
  1,
  Math.min(16, Number(cliValue("concurrency") || 8) || 8),
);
const timeoutMs = Math.max(
  1000,
  Math.min(30000, Number(cliValue("timeout-ms") || 10000) || 10000),
);
const failOnEmpty = hasFlag("fail-on-empty");

const fetchJson = async (url, timeout = timeoutMs) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      redirect: "error",
      headers: {
        Accept: "application/json",
        "Cache-Control": "no-cache",
      },
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => null);
    return { response, payload };
  } finally {
    clearTimeout(timer);
  }
};

const catalogUrl = siteOrigin
  ? `${siteOrigin}/api/trends-catalog?surface=display`
  : `${displayBase}/catalog`;
const { response: catalogResponse, payload: catalog } =
  await fetchJson(catalogUrl, 15000);
if (!catalogResponse.ok) {
  throw new Error(`Display catalog HTTP ${catalogResponse.status}`);
}
if (!Array.isArray(catalog?.sources)) {
  throw new Error("Display catalog must expose sources");
}

const isReadableSource = (source) => {
  if (!source?.key) return false;
  if (source.displayAvailable === false) return false;
  const availability = String(source.runtimeAvailability || "").trim();
  return !availability || availability === "available";
};

const readableSources = catalog.sources.filter(source =>
  isReadableSource(source) && (!onlySource || source.key === onlySource));
if (verifyXhsVariants && !readableSources.some(source => source.key === "xiaohongshu"))
  throw new Error("Xiaohongshu missing from readable Display catalog");
const tasks = readableSources.flatMap(source =>
  verifyXhsVariants && source.key === "xiaohongshu"
    ? xhsVariantsFromCatalog(source).map(variant => ({source,variant,requireFreshness:true}))
    : [{source,variant:String(source.defaultVariant || "").trim(),requireFreshness:false}]);
let cursor = 0;
const results = [];

const auditSource = async ({ source, variant, requireFreshness }) => {
  const sourceName = String(source.key).trim();
  const url = new URL(siteOrigin
    ? `${siteOrigin}/api/trends-ranking/${encodeURIComponent(sourceName)}`
    : `${displayBase}/rankings/${encodeURIComponent(sourceName)}`);
  if (siteOrigin) url.searchParams.set("surface", "display");
  url.searchParams.set("limit", "1");
  if (variant) url.searchParams.set("variant", variant);

  const startedAt = Date.now();
  try {
    const { response, payload } = await fetchJson(url.toString());
    const elapsedMs = Date.now() - startedAt;
    if (!response.ok) {
      return {
        source: sourceName,
        variant,
        status: "http-error",
        httpStatus: response.status,
        elapsedMs,
        errorCode: String(payload?.error?.code || ""),
      };
    }

    if (
      payload?.data?.profile !== "public-display-v1" ||
      payload?.data?.source?.key !== sourceName ||
      !Array.isArray(payload?.data?.items)
    ) {
      return {
        source: sourceName,
        variant,
        status: "schema-error",
        httpStatus: response.status,
        elapsedMs,
      };
    }

    const verified = requireFreshness
      ? xhsVariantHealth(payload.data, variant, Date.now())
      : null;
    const cadenceAdvisory = verified?.status === "healthy"
      ? xhsVariantCadenceAdvisory(source, variant, verified.sourceAgeSeconds)
      : null;
    return {
      source: sourceName,
      variant,
      status: verified?.status || (payload.data.items.length ? "healthy" : "empty"),
      httpStatus: response.status,
      itemCount: payload.data.items.length,
      ...(verified ? {sourceUpdatedAt:payload.data.updatedAt || null,
        sourceAgeSeconds:verified.sourceAgeSeconds} : {}),
      ...(cadenceAdvisory ? {
        cadenceAdvisory:cadenceAdvisory.status,
        recommendedRefreshIntervalSeconds:cadenceAdvisory.recommendedRefreshIntervalSeconds,
        advisoryGraceSeconds:cadenceAdvisory.advisoryGraceSeconds,
      } : {}),
      elapsedMs,
    };
  } catch (error) {
    return {
      source: sourceName,
      variant,
      status: error?.name === "AbortError" ? "timeout" : "request-error",
      httpStatus: 0,
      elapsedMs: Date.now() - startedAt,
      errorCode: String(error?.code || ""),
      message: String(error?.message || error || "").slice(0, 180),
    };
  }
};

const worker = async () => {
  while (cursor < tasks.length) {
    const index = cursor;
    cursor += 1;
    results[index] = await auditSource(tasks[index]);
  }
};

await Promise.all(
  Array.from(
    { length: Math.min(concurrency, Math.max(tasks.length, 1)) },
    () => worker(),
  ),
);

const counts = new Map();
for (const result of results) {
  counts.set(result.status, (counts.get(result.status) || 0) + 1);
}

const hardFailures = results.filter(
  (result) =>
    !["healthy", "empty"].includes(result.status) ||
    ((failOnEmpty || (verifyXhsVariants && result.source === "xiaohongshu")) &&
      result.status === "empty"),
);
const empty = results.filter((result) => result.status === "empty");
const cadenceOverdue = results.filter((result) => result.cadenceAdvisory === "overdue");
const cadenceUnverifiable = results.filter((result) => result.cadenceAdvisory === "unverifiable");

const summary = [
  `sources=${results.length}`,
  `healthy=${counts.get("healthy") || 0}`,
  `empty=${counts.get("empty") || 0}`,
  `http-error=${counts.get("http-error") || 0}`,
  `schema-error=${counts.get("schema-error") || 0}`,
  `timeout=${counts.get("timeout") || 0}`,
  `request-error=${counts.get("request-error") || 0}`,
  `variant-mismatch=${counts.get("variant-mismatch") || 0}`,
  `stale=${counts.get("stale") || 0}`,
  `unknown-time=${counts.get("unknown-time") || 0}`,
  `invalid-time=${counts.get("invalid-time") || 0}`,
  `future-time=${counts.get("future-time") || 0}`,
  `cadence-overdue=${cadenceOverdue.length}`,
  `cadence-unverifiable=${cadenceUnverifiable.length}`,
].join(" ");

console.log(`[trends-display-health] ${summary}`);

// Never silently hide a cached-but-overdue PGY variant behind healthy=13.
const noteworthy = results.filter((result) =>
  result.status !== "healthy" || result.cadenceAdvisory === "overdue");
if (noteworthy.length) {
  console.log(
    JSON.stringify(
      noteworthy.sort((left, right) => left.source.localeCompare(right.source)),
      null,
      2,
    ),
  );
}

if (empty.length && !failOnEmpty && !verifyXhsVariants) {
  console.log(
    `[trends-display-health] ${empty.length} source(s) returned HTTP 200 with zero items; reported for triage but not treated as a hard failure by default`,
  );
}

// Recommendation-based cadence delays remain advisory: unknown provider
// scheduling overrides must not silently become a production release gate.
if (hardFailures.length) {
  process.exitCode = 1;
}
