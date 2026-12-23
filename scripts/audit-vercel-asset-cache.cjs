const assert = require("node:assert/strict");
const fs = require("node:fs");

const config = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
const routes = config.routes || [];
const headerIndex = routes.findIndex(
  (route) =>
    route.continue === true &&
    route.headers?.["Cache-Control"] === "public, max-age=31536000, immutable"
);
assert.ok(headerIndex >= 0, "content-hashed files need immutable caching");
const matcher = new RegExp(routes[headerIndex].src);
const shouldMatch = [
  "/assets/index-94632cec.js",
  "/assets/AiTopic-e3870cc9.css",
  "/assets/icon-7dc5a0b1.webp",
  "/assets/font-a1b2c3d4.woff2",
  "/assets/index-60zB9kTG.js",
  "/assets/index-DnzoQGSi.css",
  "/assets/light-H-JELSmi.js",
  "/assets/index-1234ABCD.js",
];
const shouldNotMatch = [
  "/assets/index.js",
  "/assets/index-94632cec.js.map",
  "/assets/legacy-version.css",
  "/assets/icon-xyz.webp",
  "/assets/index-1234ABC.js",
  "/assets/index-1234ABCDE.js",
  "/assets/index-DnzoQGSi.css.map",
  "/sw.js",
  "/index.html",
  "/manifest.webmanifest",
  "/robots.txt",
  "/sitemap.xml",
  "/api/trends-catalog",
];
shouldMatch.forEach((pathname) =>
  assert.ok(matcher.test(pathname), `hashed asset must match: ${pathname}`)
);
shouldNotMatch.forEach((pathname) =>
  assert.ok(!matcher.test(pathname), `mutable asset must not match: ${pathname}`)
);

const apiIndex = routes.findIndex((route) => route.src === "^/api/(.*)$");
const filesystemIndex = routes.findIndex((route) => route.handle === "filesystem");
const missingIndex = routes.findIndex(
  (route) => route.src === "^/assets/(.*)$" && route.status === 404
);
const fallbackIndex = routes.findIndex((route) => route.dest === "/index.html");
assert.ok(apiIndex >= 0 && apiIndex < headerIndex, "API routing must remain first");
assert.ok(
  headerIndex < filesystemIndex &&
    filesystemIndex < missingIndex &&
    missingIndex < fallbackIndex,
  "headers → existing assets → missing assets → SPA fallback ordering must be preserved"
);
assert.equal(
  routes[missingIndex].headers?.["Cache-Control"],
  "no-store",
  "a missing hashed JS/CSS asset must not inherit one-year immutable caching"
);
assert.notEqual(routes[missingIndex].continue, true, "404 must end routing");
if (process.argv.includes("--dist")) {
  const assetDir = "dist/assets";
  assert.ok(fs.existsSync(assetDir), "built assets directory must exist");
  const builtFiles = fs.readdirSync(assetDir).filter((name) => /\.(?:js|css)$/.test(name));
  assert.ok(builtFiles.length > 0, "built JS/CSS files must exist");
  const unmatched = builtFiles.filter((name) => !matcher.test(`/assets/${name}`));
  assert.deepEqual(unmatched, [], "every generated JS/CSS asset must have immutable cache headers");
  console.log(`VERCEL_HASHED_DIST_OK: ${builtFiles.length} generated JS/CSS files covered`);
}

console.log(
  "VERCEL_HASHED_ASSET_CACHE_OK: hashed JS/CSS immutable; missing assets 404 no-store; API, SW and SPA unaffected"
);
