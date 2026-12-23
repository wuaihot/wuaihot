import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HASHED_ASSET_RE =
  /^\/assets\/.*-[A-Za-z0-9_-]{8}\.(?:js|css|woff2?|svg|png|jpe?g|webp|avif)$/;

const MIME_TYPES = Object.freeze({
  ".avif": "image/avif",
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
});

export function loadServerEnv(filePath = path.resolve(".env.server")) {
  if (!fs.existsSync(filePath)) return {};
  const loaded = {};
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;
    let value = line.slice(eq + 1).trim();
    if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) {
      try {
        value = JSON.parse(value);
      } catch {
        value = value.slice(1, -1);
      }
    } else if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
      loaded[key] = value;
    }
  }
  return loaded;
}

const contentTypeFor = (filePath) =>
  MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream";

const sendText = (res, statusCode, body, cacheControl = "no-store", contentType = "text/plain; charset=utf-8") => {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", contentType);
  res.setHeader("Cache-Control", cacheControl);
  res.end(body);
};

const readReleaseSha = (shaPath) => {
  try {
    const sha = fs.readFileSync(shaPath, "utf8").trim();
    return sha || "unknown";
  } catch {
    return "unknown";
  }
};

const parseQuery = (searchParams) => {
  const query = Object.create(null);
  for (const [key, val] of searchParams.entries()) {
    if (Object.hasOwn(query, key)) {
      if (Array.isArray(query[key])) {
        query[key].push(val);
      } else {
        query[key] = [query[key], val];
      }
    } else {
      query[key] = val;
    }
  }
  return query;
};

const adaptResponse = (rawRes) => {
  const adapter = {
    get statusCode() {
      return rawRes.statusCode;
    },
    set statusCode(code) {
      rawRes.statusCode = code;
    },
    get writableEnded() {
      return rawRes.writableEnded;
    },
    setHeader(name, value) {
      rawRes.setHeader(name, value);
      return adapter;
    },
    getHeader(name) {
      return rawRes.getHeader(name);
    },
    hasHeader(name) {
      return rawRes.hasHeader(name);
    },
    removeHeader(name) {
      rawRes.removeHeader(name);
      return adapter;
    },
    status(code) {
      rawRes.statusCode = Number(code) || 200;
      return adapter;
    },
    json(data) {
      if (!rawRes.hasHeader("content-type")) {
        rawRes.setHeader("content-type", "application/json; charset=utf-8");
      }
      rawRes.end(JSON.stringify(data));
      return adapter;
    },
    send(body) {
      if (body === undefined || body === null) {
        rawRes.end("");
      } else if (Buffer.isBuffer(body)) {
        if (!rawRes.hasHeader("content-type")) {
          rawRes.setHeader("content-type", "application/octet-stream");
        }
        rawRes.end(body);
      } else if (typeof body === "object") {
        return adapter.json(body);
      } else {
        if (!rawRes.hasHeader("content-type")) {
          rawRes.setHeader("content-type", "text/html; charset=utf-8");
        }
        rawRes.end(String(body));
      }
      return adapter;
    },
    redirect(statusOrUrl, maybeUrl) {
      const code = typeof statusOrUrl === "number" ? statusOrUrl : 307;
      const location = typeof statusOrUrl === "number" ? maybeUrl : statusOrUrl;
      rawRes.statusCode = code;
      rawRes.setHeader("location", String(location || "/"));
      rawRes.end("");
      return adapter;
    },
    end(...args) {
      rawRes.end(...args);
      return adapter;
    },
  };
  return adapter;
};

const isRegularFile = (filePath) => {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
};

const resolveSafe = (distRoot, relPath) => {
  const candidate = path.resolve(distRoot, relPath);
  if (candidate !== distRoot && !candidate.startsWith(distRoot + path.sep)) {
    return null;
  }
  return candidate;
};

const resolveStaticFile = (distRoot, pathname) => {
  const trimmed = pathname.replace(/^\/+/, "").replace(/\/+$/, "");
  const candidates =
    trimmed === ""
      ? ["index.html"]
      : [trimmed, `${trimmed}/index.html`, `${trimmed}.html`];

  for (const rel of candidates) {
    const abs = resolveSafe(distRoot, rel);
    if (abs && isRegularFile(abs)) {
      return { filePath: abs, isFallback: false };
    }
  }
  return null;
};

const cacheControlForFile = (pathname, filePath, isFallback) => {
  if (HASHED_ASSET_RE.test(pathname)) {
    return "public, max-age=31536000, immutable";
  }
  if (pathname === "/sw.js") {
    return "no-cache";
  }
  if (isFallback || path.extname(filePath).toLowerCase() === ".html") {
    return "public, max-age=0, must-revalidate";
  }
  return "public, max-age=3600";
};

