// P0 homepage island: seven independently verified *legacy* default rankings
// remain usable when the separate Trends read API is down. No runtime Catalog,
// cookies, tokens, speculative variants, or provider cross-source substitution.
const VERIFIED_DEFAULTS = new Map([
  ['douyin', new Set(['', 'hot'])],
  ['baidu', new Set(['', 'realtime'])],
  ['weibo', new Set(['', 'hot'])],
  ['toutiao', new Set(['', 'hot'])],
  ['qq-news', new Set(['', 'hot'])],
  ['kuaishou', new Set(['', 'hot'])],
  ['netease-news', new Set(['', 'hot', '1'])],
]);

const LEGACY_HOSTS = new Set(['hotapi.wuaishare.cn', 'hotapi2.wuaishare.cn']);
const MAX_PER_HOST_MS = 5_500;
// Start at most one spare public read while the first origin is unresponsive.
// Final decisions remain in original candidate order (including 4xx denials).
const LEGACY_HEDGE_DELAY_MS = 1_200;
// Only Douyin has independently reproduced repeated >5.5s tail stalls.
// Do not double normal traffic across the other six verified sources.
const LEGACY_HEDGE_SOURCE = 'douyin';

export const verifiedHomepageLegacyVariant = (source, params = {}) => {
  const variants = VERIFIED_DEFAULTS.get(source);
  if (!variants) return null;
  const raw = String(params?.variant ?? params?.type ?? '').trim();
  return variants.has(raw) ? raw : null;
};

// Runtime Vite settings identify the two existing public legacy transports.
// An env value is not an authorization grant to redirect to any other host.
const safePublicLegacyBase = (candidate) => {
  try {
    if (!candidate) return null;
    const url = new URL(candidate);
    if (url.protocol !== 'https:' || !LEGACY_HOSTS.has(url.hostname) ||
        url.port || url.username || url.password || url.search || url.hash ||
        !['', '/'].includes(url.pathname)) return null;
    return url.origin;
  } catch { return null; }
};

export const verifiedHomepageLegacyCandidates = ({
  source, params = {}, origin, publicBases = [],
} = {}) => {
  const variant = verifiedHomepageLegacyVariant(source, params);
  if (variant === null) return [];
  let sameOrigin;
  try {
    const local = new URL(origin);
    if (!['https:', 'http:'].includes(local.protocol) || local.username ||
        local.password || local.search || local.hash || local.pathname !== '/' ||
        local.hostname !== 'hot.wuaishare.cn' && local.hostname !== '127.0.0.1') {
      return [];
    }
    sameOrigin = local.origin;
  } catch { return []; }

  const allowedBases = [...new Set([
    sameOrigin + '/api',
    ...publicBases.map(safePublicLegacyBase).filter(Boolean),
  ])];
  return allowedBases.map((base) => {
    const url = new URL(base.replace(/\/+$/, '') + '/' + encodeURIComponent(source));
    if (variant) url.searchParams.set('type', variant);
    return url;
  });
};

const recoverableTransportFailure = (error) =>
  error?.name === 'AbortError' || error?.name === 'TypeError' ||
  Number(error?.status) >= 500 && Number(error?.status) <= 599;

export const fetchVerifiedHomepageLegacy = async ({
  source, params = {}, origin, publicBases = [], fetchImpl = fetch,
  isNew = false, forceNoCache = false,
} = {}) => {
  const urls = verifiedHomepageLegacyCandidates({ source, params, origin, publicBases });
  if (!urls.length) throw new Error('homepage_legacy_source_or_variant_unverified');
  let lastTransportError;
  const attempts = [];
  let primarySettled = false;

  const startAttempt = (index) => {
    if (attempts[index]) return attempts[index];
    const candidate = urls[index];
    if (!candidate) throw new Error('homepage_legacy_candidate_missing');
    const url = new URL(candidate);
    url.searchParams.set('cache', isNew || forceNoCache ? 'false' : 'true');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), MAX_PER_HOST_MS);
    // Resolve every attempt into a tagged outcome so speculative requests
    // cannot generate unhandled rejections after an earlier candidate wins.
    const promise = (async () => {
      try {
        const response = await fetchImpl(url, {
          method: 'GET', headers: { Accept: 'application/json' },
          credentials: 'omit', redirect: 'error', signal: controller.signal,
        });
        if (!response.ok) {
          const error = new Error('homepage_legacy_http_' + response.status);
          error.status = response.status;
          throw error;
        }
        if (!String(response.headers.get('content-type') || '').includes('application/json')) {
          throw new Error('homepage_legacy_non_json');
        }
        const result = await response.json();
        if (result?.code !== 200 || result?.name !== source ||
            !Array.isArray(result.data) || result.data.length < 1 ||
            !result.data.some(item => typeof item?.title === 'string' && item.title.trim())) {
          throw new Error('homepage_legacy_invalid_contract');
        }
        return { ok: true, result, transport: candidate.origin };
      } catch (error) {
        return { ok: false, error, recoverable: recoverableTransportFailure(error) };
      } finally {
        clearTimeout(timer);
      }
    })();
    const attempt = { controller, promise, settled: false };
    void promise.then(() => { attempt.settled = true; });
    attempts[index] = attempt;
    return attempt;
  };

  startAttempt(0);
  const hedgeTimer = source === LEGACY_HEDGE_SOURCE
    ? setTimeout(() => {
        if (!primarySettled && urls.length > 1) startAttempt(1);
      }, LEGACY_HEDGE_DELAY_MS)
    : null;
  try {
    for (let index = 0; index < urls.length; index += 1) {
      const outcome = await startAttempt(index).promise;
      if (index === 0) primarySettled = true;
      // A speculative later host cannot override an earlier 401/403/404,
      // 429 or malformed response. Preserve the old sequential precedence.
      if (outcome.ok) return { result: outcome.result, transport: outcome.transport };
      if (!outcome.recoverable) throw outcome.error;
      lastTransportError = outcome.error;
      // The first request has settled. If its slow hedge was already
      // launched, overlap the third (last) origin with that second request.
      // In-flight requests never exceed two, even on triple timeouts.
      if (index === 0 && attempts[1] && !attempts[1].settled && urls.length > 2) {
        startAttempt(2);
      }
    }
    throw lastTransportError || new Error('homepage_legacy_transport_unavailable');
  } finally {
    primarySettled = true;
    clearTimeout(hedgeTimer);
    // The winner must not leave obsolete public reads running in the
    // background. All configured candidates have fixed 5.5s timeouts.
    for (const attempt of attempts) attempt?.controller.abort();
  }
};
