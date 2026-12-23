// Only suppress the confirmed failed Xiaohongshu card(s).
// Do not remove catalogue metadata, other sources, or data during loading.
export function filterUnavailableXhsCards(items, unavailableSources = [], showForInspection = false) {
  const hide = !showForInspection &&
    Array.isArray(unavailableSources) &&
    unavailableSources.includes("xiaohongshu");
  return hide ? items.filter((item) => item.name !== "xiaohongshu") : items;
}
