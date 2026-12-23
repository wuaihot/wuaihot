import { computed, inject, ref, shallowRef } from "vue";
import { openOrUpdateSidePopout } from "../utils/sidePopoutWindow.mjs";

export const SOURCE_MOCKUP_PREVIEW = Symbol("source-mockup-preview");

/**
 * Create a lightweight controller for the on-demand mobile mockup overlay
 * supporting continuous prev/next navigation and optional side popout sync.
 */
export const createSourceMockupPreview = () => {
  const show = ref(false);
  const items = shallowRef([]);
  const activeIndex = ref(0);
  const generation = ref(0);
  const popoutActive = ref(false);
  const popoutSync = ref(true);
  const popoutBlocked = ref(false);
  let trigger = null;
  let popoutWindow = null;
  let lastPopoutUrl = "";

  const payload = computed(() => items.value[activeIndex.value] || null);
  const total = computed(() => items.value.length);
  const hasPrev = computed(() => activeIndex.value > 0);
  const hasNext = computed(
    () => activeIndex.value >= 0 && activeIndex.value < items.value.length - 1,
  );
  const prevItem = computed(() =>
    hasPrev.value ? items.value[activeIndex.value - 1] : null,
  );
  const nextItem = computed(() =>
    hasNext.value ? items.value[activeIndex.value + 1] : null,
  );

  const open = (input, element) => {
    trigger =
      typeof HTMLElement !== "undefined" && element instanceof HTMLElement
        ? element
        : typeof document !== "undefined"
          ? document.activeElement
          : null;
    const sessionItems = Array.isArray(input?.items)
      ? input.items
      : input
        ? [input]
        : [];
    if (!sessionItems.length) return;
    const rawIndex = Number.isFinite(Number(input?.activeIndex))
      ? Math.trunc(Number(input.activeIndex))
      : 0;
    items.value = sessionItems;
    activeIndex.value = Math.max(
      0,
      Math.min(sessionItems.length - 1, rawIndex),
    );
    generation.value += 1;
    show.value = true;
  };

  const goTo = (index) => {
    const nextIdx = Math.trunc(Number(index));
    if (
      !Number.isFinite(nextIdx) ||
      nextIdx < 0 ||
      nextIdx >= items.value.length ||
      nextIdx === activeIndex.value
    ) {
      return false;
    }
    activeIndex.value = nextIdx;
    generation.value += 1;
    return true;
  };

  const step = (delta) => goTo(activeIndex.value + delta);
  const prev = () => step(-1);
  const next = () => step(1);

  const close = () => {
    show.value = false;
  };

  const refreshPopoutState = () => {
    const alive = Boolean(popoutWindow && !popoutWindow.closed);
    popoutActive.value = alive;
    if (!alive) {
      popoutWindow = null;
      lastPopoutUrl = "";
    }
    return alive;
  };

  const openPopout = (targetUrl, options = {}) => {
    const existingWindow =
      popoutWindow && !popoutWindow.closed ? popoutWindow : null;
    const result = openOrUpdateSidePopout({
      url: targetUrl,
      sourceName: options.sourceName,
      viewMode: options.viewMode,
      width: options.width,
      height: options.height,
      focus: options.focus !== false,
      existingWindow,
    });
    if (result.ok && result.windowRef) {
      popoutWindow = result.windowRef;
      lastPopoutUrl = result.url;
      popoutActive.value = true;
      popoutBlocked.value = false;
    } else if (result.blocked) {
      popoutBlocked.value = true;
      popoutActive.value = false;
    }
    return result;
  };

  const syncPopoutIfOpen = (targetUrl, options = {}) => {
    if (!popoutSync.value || !targetUrl) return false;
    if (!refreshPopoutState()) return false;
    if (targetUrl === lastPopoutUrl) return true;
    const result = openPopout(targetUrl, {
      ...options,
      focus: false,
    });
    return Boolean(result?.ok);
  };

  const setPopoutSync = (enabled) => {
    popoutSync.value = Boolean(enabled);
  };

  const finishClose = () => {
    if (show.value) return;
    items.value = [];
    activeIndex.value = 0;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    trigger = null;
  };

  return {
    show,
    items,
    activeIndex,
    payload,
    total,
    hasPrev,
    hasNext,
    prevItem,
    nextItem,
    generation,
    popoutActive,
    popoutSync,
    popoutBlocked,
    refreshPopoutState,
    openPopout,
    syncPopoutIfOpen,
    setPopoutSync,
    open,
    goTo,
    step,
    prev,
    next,
    close,
    finishClose,
  };
};

export const useSourceMockupPreview = () =>
  inject(SOURCE_MOCKUP_PREVIEW, null);
