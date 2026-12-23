// A Display-only source may experience transient browser transport failures
// while its authoritative same-origin API remains healthy. Exactly one bounded
// retry is allowed for transport errors; never retry permission, HTTP or data
// validation failures and never widen the authorized Display surface.
export const isTransientDisplayTransportError = (error) =>
  error?.name === 'TypeError' ||
  error?.name === 'AbortError' ||
  error?.name === 'TimeoutError';

export const withXiaohongshuDisplayTransportRetry = async (
  operation,
  { wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)) } = {},
) => {
  try {
    return await operation();
  } catch (error) {
    if (!isTransientDisplayTransportError(error)) throw error;
  }
  await wait(350);
  // One additional attempt, then preserve the original rejected status.
  return operation();
};
