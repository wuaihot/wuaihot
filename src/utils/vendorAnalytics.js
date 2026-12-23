let initialized = false;
import { CONSENT_CATEGORIES } from "@/utils/analytics";

const ADSENSE_CLIENT_RE = /^ca-pub-\d{8,20}$/;
const ADSENSE_SLOT_RE = /^\d{6,20}$/;

const appendScript = (src, attrs = {}) => {
  if (typeof document === "undefined") return;
  if (document.querySelector(`script[src="${src}"]`)) return;
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  Object.entries(attrs).forEach(([key, value]) => {
    script.setAttribute(key, value);
  });
  document.head.appendChild(script);
};

export const getAdSenseConfig = () => {
  const client = String(import.meta.env.VITE_ADSENSE_CLIENT || "").trim();
  const slotDisplay = String(import.meta.env.VITE_ADSENSE_SLOT_DISPLAY || "").trim();
  const validClient = ADSENSE_CLIENT_RE.test(client) ? client : "";
  const validSlot = ADSENSE_SLOT_RE.test(slotDisplay) ? slotDisplay : "";
  return {
    enabled: Boolean(validClient),
    client: validClient,
    slotDisplay: validClient && validSlot ? validSlot : "",
  };
};

const ensureGtagConsentDefaults = () => {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function gtag() {
      window.dataLayer.push(arguments);
    };
  if (!window.__dailyhotConsentInitialized) {
    window.__dailyhotConsentInitialized = true;
    window.gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
  }
};

const initGA4 = () => {
  const measurementId = import.meta.env.VITE_GA_MEASUREMENT_ID;
  if (!measurementId || typeof window === "undefined") return;
  appendScript(`https://www.googletagmanager.com/gtag/js?id=${measurementId}`);
  ensureGtagConsentDefaults();
  window.gtag("js", new Date());
  window.gtag("config", measurementId, {
    anonymize_ip: true,
    send_page_view: false,
  });
};

const initAdSense = () => {
  const { enabled, client } = getAdSenseConfig();
  if (!enabled || typeof window === "undefined") return;
  ensureGtagConsentDefaults();
  appendScript(
    `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`,
    { crossorigin: "anonymous" },
  );
};

const initClarity = () => {
  const projectId = import.meta.env.VITE_CLARITY_PROJECT_ID;
  if (!projectId || typeof window === "undefined") return;
  window.clarity =
    window.clarity ||
    function clarity() {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
  appendScript(`https://www.clarity.ms/tag/${projectId}`);
};

const initBaiduTongji = () => {
  const siteId = import.meta.env.VITE_BAIDU_TONGJI_ID;
  if (!siteId || typeof window === "undefined") return;
  window._hmt = window._hmt || [];
  appendScript(`https://hm.baidu.com/hm.js?${siteId}`);
};

export const initAnalyticsVendors = () => {
  if (initialized || typeof window === "undefined") return;
  initialized = true;
  initGA4();
  initClarity();
  initBaiduTongji();
  initAdSense();
};

export const grantAnalyticsConsentToVendors = (consent) => {
  if (typeof window === "undefined") return;
  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      analytics_storage: consent?.[CONSENT_CATEGORIES.analytics]
        ? "granted"
        : "denied",
      ad_storage: consent?.[CONSENT_CATEGORIES.adStorage]
        ? "granted"
        : "denied",
      ad_user_data: consent?.[CONSENT_CATEGORIES.adUserData]
        ? "granted"
        : "denied",
      ad_personalization: consent?.[CONSENT_CATEGORIES.adPersonalization]
        ? "granted"
        : "denied",
    });
  }
};

export const trackVendorEvent = (event, payload = {}) => {
  if (typeof window === "undefined") return;
  if (typeof window.gtag === "function") {
    window.gtag("event", event, payload);
  }
  if (typeof window.clarity === "function") {
    window.clarity("event", event);
  }
  if (Array.isArray(window._hmt)) {
    window._hmt.push([
      "_trackEvent",
      payload.category || "dailyhot",
      event,
      payload.source || payload.href || "",
    ]);
  }
};
