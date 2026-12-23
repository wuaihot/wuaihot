import { mainStore } from "@/store";
import { useSourceMockupPreview } from "@/composables/useSourceMockupPreview";
import {
  buildSourceMockupSession,
  isSourceMockupEligible,
  resolveSourceFallbackItemUrl,
} from "@/utils/weiboMobilePreview.mjs";
import { trackEvent } from "@/utils/track";

export const isMockupViewport = () =>
  typeof window === "undefined" ? true : window.innerWidth > 680;

/**
 * Shared floating-preview modal launcher for rankings, search results, topics, and radars.
 * Falls through cleanly to standard link navigation on narrow phones or modifier clicks.
 */
export const useItemMockupTrigger = () => {
  const store = mainStore();
  const sourceMockupPreview = useSourceMockupPreview();

  const resolveItemUrl = (item, sourceName = "", getFallbackUrl = null, index = 0) => {
    const customUrl =
      typeof getFallbackUrl === "function" ? getFallbackUrl(item, index) : "";
    const candidate =
      customUrl ||
      item?.url ||
      item?.href ||
      resolveSourceFallbackItemUrl(
        item,
        sourceName || item?.sourceName || item?.sourceKey || "",
      );
    return String(candidate || "").trim();
  };

  const openItemMockup = ({
    event = null,
    item = null,
    items = null,
    activeIndex = 0,
    sourceName = "",
    sourceLabel = "",
    getSourceName = null,
    getSourceLabel = null,
    getRank = null,
    getFallbackUrl = null,
    subtype = "",
    category = "",
    eventName = "rank_item_click",
    extraMeta = null,
    onBeforeOpen = null,
    onOpened = null,
  } = {}) => {
    if (!item) return false;

    const itemSource =
      typeof getSourceName === "function"
        ? getSourceName(item, activeIndex)
        : (sourceName || item?.sourceName || item?.sourceKey || "");
    const itemLabel =
      typeof getSourceLabel === "function"
        ? getSourceLabel(item, activeIndex)
        : (sourceLabel || item?.sourceLabel || itemSource || "");
    const fallbackUrl = resolveItemUrl(item, itemSource, getFallbackUrl, activeIndex);
    if (!fallbackUrl) {
      event?.preventDefault?.();
      return false;
    }

    const eligible =
      Boolean(sourceMockupPreview) &&
      isSourceMockupEligible({
        enabled: store.mobileMockupPreview === true,
        sourceName: itemSource,
        desktop: isMockupViewport(),
        event,
        item,
        fallbackUrl,
      });

    if (!eligible) {
      return false;
    }

    const candidateList = Array.isArray(items) && items.length ? items : [item];
    const resolvedIndex =
      activeIndex >= 0 && activeIndex < candidateList.length
        ? activeIndex
        : Math.max(0, candidateList.indexOf(item));

    const session = buildSourceMockupSession({
      items: candidateList,
      activeIndex: resolvedIndex,
      sourceName: itemSource,
      sourceLabel: itemLabel,
      getSourceName:
        typeof getSourceName === "function"
          ? getSourceName
          : (entry) => entry?.sourceName || entry?.sourceKey || itemSource,
      getSourceLabel:
        typeof getSourceLabel === "function"
          ? getSourceLabel
          : (entry) =>
              entry?.sourceLabel ||
              itemLabel ||
              entry?.sourceName ||
              entry?.sourceKey ||
              itemSource,
      getRank:
        typeof getRank === "function"
          ? getRank
          : (entry, idx) =>
              entry?.displayRank ??
              entry?.contextRank ??
              entry?.currentRank ??
              entry?.bestRank ??
              entry?.rank ??
              idx + 1,
      getFallbackUrl:
        typeof getFallbackUrl === "function"
          ? getFallbackUrl
          : (entry, idx) => resolveItemUrl(entry, itemSource, null, idx),
    });

    if (!session.items.length) {
      return false;
    }

    event?.preventDefault?.();
    onBeforeOpen?.();

    const rankValue =
      typeof getRank === "function"
        ? getRank(item, resolvedIndex)
        : (item?.displayRank ??
            item?.contextRank ??
            item?.currentRank ??
            item?.bestRank ??
            item?.rank ??
            resolvedIndex + 1);

    trackEvent({
      event: eventName,
      source: itemSource || undefined,
      subtype: subtype || undefined,
      category: category || store.activeCategory || undefined,
      href: fallbackUrl,
      meta: {
        itemId: item?.id ?? item?.key,
        itemTitle: item?.title,
        rankIndex: rankValue,
        openMode: "mobile-mockup",
        ...(extraMeta && typeof extraMeta === "object" ? extraMeta : {}),
      },
    });

    sourceMockupPreview.open(session, event?.currentTarget || null);
    onOpened?.(session);
    return true;
  };

  return {
    openItemMockup,
  };
};
