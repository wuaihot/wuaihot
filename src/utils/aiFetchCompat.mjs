// Browser compatibility: AbortSignal.any() only became available on iOS Safari 17.4.
// Do not rely on AbortSignal.timeout() either: older iPads must still fetch and
// abort correctly, without causing every AI supplement/status read to fail before
// issuing a request.
export async function fetchAiSameOrigin(url, {
  fetchImpl = fetch,
  signal,
  timeoutMs = 12000,
} = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  if (signal?.aborted) cancel();
  else signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => {
    if (!controller.signal.aborted) {
      timedOut = true;
      cancel();
    }
  }, timeoutMs);
  try {
    return await fetchImpl(url, {
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controller.signal,
    });
  } catch (error) {
    // Give existing bounded-retry logic a distinguishable network timeout,
    // but never convert explicit caller navigation/refresh cancellation.
    if (timedOut && !signal?.aborted) {
      const timeoutError = new Error('AI read timed out');
      timeoutError.name = 'TimeoutError';
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}
