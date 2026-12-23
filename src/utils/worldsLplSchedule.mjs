// Compatibility shim for existing ESM clients and tests. The production
// Vercel Node function imports the canonical .js implementation directly:
// bundling a .mjs import as require() crashes Node 22 (ERR_REQUIRE_ESM).
export {
  LPL_WORLDS_2026_SNAPSHOT_URL,
  LPL_WORLDS_2026_PAGE,
  normalizeLplWorlds2026Snapshot,
  isLplWorlds2026Outdated,
} from './worldsLplSchedule.js';