export function createAppServer({ distDir, apiHandler, releaseShaPath } = {}) {
  if (!distDir) {
    throw new Error("distDir is required");
  }
  const resolvedDist = path.resolve(distDir);
  const shaPath = releaseShaPath || path.join(resolvedDist, ".release-sha");
  const indexHtmlPath = path.join(resolvedDist, "index.html");

  return http.createServer(async (req, res) => {
    try {
      const rawUrl = req.url || "/";
      const rawPathOnly = rawUrl.split("?")[0];
      let decodedRawPath;
      try {
        decodedRawPath = decodeURIComponent(rawPathOnly);
      } catch {
        sendText(res, 400, "Bad Request");
        return;
      }
      if (
        rawPathOnly.split("/").includes("..") ||
        decodedRawPath.includes("\0") ||
        decodedRawPath.includes("\\") ||
        decodedRawPath.split("/").includes("..")
      ) {
        sendText(res, 403, "Forbidden");
        return;
      }

      const urlObj = new URL(rawUrl, "http://127.0.0.1");
      let pathname = decodedRawPath;

      if (pathname === "/__health") {
        if (req.method !== "GET" && req.method !== "HEAD") {
          sendText(res, 405, "Method Not Allowed");
          return;
        }
        const payload = JSON.stringify({ ok: true, sha: readReleaseSha(shaPath) });
        sendText(res, 200, req.method === "HEAD" ? "" : payload, "no-store", "application/json; charset=utf-8");
        return;
      }

      if (pathname === "/api" || pathname.startsWith("/api/")) {
        if (typeof apiHandler !== "function") {
          sendText(res, 500, JSON.stringify({ code: 500, message: "API handler unavailable" }), "no-store", "application/json; charset=utf-8");
          return;
        }
        req.query = parseQuery(urlObj.searchParams);
        const resAdapter = adaptResponse(res);
        await apiHandler(req, resAdapter);
        if (!res.writableEnded) {
          res.end();
        }
        return;
      }

      if (req.method !== "GET" && req.method !== "HEAD") {
        sendText(res, 405, "Method Not Allowed");
        return;
      }

      if (pathname === "/ads.txt") {
        const rawPub = String(process.env.ADSENSE_PUBLISHER_ID || "").trim();
        const normalizedPub = rawPub.replace(/^ca-/, "");
        if (/^pub-\d{8,20}$/.test(normalizedPub)) {
          const line = `google.com, ${normalizedPub}, DIRECT, f08c47fec0942fa0\n`;
          sendText(res, 200, req.method === "HEAD" ? "" : line, "public, max-age=3600");
          return;
        }
      }

      const match = resolveStaticFile(resolvedDist, pathname);
      if (match) {
        const cc = cacheControlForFile(pathname, match.filePath, false);
        res.statusCode = 200;
        res.setHeader("Content-Type", contentTypeFor(match.filePath));
        res.setHeader("Cache-Control", cc);
        if (req.method === "HEAD") {
          res.end();
        } else {
          fs.createReadStream(match.filePath).pipe(res);
        }
        return;
      }

      if (pathname.startsWith("/assets/") || pathname.startsWith("/_vercel/")) {
        sendText(res, 404, "Not Found", "no-store");
        return;
      }

      if (isRegularFile(indexHtmlPath)) {
        res.statusCode = 200;
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=0, must-revalidate");
        if (req.method === "HEAD") {
          res.end();
        } else {
          fs.createReadStream(indexHtmlPath).pipe(res);
        }
        return;
      }

      sendText(res, 404, "Not Found", "no-store");
    } catch {
      if (!res.writableEnded) {
        sendText(
          res,
          500,
          JSON.stringify({ code: 500, message: "Internal Server Error" }),
          "no-store",
          "application/json; charset=utf-8"
        );
      }
    }
  });
}

const isEntrypoint =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

const PREWARM_ENDPOINTS = [
  "/api/bilibili?type=all",
  "/api/bilibili?type=rank",
  "/api/ai-quota-resets?locale=zh-CN",
  "/api/trends-topic/chigua?limit=160&max_rank=80&min_sources=1",
  "/api/ai-topic?cache=true",
  "/api/ai-tools?locale=zh-CN",
  "/api/ai-discovery?view=snapshot",
  "/api/wool-topic?cache=true",
  "/api/game-deals-topic?cache=true",
  "/api/gta6-radar",
  "/api/search/discover",
];

function startBackgroundPrewarmer(baseUrl) {
  if (process.env.DISABLE_WUAIHOT_PREWARM === "true" || typeof fetch !== "function") return;
  let running = false;
  const runCycle = async () => {
    if (running) return;
    running = true;
    try {
      for (const endpoint of PREWARM_ENDPOINTS) {
        try {
          await fetch(`${baseUrl}${endpoint}`, {
            headers: { Accept: "application/json" },
            signal: AbortSignal.timeout(25_000),
          });
        } catch {
          // Best-effort warming must never crash the server.
        }
      }
    } finally {
      running = false;
    }
  };
  const initialTimer = setTimeout(() => void runCycle(), 2_000);
  const intervalTimer = setInterval(() => void runCycle(), 3 * 60_000);
  initialTimer.unref?.();
  intervalTimer.unref?.();
}

if (isEntrypoint) {
  loadServerEnv();
  const host = process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT) || 6699;
  const distDir = path.resolve("dist");
  const apiUrl = pathToFileURL(path.resolve("api/[...path].js")).href;
  const { default: apiHandler } = await import(apiUrl);
  const server = createAppServer({ distDir, apiHandler });
  server.listen(port, host, () => {
    console.log(`WUAIHOT_NODE_SERVER_LISTENING: http://${host}:${port}`);
    startBackgroundPrewarmer(`http://${host}:${port}`);
  });
}
