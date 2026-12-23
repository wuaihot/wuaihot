// An image error handler may fire again when its fallback resource also fails.
// Never assign the identical fallback URL a second time: that creates an
// unbounded image request loop under offline/blocked-image conditions.
export const setImageFallbackOnce = (event, fallbackUrl) => {
  const image = event?.target;
  if (!image || typeof image.src !== "string" || !fallbackUrl) return false;
  const base = image.ownerDocument?.baseURI || image.baseURI || "https://image-fallback.invalid/";
  const absolute = value => {
    try { return new URL(value, base).href; } catch { return String(value); }
  };
  const fallback = absolute(fallbackUrl);
  const current = absolute(image.getAttribute?.("src") || image.src);
  if (current === fallback || absolute(image.src) === fallback) return false;
  image.src = fallbackUrl;
  return true;
};
