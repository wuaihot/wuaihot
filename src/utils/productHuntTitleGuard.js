// A Product Hunt product title is an entity name, not a translatable headline.
// Restore only names accompanied by a first-party product URL and originalTitle.
const PRODUCT_HOSTS = new Set(['www.producthunt.com', 'producthunt.com']);

export function isVerifiedProductHuntUrl(value) {
  let parsed;
  try { parsed = new URL(String(value || '')); } catch { return false; }
  return parsed.protocol === 'https:'
    && PRODUCT_HOSTS.has(parsed.hostname)
    && /^\/(?:products|posts)\/[^/]+/.test(parsed.pathname);
}

export function verifiedProductHuntName(item) {
  if (!isVerifiedProductHuntUrl(item?.url)) return '';
  if (typeof item?.originalTitle !== 'string') return '';
  const name = item.originalTitle.trim();
  return name && name.length <= 200 && !/[<>\u0000-\u001f]/.test(name) ? name : '';
}

export function restoreProductHuntTitles(result) {
  if (!Array.isArray(result?.data)) return result;
  let changed = false;
  const data = result.data.map((item) => {
    const name = verifiedProductHuntName(item);
    if (!name || (item.title === name && item.noAutoTranslate === true)) return item;
    changed = true;
    return { ...item, title: name, noAutoTranslate: true };
  });
  return changed ? { ...result, data } : result;
}
