import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const BILIBILI_CACHE_TTL_MS = 2 * 60 * 1000;
export const BILIBILI_STALE_TTL_MS = 6 * 60 * 60 * 1000;
export const BILIBILI_CDN_FRESH_SECONDS = 120;
export const BILIBILI_CDN_STALE_SECONDS = 6 * 60 * 60;

const sanitizeCacheType = (type = "") =>
  String(type || "all").replace(/[^a-z0-9_-]/gi, "_");

const diskSnapshotPath = (type) =>
  path.join(os.tmpdir(), `wuaihot-bilibili-${sanitizeCacheType(type)}.json`);

export const readBilibiliDiskEntry = (type) => {
  try {
    const file = diskSnapshotPath(type);
    if (!fs.existsSync(file)) return null;
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    if (!parsed?.value?.data?.length || !Number.isFinite(parsed.cachedAt)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

export const writeBilibiliDiskEntry = (type, entry) => {
  try {
    if (!entry?.value?.data?.length || !Number.isFinite(entry.cachedAt)) return;
    fs.writeFileSync(diskSnapshotPath(type), JSON.stringify(entry), "utf8");
  } catch {
    // Ignore read-only filesystem or tmpdir write failures.
  }
};

export const resolveBilibiliCacheEntry = (
  entry,
  { now = Date.now(), allowStale = false } = {},
) => {
  if (!entry?.value?.data?.length || !Number.isFinite(entry.cachedAt)) return null;
  const age = Math.max(0, now - entry.cachedAt);
  if (age <= BILIBILI_CACHE_TTL_MS) {
    return { value: { ...entry.value, fromCache: true, stale: false }, freshness: "fresh" };
  }
  if (allowStale && age <= BILIBILI_STALE_TTL_MS) {
    return { value: { ...entry.value, fromCache: true, stale: true }, freshness: "stale" };
  }
  return null;
};
