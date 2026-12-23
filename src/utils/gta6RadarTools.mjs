import { normalizeGta6Locale } from "../config/gta6-radar-i18n.mjs";

const PC_SPEC_MATRIX = {
  "1080p-30": {
    cpu: "Ryzen 5 5600X / Core i5-12400F",
    gpu: "RTX 3060 / RX 6700 XT",
    vram: "8–12 GB",
    note: {
      "zh-CN": "匹配基础主机原生 30fps 基线；高密集城市模拟仍优先看单核与多核吞吐。",
      "zh-TW": "匹配基礎主機原生 30fps 基線；高密集城市模擬仍優先看處理器效能。",
      en: "Roughly aligns with base console 30 FPS workload; city AI simulation stays CPU-sensitive.",
      ja: "家庭用機30fps基準相当。都市AI負荷のためCPU性能も重要です。",
      ko: "기본 콘솔 30fps 기준에 해당하며 도심 시뮬레이션상 CPU 성능이 중요합니다.",
    },
  },
  "1080p-60": {
    cpu: "Ryzen 7 7700X / Core i5-14600K",
    gpu: "RTX 4070 / RX 7800 XT",
    vram: "12 GB+",
    note: {
      "zh-CN": "从 30fps 跨入稳态 60fps 的真正门槛在于双倍 CPU 物理与行人调度算力。",
      "zh-TW": "從 30fps 跨入穩態 60fps 的關鍵門檻在於處理器物理與行人調度算力。",
      en: "Doubling 30 -> 60 FPS shifts heavy pressure onto CPU simulation threads and memory bandwidth.",
      ja: "60fps安定にはCPU側の物理・NPC演算能力が大幅に求められます。",
      ko: "30에서 60fps로 올릴 때 CPU 시뮬레이션·메모리 대역폭 요구량이 급증합니다.",
    },
  },
  "1440p-30": {
    cpu: "Ryzen 5 5600X / Core i5-13400F",
    gpu: "RTX 4060 Ti / RX 7700 XT",
    vram: "12 GB",
    note: {
      "zh-CN": "贴合 PS5 Pro / XSX 在 30fps 基线下的实际画质定位，中端 CPU 即可稳住。",
      "zh-TW": "貼合 PS5 Pro / XSX 在 30fps 基線下的實際畫質定位，中端 CPU 即可穩住。",
      en: "Comparable to PS5 Pro / XSX 30 FPS visual target without doubling CPU frame-pacing pressure.",
      ja: "PS5 Pro / XSX の 30fps 画質水準に相当し、ミドルレンジCPUでも安定圏です。",
      ko: "PS5 Pro / XSX 30fps 화질 기준에 준하며 중급형 CPU로도 무난합니다.",
    },
  },
  "1440p-60": {
    cpu: "Ryzen 7 7800X3D / Core Ultra 7 265K",
    gpu: "RTX 5070 / RTX 4070 Ti Super / RX 9070 XT",
    vram: "12–16 GB",
    note: {
      "zh-CN": "贴合硬件评测界对 2K 稳跑 60fps 门槛的主流估算：大三级缓存 X3D 与 RTX 5070 级显卡。",
      "zh-TW": "貼合評測界對 2K 穩跑 60fps 門檻的主流估算：大快取 X3D 與 RTX 5070 級顯卡。",
      en: "Matches hardware analyst consensus for stable 1440p/60: high-cache CPU + RTX 5070-class GPU (with DLSS/FSR).",
      ja: "2K/60fps安定ラインの現実的目安。X3D系CPU＋RTX 5070相当GPU（アップスケーリング併用）。",
      ko: "QHD 60fps 안정권 추정치: X3D급 CPU와 RTX 5070급 GPU 조합.",
    },
  },
  "4k-30": {
    cpu: "Ryzen 7 7700X / Core i5-14600K",
    gpu: "RTX 4070 Ti / RTX 5070",
    vram: "12–16 GB",
    note: {
      "zh-CN": "高分辨率配合 DLSS / FSR 质量档稳 30fps 压力主要在显存，CPU 门槛与 1080p/60 接近。",
      "zh-TW": "高解析度配合 DLSS / FSR 品質檔穩 30fps 壓力主要在顯存。",
      en: "4K/30 with DLSS/FSR Quality pushes VRAM capacity harder while keeping CPU simulation modest.",
      ja: "4K/30fpsはVRAM容量が重要で、CPU負荷は60fps狙いより抑えられます。",
      ko: "4K 30fps는 VRAM 비중이 높고 60fps 목표 대비 CPU 부담은 덜합니다.",
    },
  },
  "4k-60": {
    cpu: "Ryzen 7 9800X3D / Core Ultra 9 285K",
    gpu: "RTX 5080 / RTX 5090",
    vram: "16 GB+",
    note: {
      "zh-CN": "高光追 + 4K 输出预计重度依赖 DLSS 4 / 帧生成与 16GB 以上显存容量。",
      "zh-TW": "高光追 + 4K 輸出預計高度依賴 DLSS 4 / 幀生成與 16GB 以上顯存。",
      en: "High ray-tracing preset at 4K/60 expects flagship GPU, DLSS/frame-gen and 16 GB+ VRAM.",
      ja: "4K高レイトレ+60fpsはフラッグシップGPUと大容量VRAM・DLSS補間が前提になります。",
      ko: "4K 고옵션 레이트레이싱 60fps는 플래그십 GPU와 DLSS 프레임 생성이 필수적입니다.",
    },
  },
};

