// Client-only browser desktop notification & subscription preferences for AI Quota Reset Radar.
// Zero central subscriber state: preferences and last-seen event markers stay in localStorage.
export const AI_QUOTA_NOTIFY_STORAGE = "wuaihot-ai-quota-notify-v1";

export const DEFAULT_AI_QUOTA_NOTIFY_PREFS = Object.freeze({
  enabled: false,
  vendors: {
    openai: true,
    antigravity: true,
    claude: true,
    grok: true,
  },
  includeCommunity: true,
  includeAnomalies: true,
  lastSeenIds: {
    openai: "",
    antigravity: "",
    claude: "",
    grok: "",
  },
});

export function normalizeQuotaNotifyPrefs(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  const vendors = input.vendors && typeof input.vendors === "object" ? input.vendors : {};
  const lastSeenIds = input.lastSeenIds && typeof input.lastSeenIds === "object" ? input.lastSeenIds : {};
  return {
    enabled: Boolean(input.enabled),
    vendors: {
      openai: vendors.openai !== false,
      antigravity: vendors.antigravity !== false,
      claude: vendors.claude !== false,
      grok: vendors.grok !== false,
    },
    includeCommunity: input.includeCommunity !== false,
    includeAnomalies: input.includeAnomalies !== false,
    lastSeenIds: {
      openai: typeof lastSeenIds.openai === "string" ? lastSeenIds.openai : "",
      antigravity: typeof lastSeenIds.antigravity === "string" ? lastSeenIds.antigravity : "",
      claude: typeof lastSeenIds.claude === "string" ? lastSeenIds.claude : "",
      grok: typeof lastSeenIds.grok === "string" ? lastSeenIds.grok : "",
    },
  };
}

export function loadQuotaNotifyPrefs(storage = typeof localStorage !== "undefined" ? localStorage : null) {
  if (!storage) return normalizeQuotaNotifyPrefs(null);
  try {
    const raw = storage.getItem(AI_QUOTA_NOTIFY_STORAGE);
    return normalizeQuotaNotifyPrefs(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizeQuotaNotifyPrefs(null);
  }
}

export function saveQuotaNotifyPrefs(prefs, storage = typeof localStorage !== "undefined" ? localStorage : null) {
  const normalized = normalizeQuotaNotifyPrefs(prefs);
  if (!storage) return normalized;
  try {
    storage.setItem(AI_QUOTA_NOTIFY_STORAGE, JSON.stringify(normalized));
  } catch {
    // Storage quota or private mode failures remain non-fatal.
  }
  return normalized;
}

export function browserNotificationPermission(win = typeof window !== "undefined" ? window : null) {
  const ctor = win?.Notification;
  if (typeof ctor !== "function") return "unsupported";
  return String(ctor.permission || "default");
}

export async function requestBrowserNotificationPermission(win = typeof window !== "undefined" ? window : null) {
  const ctor = win?.Notification;
  if (typeof ctor !== "function") return "unsupported";
  if (ctor.permission === "granted" || ctor.permission === "denied") return ctor.permission;
  const result = await ctor.requestPermission();
  return String(result || ctor.permission || "default");
}

export function detectNewVendorQuotaNotifications(snapshot, prefs) {
  const normalized = normalizeQuotaNotifyPrefs(prefs);
  if (!normalized.enabled) return { notifications: [], nextLastSeenIds: normalized.lastSeenIds };
  const vendors = Array.isArray(snapshot?.vendors) ? snapshot.vendors : [];
  const nextLastSeenIds = { ...normalized.lastSeenIds };
  const notifications = [];

  for (const vendor of vendors) {
    const id = String(vendor?.id || "");
    if (!id || !normalized.vendors[id]) continue;
    const notifyEvent = vendor?.notifyEvent;
    const eventId = String(notifyEvent?.id || "");
    if (!eventId) continue;

    const kind = String(notifyEvent?.kind || "official-reset");
    const allowedKind =
      kind === "official-reset" ||
      (kind === "reset-confirmed" && normalized.includeCommunity) ||
      (kind === "post-reset-anomaly" && normalized.includeAnomalies);
    if (!allowedKind) continue;

    const previousId = String(normalized.lastSeenIds[id] || "");
    if (!previousId) {
      // Seed baseline silently on first observation instead of spamming historical items.
      nextLastSeenIds[id] = eventId;
      continue;
    }
    if (previousId !== eventId) {
      nextLastSeenIds[id] = eventId;
      notifications.push({
        vendor: id,
        vendorName: String(vendor.shortName || vendor.name || id),
        eventId,
        kind,
        title: String(notifyEvent.title || ""),
        url: String(notifyEvent.url || ""),
        publishedAt: String(notifyEvent.publishedAt || ""),
      });
    }
  }

  return { notifications, nextLastSeenIds };
}

export function dispatchBrowserQuotaNotification(item, { NotificationCtor = typeof Notification !== "undefined" ? Notification : null, win = typeof window !== "undefined" ? window : null } = {}) {
  if (typeof NotificationCtor !== "function" || NotificationCtor.permission !== "granted") return null;
  const kindText =
    item.kind === "post-reset-anomaly"
      ? "消耗异常预警"
      : item.kind === "reset-confirmed"
        ? "社区实测重置"
        : "官方额度重置动态";
  const notification = new NotificationCtor(`${item.vendorName} · ${kindText}`, {
    body: item.title,
    tag: `wuaihot-quota-${item.eventId}`,
    icon: "/favicon.ico",
  });
  if (win && item.url && typeof notification === "object") {
    notification.onclick = () => {
      try {
        win.focus?.();
        win.open?.(item.url, "_blank", "noopener,noreferrer");
      } catch {
        // Ignore popup restrictions cleanly.
      }
    };
  }
  return notification;
}
