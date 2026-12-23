// Provider-neutral, *read-only* watch-program admission for Event Hub.
// This module cannot discover or guess programme URLs. A separate audited
// provider adapter must supply exact programme IDs, identity and evidence.
const PROVIDERS = Object.freeze({
  cctv: {
    playbackHosts: new Set(['tv.cctv.com', 'sports.cctv.com', 'www.cctv.com', 'video.cctv.com']),
    evidenceHosts: new Set(['api.cntv.cn', 'tv.cctv.com', 'sports.cctv.com', 'www.cctv.com']),
  },
  unext: {
    playbackHosts: new Set(['video.unext.jp']),
    evidenceHosts: new Set(['video.unext.jp', 'www.unext.jp']),
  },
});

const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
const ID = /^[a-zA-Z0-9_.:-]{1,130}$/;
const CODE = /^[A-Z0-9-]{2,24}$/;
const KINDS = new Set(['live', 'catchup', 'full-replay', 'highlights']);
function finiteTime(value) {
  if (typeof value !== 'string') return null;
  const parts = DATE_TIME.exec(value);
  if (!parts) return null;
  const day = new Date(Date.UTC(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3])));
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== value.slice(0, 10)) return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? timestamp : null;
}

function trustedHttpsUrl(value, hosts) {
  if (typeof value !== 'string' || value.length > 1500) return false;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password
      && !u.port && hosts.has(u.hostname) && !u.hash;
  } catch { return false; }
}

function canonicalParticipants(values) {
  if (!Array.isArray(values) || values.length < 2 || values.length > 8) return null;
  const names = values.map(s => typeof s === 'string' ? s.trim().toUpperCase() : '');
  return names.every(x => CODE.test(x)) && new Set(names).size === names.length
    ? names.sort().join('|') : null;
}

// An exact official event unit ID is preferred. Without it, require two-sided
// authoritative participant codes + discipline + broadcaster's time window.
// Programme titles, similarity scoring, and language translation are NEVER evidence.
function sameOfficialFixture(fixture, program) {
  if (fixture.eventId !== program.eventId || fixture.discipline !== program.discipline) return false;
  const start = finiteTime(fixture.startAt);
  const begin = finiteTime(program.startsAt), end = finiteTime(program.endsAt);
  if (start === null || begin === null || end === null || begin > end ||
      start < begin || start > end) return false;
  if (typeof program.officialUnitId === 'string' && program.officialUnitId) {
    return typeof fixture.id === 'string' && fixture.id === program.officialUnitId;
  }
  const first = canonicalParticipants(fixture.participants);
  return first !== null && first === canonicalParticipants(program.participants);
}

function admitProgram(program, now) {
  if (!program || !PROVIDERS[program.provider] || !ID.test(program.programId || '') ||
      !ID.test(program.channelId || '') || !ID.test(program.eventId || '') ||
      !CODE.test(program.discipline || '')) return false;
  const scope = PROVIDERS[program.provider];
  const observed = finiteTime(program.observedAt), expiry = finiteTime(program.freshUntil);
  const begin = finiteTime(program.startsAt), end = finiteTime(program.endsAt);
  if (observed === null || expiry === null || begin === null || end === null ||
      end < begin || observed > now || expiry < now || expiry < observed) return false;
  if (!trustedHttpsUrl(program.evidenceUrl, scope.evidenceHosts)) return false;
  if (!Array.isArray(program.actions) || !program.actions.length) return false;
  return program.actions.every(action => {
    if (!action || !KINDS.has(action.kind) ||
        !trustedHttpsUrl(action.url, scope.playbackHosts)) return false;
    if (action.kind !== 'live') {
      const until = finiteTime(action.availableUntil);
      if (until === null || until < now) return false;
      // A broadcaster may announce a replay link before the replay is playable.
      // Treat its source-backed availability start as a gate, not as an ETA.
      if (action.availableFrom !== undefined) {
        const availableFrom = finiteTime(action.availableFrom);
        if (availableFrom === null || availableFrom > until) return false;
      }
    }
    return true;
  });
}

// Fail closed on competing programme IDs for one provider: no guessed selection.
// Another provider can still supply a separately verified, unique programme.
export function resolveEventWatchIndex(fixture, records = [], {now = new Date().toISOString()} = {}) {
  const instant = finiteTime(now);
  if (instant === null || !fixture || typeof fixture !== 'object' ||
      !ID.test(fixture.eventId || '') || !CODE.test(fixture.discipline || '') ||
      !ID.test(fixture.id || '') || finiteTime(fixture.startAt) === null ||
      !Array.isArray(records)) return {status:'unavailable', links:[], reason:'invalid-input'};
  const matches = records.filter(program =>
    admitProgram(program, instant) && sameOfficialFixture(fixture, program));
  const byProvider = new Map();
  for (const program of matches) {
    const rows = byProvider.get(program.provider) || [];
    rows.push(program);
    byProvider.set(program.provider, rows);
  }
  if ([...byProvider.values()].some(rows =>
    new Set(rows.map(row => row.programId)).size !== 1)) {
    return {status:'unavailable',links:[],reason:'ambiguous-program'};
  }
  const links = [];
  for (const [provider, programs] of byProvider) {
    const entry = programs[0];
    // Same provider/program ID cannot mix contradictory recorded URL evidence.
    if (programs.some(p => JSON.stringify(p.actions) !== JSON.stringify(entry.actions) ||
      p.evidenceUrl !== entry.evidenceUrl)) {
      return {status:'unavailable',links:[],reason:'conflicting-evidence'};
    }
    for (const action of entry.actions) {
      const eventStart = finiteTime(entry.startsAt);
      const eventEnd = finiteTime(entry.endsAt);
      if (action.kind === 'live' && instant > eventEnd) continue;
      if (action.kind !== 'live') {
        const availableFrom = action.availableFrom === undefined ? null : finiteTime(action.availableFrom);
        if (availableFrom !== null && instant < availableFrom) continue;
        // A future programme must not be labelled catch-up, replay or highlights.
        if (instant < eventStart) continue;
        if (action.kind === 'full-replay' && instant < eventEnd) continue;
      }
      links.push({
        provider, programId:entry.programId, channelId:entry.channelId,
        kind:action.kind, url:action.url, evidenceUrl:entry.evidenceUrl,
        observedAt:entry.observedAt, freshUntil:entry.freshUntil,
        ...(action.availableFrom ? {availableFrom:action.availableFrom} : {}),
        ...(action.availableUntil ? {availableUntil:action.availableUntil} : {}),
      });
    }
  }
  return links.length ? {status:'matched',links,reason:null}
    : {status:'unavailable',links:[],reason:'no-verified-program'};
}
