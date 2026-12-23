import assert from "node:assert/strict";
import fs from "node:fs";
import {
  BILIBILI_CACHE_TTL_MS,
  BILIBILI_STALE_TTL_MS,
  BILIBILI_CDN_FRESH_SECONDS,
  BILIBILI_CDN_STALE_SECONDS,
  readBilibiliDiskEntry,
  resolveBilibiliCacheEntry,
  writeBilibiliDiskEntry,
} from "../api/_bilibili-cache.js";

const now = 10_000_000;
const value = { code: 200, data: [{ title: "cached" }], fromCache: false, stale: false };
const fresh = resolveBilibiliCacheEntry({ cachedAt: now - BILIBILI_CACHE_TTL_MS, value }, { now });
assert.equal(fresh?.freshness, "fresh");
assert.equal(fresh?.value.fromCache, true);
assert.equal(fresh?.value.stale, false);

const stale = resolveBilibiliCacheEntry(
  { cachedAt: now - BILIBILI_CACHE_TTL_MS - 1, value },
  { now, allowStale: true },
);
assert.equal(stale?.freshness, "stale");
assert.equal(stale?.value.fromCache, true);
assert.equal(stale?.value.stale, true);
assert.equal(resolveBilibiliCacheEntry({ cachedAt: now - BILIBILI_STALE_TTL_MS - 1, value }, { now, allowStale: true }), null);
assert.equal(resolveBilibiliCacheEntry({ cachedAt: now - BILIBILI_CACHE_TTL_MS - 1, value }, { now }), null);
assert.equal(resolveBilibiliCacheEntry({ cachedAt: now, value: { ...value, data: [] } }, { now }), null);
assert.equal(BILIBILI_CDN_FRESH_SECONDS, 120);
assert.equal(BILIBILI_CDN_STALE_SECONDS, 21600);
console.log("[bilibili-cache] fresh, stale, expiry and CDN policy verified");

const route = fs.readFileSync(new URL("../api/[...path].js", import.meta.url), "utf8");
assert.doesNotMatch(route, /from\s+["\'][^"\']+\.mjs["\']/, "Vercel CommonJS serverless entry must not statically import .mjs helpers");
assert.match(route, /const forceNoCache =[\s\S]*?req\.query\.cache/);
assert.match(route, /if \(!forceNoCache\) \{[\s\S]*?resolveBilibiliCacheEntry\(cached\)/);
assert.match(route, /const fallback = resolveBilibiliCacheEntry\(cached, \{ allowStale: true \}\)/);
assert.match(route, /after forced refresh/);
assert.match(route, /memory-refresh-fallback-\$\{fallback\.freshness\}/);
assert.match(route, /bypass-fresh-fallback/);
assert.match(route, /bypass-stale-fallback/);
assert.match(route, /res\.setHeader\("cache-control", "no-store"\)/);
assert.match(route, /cache\.set\(type, \{ cachedAt: Date\.now\(\), value: response \}\)/);
assert.match(route, /response has no usable items/);
assert.match(route, /__dailyhotBilibiliInFlight/);
assert.match(route, /BILIBILI_DIRECT_FETCH_TIMEOUT_MS/);
assert.match(route, /BILIBILI_STALE_REFRESH_RACE_MS/);
assert.match(route, /fetchBilibiliBackupRanking/);
assert.match(route, /fetchBilibiliInternalProxy/);
assert.match(route, /resolveBilibiliMainlandIps/);
assert.match(route, /fetchJsonWithPinnedIp/);
assert.match(route, /fetchBilibiliRawJson/);
writeBilibiliDiskEntry("audit-tmp", { cachedAt: now, value });
assert.deepEqual(readBilibiliDiskEntry("audit-tmp")?.value?.data, value.data);
const nodeServer = fs.readFileSync(new URL("../server/node-server.mjs", import.meta.url), "utf8");
assert.match(nodeServer, /"\/api\/bilibili\?type=all"/);
console.log("[bilibili-cache] route bypass, stale fallback, single-flight, and prewarm contract verified");
