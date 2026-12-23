// Built-in Microsoft Edge Translator fallback for /api/readable-translate.
// Uses the token-free Edge browser translation endpoint directly accessible
// from mainland China without API keys or proxy.

const EDGE_TRANSLATE_URL = "https://edge.microsoft.com/translate/translatetext";
const EDGE_TRANSLATE_TIMEOUT_MS = 7000;
const EDGE_MAX_BATCH_ITEMS = 25;
const EDGE_MAX_BATCH_CHARS = 4000;
const EDGE_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0";

export const EDGE_LOCALE_MAP = Object.freeze({
  "zh-CN": "zh-Hans",
  "zh-TW": "zh-Hant",
  en: "en",
  ja: "ja",
  ko: "ko",
});

export function resolveEdgeTargetLocale(locale = "zh-CN") {
  const raw = String(locale || "").trim();
  if (EDGE_LOCALE_MAP[raw]) return EDGE_LOCALE_MAP[raw];
  const lower = raw.toLowerCase();
  if (lower === "zh-tw" || lower === "zh_tw" || lower === "zh-hant") {
    return "zh-Hant";
  }
  if (lower.startsWith("zh")) return "zh-Hans";
  if (lower.startsWith("en")) return "en";
  if (lower.startsWith("ja") || lower.startsWith("jp")) return "ja";
  if (lower.startsWith("ko") || lower.startsWith("kr")) return "ko";
  return "";
}

function chunkTextsForEdge(texts = []) {
  const chunks = [];
  let current = [];
  let currentChars = 0;

  for (let index = 0; index < texts.length; index += 1) {
    const text = String(texts[index] ?? "");
    const nextChars = currentChars + text.length;
    if (
      current.length > 0 &&
      (current.length >= EDGE_MAX_BATCH_ITEMS ||
        nextChars > EDGE_MAX_BATCH_CHARS)
    ) {
      chunks.push(current);
      current = [];
      currentChars = 0;
    }
    current.push({ index, text });
    currentChars += text.length;
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

async function translateEdgeChunk(chunk, targetLang, fetchImpl = fetch) {
  const url = new URL(EDGE_TRANSLATE_URL);
  url.searchParams.set("to", targetLang);
  url.searchParams.set("isEnterpriseClient", "false");

  const runOnce = async () => {
    const response = await fetchImpl(url.toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": EDGE_USER_AGENT,
      },
      body: JSON.stringify(chunk.map((item) => item.text)),
      signal: AbortSignal.timeout(EDGE_TRANSLATE_TIMEOUT_MS),
    });
    if (!response.ok) {
      const error = new Error(`edge_translate_${response.status}`);
      error.retryable = response.status === 429 || response.status >= 500;
      throw error;
    }
    const payload = await response.json();
    if (!Array.isArray(payload) || payload.length !== chunk.length) {
      throw new Error("edge_translate_invalid_payload");
    }
    return payload.map((entry, idx) =>
      String(entry?.translations?.[0]?.text || chunk[idx].text).trim()
    );
  };

  try {
    return await runOnce();
  } catch (error) {
    if (error?.retryable) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      return await runOnce();
    }
    throw error;
  }
}

export async function translateTextsWithEdge(
  texts = [],
  locale = "zh-CN",
  { fetchImpl = fetch } = {}
) {
  const normalizedTexts = Array.isArray(texts)
    ? texts.map((item) => String(item ?? ""))
    : [];
  const targetLang = resolveEdgeTargetLocale(locale);
  if (!normalizedTexts.length || !targetLang) {
    return null;
  }

  const results = new Array(normalizedTexts.length);
  const chunks = chunkTextsForEdge(normalizedTexts);

  for (const chunk of chunks) {
    const translatedChunk = await translateEdgeChunk(
      chunk,
      targetLang,
      fetchImpl
    );
    chunk.forEach((entry, idx) => {
      results[entry.index] = {
        id: entry.index,
        original: entry.text,
        translated: translatedChunk[idx] || entry.text,
      };
    });
  }

  const hasAnyTranslation = results.some(
    (item) => item && item.translated && item.translated !== item.original
  );
  return {
    code: 200,
    success: hasAnyTranslation,
    provider: "edge",
    locale,
    data: results,
  };
}

export async function translateReadableBodyWithEdge(
  rawBody,
  { fetchImpl = fetch } = {}
) {
  if (!rawBody) return null;
  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return null;
  }
  if (!Array.isArray(payload?.texts) || !payload.texts.length) {
    return null;
  }
  const locale = String(payload.locale || "zh-CN");
  return await translateTextsWithEdge(payload.texts, locale, { fetchImpl });
}
