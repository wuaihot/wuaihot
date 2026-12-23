import { getLocaleMeta, normalizeLocale } from "@/utils/locale";
import { protectTranslationTerms } from "@/utils/translationTerms.mjs";
export { protectTranslationTerms } from "@/utils/translationTerms.mjs";

const TRANSLATE_SCRIPT_ID = "dailyhot-translate-js";
const TRANSLATE_REQUEST_TIMEOUT_MS = 8000;
const GOOGLE_TRANSLATE_TIMEOUT_MS = 2500;
const GOOGLE_TRANSLATE_CIRCUIT_BREAKER_MS = 10 * 60 * 1000;
const CLIENT_TRANSLATE_CONCURRENCY = 4;
const GOOGLE_TRANSLATE_LANGUAGE_BY_LOCALE = {
  "zh-CN": "zh-CN",
  en: "en",
  "zh-TW": "zh-TW",
  ja: "ja",
  ko: "ko",
};
const BROWSER_TRANSLATOR_LANGUAGE_BY_LOCALE = {
  "zh-CN": "zh-Hans",
  en: "en",
  "zh-TW": "zh-Hant",
  ja: "ja",
  ko: "ko",
};
let translateLoadPromise = null;
let googleTranslateBlockedUntil = 0;

const getTranslate = () =>
  typeof window !== "undefined" ? window.translate : null;

const configureTranslate = (translate) => {
  translate.service.use("client.edge");
  translate.selectLanguageTag.show = false;
  translate.selectLanguageTag.languages =
    "chinese_simplified,english,chinese_traditional,japanese,korean";
  translate.ignore.class = Array.from(
    new Set([
      ...(translate.ignore.class || []),
      "language-switcher",
      "flag-icon",
      "locale-option",
      "no-auto-translate",
      "notranslate",
      "n-icon",
      "n-avatar",
    ]),
  );
};

const buildFallbackTranslationMap = (texts = []) =>
  new Map(texts.map((text) => [text, text]));

const hasEffectiveTranslations = (mapped) =>
  [...mapped.entries()].some(([original, translated]) => translated && translated !== original);

const parseGoogleTranslateResponse = (payload) => {
  const segments = Array.isArray(payload?.[0]) ? payload[0] : [];
  return segments
    .map((segment) => String(segment?.[0] || ""))
    .join("")
    .trim();
};

const fetchGoogleTranslation = async (text, locale) => {
  if (typeof fetch !== "function" || Date.now() < googleTranslateBlockedUntil) {
    return "";
  }
  const targetLanguage =
    GOOGLE_TRANSLATE_LANGUAGE_BY_LOCALE[normalizeLocale(locale)];
  if (!targetLanguage) return "";
  const { protectedText, restore } = protectTranslationTerms(text);

  const controller =
    typeof AbortController === "undefined" ? null : new AbortController();
  const timeout = controller
    ? window.setTimeout(() => controller.abort(), GOOGLE_TRANSLATE_TIMEOUT_MS)
    : null;
  const url = new URL("https://translate.googleapis.com/translate_a/single");
  url.searchParams.set("client", "gtx");
  url.searchParams.set("sl", "auto");
  url.searchParams.set("tl", targetLanguage);
  url.searchParams.set("dt", "t");
  url.searchParams.set("q", protectedText);

  try {
    const response = await fetch(url.toString(), {
      method: "GET",
      signal: controller?.signal,
    });
    if (!response.ok) return "";
    return restore(parseGoogleTranslateResponse(await response.json()));
  } catch {
    googleTranslateBlockedUntil = Date.now() + GOOGLE_TRANSLATE_CIRCUIT_BREAKER_MS;
    return "";
  } finally {
    if (timeout) window.clearTimeout(timeout);
  }
};

const translatePlainTextsWithGoogle = async (texts = [], locale) => {
  const mapped = buildFallbackTranslationMap(texts);
  if (Date.now() < googleTranslateBlockedUntil || !texts.length) {
    return mapped;
  }
  let cursor = 0;

  const runWorker = async () => {
    while (cursor < texts.length) {
      if (Date.now() < googleTranslateBlockedUntil) return;
      const index = cursor;
      cursor += 1;
      const original = texts[index];
      const translated = await fetchGoogleTranslation(original, locale);
      if (translated && translated !== original) {
        mapped.set(original, translated);
      }
    }
  };

  const workerCount = Math.min(CLIENT_TRANSLATE_CONCURRENCY, texts.length);
  await Promise.all(Array.from({ length: workerCount }, runWorker));
  return mapped;
};

const translatePlainTextsWithEdge = async (uniqueTexts = [], locale) => {
  const targetLanguage = getLocaleMeta(locale)?.translateJs;
  if (!targetLanguage || !uniqueTexts.length) {
    return buildFallbackTranslationMap(uniqueTexts);
  }

  try {
    const translate = await ensureTranslateJs();
    if (!translate?.js?.transObject) {
      return buildFallbackTranslationMap(uniqueTexts);
    }

    configureTranslate(translate);

    const protectedItems = uniqueTexts.map((text) => protectTranslationTerms(text));
    const result = await new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        reject(new Error("translate.js request timed out"));
      }, TRANSLATE_REQUEST_TIMEOUT_MS);
      const finish = (callback) => (value) => {
        window.clearTimeout(timer);
        callback(value);
      };
      translate.js.transObject(
        { items: protectedItems.map((item) => item.protectedText) },
        targetLanguage,
        finish(resolve),
        finish(reject)
      );
    });

    const translatedItems = Array.isArray(result?.items) ? result.items : [];
    const mapped = new Map();
    uniqueTexts.forEach((text, index) => {
      const translated = protectedItems[index]
        .restore(String(translatedItems[index] || protectedItems[index].protectedText))
        .trim();
      mapped.set(text, translated || text);
    });
    return mapped;
  } catch {
    return buildFallbackTranslationMap(uniqueTexts);
  }
};