export function evaluateScamRisk(selectedIds = [], signals = []) {
  const checked = new Set(Array.isArray(selectedIds) ? selectedIds.map(String) : []);
  const matched = signals.filter((signal) => checked.has(signal.id));
  const score = Math.min(100, matched.reduce((sum, item) => sum + Number(item.weight || 0), 0));
  const level = score >= 45 ? "critical" : score > 0 ? "watch" : "safe";
  return { score, level, matchedCount: matched.length };
}

export function recommendPcTarget({ resolution = "1440p", targetFps = 60 } = {}, locale = "zh-CN") {
  const loc = normalizeGta6Locale(locale);
  const fps = Number(targetFps) === 30 ? 30 : 60;
  const res = ["1080p", "1440p", "4k"].includes(resolution) ? resolution : "1440p";
  const key = `${res}-${fps}`;
  const spec = PC_SPEC_MATRIX[key] || PC_SPEC_MATRIX["1440p-60"];
  return {
    key,
    cpu: spec.cpu,
    gpu: spec.gpu,
    vram: spec.vram,
    note: spec.note[loc] || spec.note["zh-CN"],
  };
}

export function summarizeChecklistProgress(checkedIds = [], checklist = []) {
  const checked = new Set(Array.isArray(checkedIds) ? checkedIds.map(String) : []);
  const total = checklist.length;
  const completed = checklist.filter((item) => checked.has(item.id)).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percent };
}

export function filterGta6Feed(
  items = [],
  { tag = "all", source = "all", group = "all", query = "", sort = "hot" } = {},
) {
  const cleanQuery = String(query || "").trim().toLowerCase();
  const list = (Array.isArray(items) ? items : []).filter((item) => {
    if (tag && tag !== "all" && item.tag !== tag) return false;
    if (group && group !== "all" && item.sourceGroup !== group) return false;
    if (source && source !== "all" && item.source !== source) return false;
    if (!cleanQuery) return true;
    const hay = `${item.title || ""} ${item.desc || ""} ${item.sourceLabel || ""}`.toLowerCase();
    return cleanQuery.split(/\s+/).every((token) => hay.includes(token));
  });
  return list.slice().sort((a, b) => {
    if (sort === "newest") {
      return Number(b.publishedAtMs || 0) - Number(a.publishedAtMs || 0);
    }
    return Number(b.hotScore || 0) - Number(a.hotScore || 0) || Number(b.publishedAtMs || 0) - Number(a.publishedAtMs || 0);
  });
}

export function filterPcEcosystem(items = [], { category = "all", query = "" } = {}) {
  const cleanQuery = String(query || "").trim().toLowerCase();
  return (Array.isArray(items) ? items : []).filter((item) => {
    if (category && category !== "all" && item.category !== category) return false;
    if (!cleanQuery) return true;
    const hay = `${item.name || ""} ${item.role || ""} ${item.buildTag || ""} ${item.summary || ""} ${item.hardwareNote || ""}`.toLowerCase();
    return cleanQuery.split(/\s+/).every((token) => hay.includes(token));
  });
}

export function filterDirectoryGroups(groups = [], query = "") {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return groups;
  return groups
    .map((group) => ({
      ...group,
      links: (group.links || []).filter((link) =>
        `${link.name} ${link.desc} ${link.tag}`.toLowerCase().includes(q),
      ),
    }))
    .filter((group) => group.links.length > 0);
}

