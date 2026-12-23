import {publicProfilePosts} from './ai-social-profile.mjs';

/**
 * Replay is a one-shot Owner request. Only that explicitly selected account
 * bypasses an old failed-source cooldown. All scheduled 5-minute paths retain
 * the exact prior exponential backoff behavior.
 */
export function failedSourceCooldownPending(previous, now, backoff, isExplicitReplay) {
  return previous?.status === 'failed' &&
    now - Date.parse(previous.lastAttemptAt) < backoff &&
    !isExplicitReplay;
}

/** First run after deploying a different reviewed parser gets one fresh attempt.
 * Existing source history and the normal exponential backoff remain intact.
 */
export function parserVersionTransitionRetry(currentSha,previousSha) {
  if(typeof currentSha!=='string'||!/^[a-f0-9]{64}$/.test(currentSha))
    throw Error('parser-sha-unverified');
  return previousSha !== currentSha;
}

const MAX_REPLAY_POSTS = 8;
const ID = /^[0-9]{15,24}$/;
const USERNAME = /^[A-Za-z0-9_]{1,15}$/;

/** Both conventional CLI spellings are accepted; explicit empty flags fail closed. */
export function replayOriginalsArgument(args) {
  if (!Array.isArray(args)) throw Error('replay_input_invalid');
  const flags = args.filter(value => value === '--replay-originals' ||
    value.startsWith('--replay-originals='));
  if (!flags.length) return '';
  if (flags.length !== 1) throw Error('replay_input_invalid');
  const flag = flags[0];
  const value = flag === '--replay-originals'
    ? args[args.indexOf(flag) + 1]
    : flag.slice('--replay-originals='.length);
  if (typeof value !== 'string' || !value || value.startsWith('--'))
    throw Error('replay_input_invalid');
  return value;
}

/**
 * Strict one-shot Owner input, never an arbitrary URL fetch or persistent
 * default schedule. An entry is an allowlisted account + original post ID.
 */
export function parseVerifiedOriginalReplayIds(input, allowedAccounts) {
  if (input === '') return new Map();
  if (typeof input !== 'string' || input.length > 512)
    throw Error('replay_input_invalid');
  const tokens = input.split(',');
  if (!tokens.length || tokens.length > MAX_REPLAY_POSTS)
    throw Error('replay_limit_exceeded');
  const requests = new Map();
  const seen = new Set();
  for (const token of tokens) {
    const [username, id, extra] = token.split(':');
    if (extra !== undefined || !USERNAME.test(username || '') || !ID.test(id || ''))
      throw Error('replay_input_invalid');
    const account = allowedAccounts.find(item =>
      item.platform !== 'bluesky' &&
      USERNAME.test(item.username) &&
      item.username.toLowerCase() === username.toLowerCase());
    if (!account) throw Error('replay_source_not_allowed');
    const key = account.source + ':' + id;
    if (seen.has(key)) throw Error('replay_duplicate');
    seen.add(key);
    requests.set(account.source, [...(requests.get(account.source) || []), id]);
  }
  return requests;
}

/**
 * Read only public original permalinks on the fixed X host. The established
 * literal-only SSR parser performs author/age/original-ID verification. Fail
 * closed if the original is missing, tombstoned or authored by someone else.
 * No writes, login cookies, REST mutation or manual synthetic content.
 */
export async function collectVerifiedOriginalReplayPosts(account, ids, readPublicPage, now = Date.now()) {
  if (!Array.isArray(ids) || ids.length > MAX_REPLAY_POSTS ||
      typeof readPublicPage !== 'function' || !Number.isFinite(now))
    throw Error('replay_input_invalid');
  // The optional replay flag is absent on normal five-minute runs. In
  // particular, Bluesky accounts must keep their original normal path.
  if (ids.length === 0) return [];
  if (account?.platform === 'bluesky' || !USERNAME.test(account?.username || ''))
    throw Error('replay_source_not_allowed');
  const results = [];
  for (const id of ids) {
    if (!ID.test(id)) throw Error('replay_input_invalid');
    const url = 'https://x.com/' + account.username + '/status/' + id;
    const proof = publicProfilePosts(await readPublicPage(url), account, now, id);
    if (proof?.state !== 'present' || proof.item?.postId !== id ||
        proof.item.url !== url || proof.item.extra?.aiSignal?.primarySource !== account.source)
      throw Error('replay_original_not_verified');
    results.push(proof.item);
  }
  return results;
}