const translatePlainTextsWithBrowserApi = async (texts = [], locale) => {
  const mapped = buildFallbackTranslationMap(texts);
  if (typeof window === "undefined" || !texts.length) return mapped;
  const TranslatorCtor = window.Translator || globalThis.Translator;
  const targetLanguage =
    BROWSER_TRANSLATOR_LANGUAGE_BY_LOCALE[normalizeLocale(locale)];
  if (typeof TranslatorCtor?.create !== "function" || !targetLanguage) {
    return mapped;
  }

  try {
    const sourceLanguage = targetLanguage.startsWith("zh") ? "en" : "zh-Hans";
    if (typeof TranslatorCtor.availability === "function") {
      const availability = await TranslatorCtor.availability({
        sourceLanguage,
        targetLanguage,
      });
      if (availability === "unavailable") return mapped;
    }
    const translator = await TranslatorCtor.create({
      sourceLanguage,
      targetLanguage,
    });
    if (typeof translator?.translate !== "function") return mapped;
    try {
      for (const original of texts) {
        const { protectedText, restore } = protectTranslationTerms(original);
        const translated = restore(String(await translator.translate(protectedText) || "")).trim();
        if (translated && translated !== original) {
          mapped.set(original, translated);
        }
      }
    } finally {
      translator.destroy?.();
    }
  } catch {
    return mapped;
  }
  return mapped;
};

export const ensureTranslateJs = () => {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (getTranslate()) return Promise.resolve(getTranslate());
  if (translateLoadPromise) return translateLoadPromise;

  translateLoadPromise = new Promise((resolve, reject) => {
    const existing = document.getElementById(TRANSLATE_SCRIPT_ID);
    if (existing) {
      existing.addEventListener("load", () => resolve(getTranslate()), {
        once: true,
      });
      existing.addEventListener("error", reject, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.id = TRANSLATE_SCRIPT_ID;
    script.src = "/vendor/translate.js";
    script.async = true;
    script.onload = () => resolve(getTranslate());
    script.onerror = reject;
    document.body.appendChild(script);
  });

  return translateLoadPromise;
};

export const translatePlainTexts = async (texts = [], locale) => {
  if (typeof window === "undefined") return buildFallbackTranslationMap(texts);
  const uniqueTexts = Array.from(
    new Set(
      texts
        .map((text) => String(text || "").trim())
        .filter(Boolean)
    )
  );
  if (!uniqueTexts.length) {
    return new Map();
  }

  // 1. Primary: Microsoft Edge Translator via translate.js (free, direct in mainland China).
  const mapped = await translatePlainTextsWithEdge(uniqueTexts, locale);
  let unresolved = uniqueTexts.filter((text) => mapped.get(text) === text);
  if (!unresolved.length) {
    return mapped;
  }

  // 2. Secondary: Browser built-in on-device Translator API (Chrome 138+, offline).
  const browserMap = await translatePlainTextsWithBrowserApi(unresolved, locale);
  if (hasEffectiveTranslations(browserMap)) {
    unresolved.forEach((text) => {
      const value = browserMap.get(text);
      if (value && value !== text) mapped.set(text, value);
    });
    unresolved = uniqueTexts.filter((text) => mapped.get(text) === text);
    if (!unresolved.length) return mapped;
  }

  // 3. Final fallback: Google Translate with short timeout + session circuit breaker.
  const googleMap = await translatePlainTextsWithGoogle(unresolved, locale);
  unresolved.forEach((text) => {
    const value = googleMap.get(text);
    if (value && value !== text) mapped.set(text, value);
  });
  return mapped;
};

export const applyDynamicTranslation = async (locale) => {
  if (typeof window === "undefined") return;
  const targetLanguage = getLocaleMeta(locale)?.translateJs || "chinese_simplified";
  const existingTranslate = getTranslate();

  if (targetLanguage === "chinese_simplified") {
    if (!existingTranslate) return;
    configureTranslate(existingTranslate);
    const main = document.querySelector("main");
    if (main) {
      existingTranslate.setDocuments([main]);
    }
    existingTranslate.listener.reset?.();
    existingTranslate.language.setLocal("chinese_simplified");
    existingTranslate.changeLanguage("chinese_simplified");
    return;
  }

  const translate = await ensureTranslateJs();
  if (!translate) return;

  configureTranslate(translate);
  translate.language.setLocal("chinese_simplified");
  const main = document.querySelector("main");
  if (main) {
    translate.setDocuments([main]);
  }
  translate.listener.start();

  if (translate.executeNumber > 0) {
    translate.changeLanguage(targetLanguage);
    return;
  }

  translate.language.setDefaultTo(targetLanguage);
  translate.execute();
};