const GITHUB_SLUG_RE = /^[A-Za-z0-9_.-]{1,64}\/[A-Za-z0-9_.-]{1,100}$/;

export function normalizeGithubRepoSlug(raw = "") {
  const text = String(raw || "").trim();
  if (!text || text.includes("..")) return "";
  const isGithubUrl = /^(?:https?:\/\/)?(?:www\.)?github\.com\//i.test(text);
  let candidate = text.replace(/^https?:\/\/(?:www\.)?github\.com\//i, "");
  candidate = candidate.replace(/^github\.com\//i, "");
  candidate = candidate.split(/[?#]/)[0].replace(/\/+$/, "");
  const parts = candidate.split("/").filter(Boolean);
  if (isGithubUrl ? parts.length < 2 : parts.length !== 2) return "";
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, "");
  const slug = `${owner}/${repo}`;
  if (!GITHUB_SLUG_RE.test(slug) || owner.startsWith(".") || repo.startsWith(".")) {
    return "";
  }
  return slug;
}

export function filterAndSortPortProjects(
  projects = [],
  { family = "all", sort = "stage", query = "", watchlist = [] } = {},
) {
  const watchSet = new Set(
    (Array.isArray(watchlist) ? watchlist : []).map((s) => normalizeGithubRepoSlug(s).toLowerCase()).filter(Boolean),
  );
  const cleanQuery = String(query || "").trim().toLowerCase();

  const filtered = (Array.isArray(projects) ? projects : []).filter((item) => {
    const repoKey = String(item?.repo || "").toLowerCase();
    if (family === "watchlist") {
      if (!repoKey || !watchSet.has(repoKey)) return false;
    } else if (family && family !== "all" && item.family !== family) {
      return false;
    }
    if (!cleanQuery) return true;
    const hay = `${item.name || ""} ${item.repo || ""} ${item.fps || ""} ${item.hw || ""} ${item.approach || ""} ${item.note || ""}`.toLowerCase();
    return cleanQuery.split(/\s+/).every((token) => hay.includes(token));
  });

  return filtered.slice().sort((a, b) => {
    const aRemoved = a?.removed ? 1 : 0;
    const bRemoved = b?.removed ? 1 : 0;
    const aStars = Number(a?.stars ?? a?.snapStars ?? 0);
    const bStars = Number(b?.stars ?? b?.snapStars ?? 0);
    const aTime = a?.pushedAt ? Date.parse(a.pushedAt) || 0 : 0;
    const bTime = b?.pushedAt ? Date.parse(b.pushedAt) || 0 : 0;

    if (sort === "stars") {
      return bStars - aStars || Number(b?.stage || 0) - Number(a?.stage || 0);
    }
    if (sort === "recent") {
      return aRemoved - bRemoved || bTime - aTime || bStars - aStars;
    }
    // Default "stage": active before removed, highest stage, highest stars, most recent push
    return (
      aRemoved - bRemoved ||
      Number(b?.stage || 0) - Number(a?.stage || 0) ||
      bStars - aStars ||
      bTime - aTime
    );
  });
}

export function formatRelativeAge(isoDate, locale = "zh-CN", now = Date.now()) {
  const ts = isoDate ? Date.parse(String(isoDate)) : Number.NaN;
  if (!Number.isFinite(ts) || ts <= 0) return "";
  const loc = normalizeGta6Locale(locale);
  const diffSec = Math.max(0, Math.floor((now - ts) / 1000));
  const mins = Math.floor(diffSec / 60);
  const hours = Math.floor(diffSec / 3600);
  const days = Math.floor(diffSec / 86400);

  if (loc === "zh-CN" || loc === "zh-TW") {
    if (mins < 2) return loc === "zh-TW" ? "剛剛" : "刚刚";
    if (mins < 60) return loc === "zh-TW" ? `${mins}分鐘前` : `${mins}分钟前`;
    if (hours < 24) return loc === "zh-TW" ? `${hours}小時前` : `${hours}小时前`;
    return `${days}天前`;
  }
  if (loc === "ja") {
    if (mins < 2) return "たった今";
    if (mins < 60) return `${mins}分前`;
    if (hours < 24) return `${hours}時間前`;
    return `${days}日前`;
  }
  if (loc === "ko") {
    if (mins < 2) return "방금 전";
    if (mins < 60) return `${mins}분 전`;
    if (hours < 24) return `${hours}시간 전`;
    return `${days}일 전`;
  }
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}
