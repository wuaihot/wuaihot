import { normalizeLocale } from "@/utils/locale";

const VERTICAL_SOURCES = new Set([
  "polymarket",
  "artificialanalysis",
  "llm-stats",
  "modeldial-radar",
  "openrouter-rankings",
  "clawhub-skills",
  "clawhub",
  "skills-rank",
  "epic-free-games",
  "gog-deals",
  "sonkwo-deals",
  "xiaoheihe-deals",
  "steam-deals",
  "china-film-boxoffice",
  "maoyan-movie",
  "lol-ranked",
  "antutu-rankings",
  "qidian-books",
  "nvd-cves",
  "earthquake",
  "usgs-earthquakes",
]);

export const isVerticalCardSource = (name) =>
  VERTICAL_SOURCES.has(String(name || "").trim());

const compactCount = (raw, locale = "zh-CN") => {
  const num = Number(String(raw || "").replace(/,/g, ""));
  if (!Number.isFinite(num) || num <= 0) return "";
  const isZh = normalizeLocale(locale).startsWith("zh");
  if (isZh) {
    if (num >= 1e8) return `${(num / 1e8).toFixed(2).replace(/\.?0+$/, "")}亿`;
    if (num >= 1e4) return `${(num / 1e4).toFixed(1).replace(/\.0$/, "")}万`;
    return String(Math.round(num));
  }
  if (num >= 1e12) return `${(num / 1e12).toFixed(1).replace(/\.0$/, "")}T`;
  if (num >= 1e9) return `${(num / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (num >= 1e6) return `${(num / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  if (num >= 1e3) return `${(num / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.round(num));
};

const compactTokens = (hotVal) => {
  const num = Number(hotVal);
  if (!Number.isFinite(num) || num <= 0) return "";
  if (num >= 1e12) return `${(num / 1e12).toFixed(1).replace(/\.0$/, "")}T`;
  if (num >= 1e9) return `${(num / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
  if (num >= 1e6) return `${(num / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
  return String(Math.round(num));
};

const splitDesc = (desc) =>
  String(desc || "")
    .split(/\s*[·•]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

/**
 * Extract structured secondary metadata and a right-aligned pill badge for
 * specialized non-exchange vertical sources inside HotList cards.
 */
export const getVerticalCardMeta = (item, sourceName, locale = "zh-CN") => {
  const sk = String(sourceName || "").trim();
  if (!VERTICAL_SOURCES.has(sk)) return null;
  const targetLocale = normalizeLocale(locale);
  const isZh = targetLocale.startsWith("zh");
  const title = String(item?.originalTitle || item?.title || "").trim();
  const desc = String(item?.desc || item?.originalDesc || "").trim();
  const hot = item?.hot;
  const author = String(item?.author || "").trim();
  const parts = splitDesc(desc);

  if (sk === "polymarket") {
    const lead = parts[0] || "";
    const mPct = lead.match(/^(.*?)\s+(\d{1,3}(?:\.\d+)?%)$/);
    const vol = parts[1] && /\$[\d.]+[KMB]?/i.test(parts[1]) ? parts[1] : "";
    const sub = [mPct ? mPct[1].trim() : lead.slice(0, 40), vol].filter(Boolean).join(" · ");
    return { secondaryMeta: sub, badgeText: mPct ? mPct[2] : "", badgeTone: "blue" };
  }

  if (sk === "artificialanalysis") {
    const clean = parts
      .filter((p) => !/ModelProviders/i.test(p) && !/^智能指数\s/.test(p) && !/^首包\s*Model/i.test(p))
      .slice(0, 3);
    const mIdx = desc.match(/智能指数\s*([0-9.]+)/);
    const score = mIdx ? mIdx[1] : (Number.isFinite(Number(hot)) && Number(hot) > 0 ? String(Number(hot).toFixed(1)) : "");
    return {
      secondaryMeta: clean.join(" · "),
      badgeText: score ? (isZh ? `指数 ${score}` : `Idx ${score}`) : "",
      badgeTone: "purple",
    };
  }

  if (sk === "llm-stats") {
    const kept = parts
      .filter((p) => !/^(US|CN|EU|GB|FR|DE|proprietary|open)$/i.test(p))
      .slice(0, 3)
      .join(" · ")
      .replace(/输入\s*\$(\d+(?:\.\d+)?)\/1M\s*\/\s*输出\s*\$(\d+(?:\.\d+)?)\/1M/, "$$$1/$$$2");
    const badge = Number.isFinite(Number(hot)) && Number(hot) > 0 ? Number(hot).toFixed(1) : "";
    return { secondaryMeta: kept, badgeText: badge, badgeTone: "purple" };
  }

  if (sk === "modeldial-radar") {
    const kept = parts.filter((p) => !/^综合\s/.test(p)).slice(0, 4).join(" · ").replace(/^思考\s+/, "");
    const ms = desc.match(/综合\s*([0-9.]+)/);
    const badge = ms ? ms[1] : (Number.isFinite(Number(hot)) && Number(hot) > 0 ? Number(hot).toFixed(1) : "");
    return { secondaryMeta: kept, badgeText: badge, badgeTone: "purple" };
  }

  if (sk === "openrouter-rankings") {
    const mDate = desc.match(/(\d{4})-(\d{2}-\d{2})/);
    const mReq = desc.match(/请求\s*(\d+)/);
    const sub = [
      mReq ? `${isZh ? "请求" : "Req"} ${compactCount(mReq[1], targetLocale)}` : "",
      mDate ? mDate[2] : "",
    ]
      .filter(Boolean)
      .join(" · ");
    return { secondaryMeta: sub, badgeText: compactTokens(hot), badgeTone: "blue" };
  }

  if (sk === "clawhub-skills" || sk === "clawhub") {
    const kept = parts
      .filter((p) => !/^安装\s*$/.test(p) && !/^安装\s+/.test(p))
      .map((p) => p.replace(/^Star\s+/i, "★ "))
      .slice(0, 3)
      .join(" · ");
    const mInst = desc.match(/安装\s*([^\s·]+)/);
    const badge = compactCount(hot, targetLocale) || (mInst ? mInst[1] : "");
    return { secondaryMeta: kept, badgeText: badge, badgeTone: "blue" };
  }

  if (sk === "skills-rank") {
    return {
      secondaryMeta: (parts[0] || "").slice(0, 44),
      badgeText: compactCount(hot, targetLocale),
      badgeTone: "blue",
    };
  }

  if (
    sk === "epic-free-games" ||
    sk === "gog-deals" ||
    sk === "sonkwo-deals" ||
    sk === "xiaoheihe-deals" ||
    sk === "steam-deals"
  ) {
    const isFree = /限时免费|免费领取|限免/.test(desc);
    const isLow = /史低|新低/.test(desc);
    let disc = "";
    let price = "";
    let orig = "";
    let deadline = "";
    for (const p of parts) {
      if (!disc && /^-\d{1,3}%$/.test(p)) disc = p;
      else if (!orig && /^原价\s*/.test(p)) orig = p.replace(/^原价\s*/, "");
      else if (!deadline && /^截止\s*/.test(p)) deadline = p.replace(/\s+\d{2}:\d{2}$/, "");
      else if (!price && /^[¥$€£][\d.,]+$/.test(p)) price = p;
    }
    const sub = [isLow ? (isZh ? "史低" : "ATL") : "", price, orig ? `${isZh ? "原" : "was"} ${orig}` : "", deadline]
      .filter(Boolean)
      .join(" · ");
    if (!sub && !disc && !isFree) return null;
    return {
      secondaryMeta: sub,
      badgeText: isFree ? (isZh ? "限免" : "FREE") : disc,
      badgeTone: isFree ? "green" : (isLow ? "red" : "green"),
    };
  }

  if (sk === "china-film-boxoffice") {
    const badge = compactCount(hot, targetLocale);
    if (!desc && !badge) return null;
    return { secondaryMeta: desc, badgeText: badge, badgeTone: "amber" };
  }

  if (sk === "maoyan-movie") {
    const mTotal = desc.match(/总票房[：:]\s*([0-9.]+万)/);
    const mDate = desc.match(/上映[：:]\s*(\d{4}-\d{2}-\d{2})/);
    const totalFmt = mTotal
      ? (() => {
          const w = parseFloat(mTotal[1]);
          return w >= 10000 ? `${(w / 10000).toFixed(2).replace(/\.?0+$/, "")}亿` : mTotal[1];
        })()
      : "";
    const sub = [totalFmt ? `${isZh ? "总票房" : "Total"} ${totalFmt}` : "", mDate ? mDate[1] : ""]
      .filter(Boolean)
      .join(" · ");
    return { secondaryMeta: sub, badgeText: compactCount(hot, targetLocale), badgeTone: "amber" };
  }

  if (sk === "lol-ranked") {
    const mTier = desc.match(/^([^·]+?)\s*[·•]/);
    const mLp = desc.match(/(\d+\s*LP)/i);
    const mWr = desc.match(/(胜率\s*[\d.]+%)/);
    return {
      secondaryMeta: [mTier ? mTier[1].trim() : "", mWr ? mWr[1] : ""].filter(Boolean).join(" · "),
      badgeText: mLp ? mLp[1] : "",
      badgeTone: "amber",
    };
  }

  if (sk === "antutu-rankings") {
    return {
      secondaryMeta: desc,
      badgeText: compactCount(hot, targetLocale),
      badgeTone: "amber",
    };
  }

  if (sk === "qidian-books") {
    const sub = [author, ...parts.slice(-2)].filter(Boolean).join(" · ");
    const cnt = compactCount(hot, targetLocale);
    return {
      secondaryMeta: sub,
      badgeText: cnt ? `${cnt}${isZh ? "月票" : ""}` : "",
      badgeTone: "amber",
    };
  }

  if (sk === "nvd-cves") {
    const m = title.match(/(CVE-\d{4}-\d+)\s*[·•]\s*([\d.]+)\s+([A-Z]+)/i);
    if (!m) return null;
    const sev = m[3].toUpperCase();
    const tone = sev === "CRITICAL" ? "red" : sev === "HIGH" ? "amber" : sev === "MEDIUM" ? "blue" : "neutral";
    const mPub = desc.match(/Published:\s*(\d{4}-\d{2}-\d{2})/);
    const mCwe = desc.match(/CWE-\d+/);
    return {
      displayTitleOverride: m[1],
      secondaryMeta: [mCwe ? mCwe[0] : "", mPub ? mPub[1] : ""].filter(Boolean).join(" · "),
      badgeText: `${m[2]} ${sev === "CRITICAL" ? "CRIT" : sev === "MEDIUM" ? "MED" : sev}`,
      badgeTone: tone,
    };
  }

  if (sk === "earthquake") {
    const mMag = title.match(/(\d+(?:\.\d+)?)级/);
    const mDep = desc.match(/深度\(千米\)[：:]\s*([\d.]+)/);
    const mTime = desc.match(/\d{4}-(\d{2}-\d{2}\s+\d{2}:\d{2})/);
    const mag = mMag ? Number(mMag[1]) : 0;
    const tone = mag >= 6 ? "red" : mag >= 5 ? "amber" : "blue";
    return {
      secondaryMeta: [mDep ? `${isZh ? "深度" : "Depth"} ${mDep[1]}km` : "", mTime ? mTime[1] : ""]
        .filter(Boolean)
        .join(" · "),
      badgeText: mMag ? `M${mMag[1]}` : "",
      badgeTone: tone,
    };
  }

  if (sk === "usgs-earthquakes") {
    const mu = title.match(/^M([\d.]+)\s*[·•]\s*(.+)$/);
    const mDep = desc.match(/Depth:\s*([\d.]+\s*km)/i);
    const mag = mu ? Number(mu[1]) : 0;
    return {
      displayTitleOverride: mu ? mu[2].trim() : "",
      secondaryMeta: mDep ? `${isZh ? "深度" : "Depth"} ${mDep[1]}` : "",
      badgeText: mu ? `M${mu[1]}` : "",
      badgeTone: mag >= 6 ? "red" : mag >= 4.5 ? "amber" : "blue",
    };
  }

  return null;
};
