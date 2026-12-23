const fs = require("node:fs");
const path = require("node:path");
const {
  extractVisibleStaticSourceNames,
  projectSubtypeGroupsForBuild,
  selectBuildSourceNames,
} = require("./lib/trends-catalog-build.cjs");

const rawSiteUrl = process.env.VITE_SITE_URL || "";
const siteUrl = rawSiteUrl.replace(/\/+$/, "");
const fallbackUrl = "http://localhost:5173";
const resolvedSiteUrl = siteUrl || fallbackUrl;
const lastmod = new Date().toISOString();
const publicDir = path.resolve(process.cwd(), "public");

const escapeXml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const extractLiteral = (source, constName) => {
  const marker = `const ${constName} =`;
  const markerIndex = source.indexOf(marker);
  if (markerIndex === -1) {
    throw new Error(`unable to find constant ${constName}`);
  }

  let index = markerIndex + marker.length;
  while (index < source.length && /\s/.test(source[index])) {
    index += 1;
  }

  const opener = source[index];
  const closer = opener === "{" ? "}" : opener === "[" ? "]" : null;
  if (!closer) {
    throw new Error(`unsupported literal opener for ${constName}: ${opener}`);
  }

  let depth = 0;
  let inString = false;
  let stringQuote = "";
  let escaped = false;

  for (let cursor = index; cursor < source.length; cursor += 1) {
    const char = source[cursor];
    if (inString) {
      if (escaped) {
        escaped = false;
        continue;
      }
      if (char === "\\") {
        escaped = true;
        continue;
      }
      if (char === stringQuote) {
        inString = false;
        stringQuote = "";
      }
      continue;
    }
    if (char === "'" || char === '"' || char === "`") {
      inString = true;
      stringQuote = char;
      continue;
    }
    if (char === opener) {
      depth += 1;
    } else if (char === closer) {
      depth -= 1;
      if (depth === 0) {
        return source.slice(index, cursor + 1);
      }
    }
  }

  throw new Error(`unable to extract literal for ${constName}`);
};

const parseConstant = (source, constName) =>
  Function(`"use strict"; return (${extractLiteral(source, constName)});`)();

async function main() {
  const metadataPath = path.resolve(process.cwd(), "src/config/site-metadata.mjs");
  const storePath = path.resolve(process.cwd(), "src/store/index.js");
  const subtypePath = path.resolve(process.cwd(), "src/utils/sourceSubtypes.js");
  const taxonomyPath = path.resolve(process.cwd(), "src/config/taxonomy-v3.js");
  const {
    SUPPORTED_LOCALES,
    BUILTIN_CATEGORIES,
    EVENT_HUB_METADATA = [],
    AI_QUOTA_VENDOR_METADATA = {},
    GTA6_SUBROUTE_METADATA = {},
  } = await import(metadataPath);
  const storeSource = fs.readFileSync(storePath, "utf8");
  const subtypeSource = fs.readFileSync(subtypePath, "utf8");
  const taxonomySource = fs.readFileSync(taxonomyPath, "utf8");
  const categorySlugs = BUILTIN_CATEGORIES.map((item) => item.slug).filter(Boolean);
  const staticSourceNames = extractVisibleStaticSourceNames(storeSource);
  const staticSourceSubtypeGroups = parseConstant(subtypeSource, "SOURCE_SUBTYPE_GROUPS");
  const variantCategoryProjections = parseConstant(
    taxonomySource,
    "VARIANT_CATEGORY_PROJECTIONS",
  );
  const {
    groups: sourceSubtypeGroups,
    sources: catalogSources,
  } = await projectSubtypeGroupsForBuild(
    staticSourceSubtypeGroups,
    "seo",
  );
  const sourceNames = selectBuildSourceNames({
    staticSourceNames,
    catalogSources,
    projectionSourceNames: variantCategoryProjections.map(
      (projection) => projection.sourceName,
    ),
  });
  const aggregateSubtypeSources = new Set(
    parseConstant(subtypeSource, "AGGREGATE_SUBTYPE_SOURCES")
  );
  const subtypeMap = new Map();
  for (const [sourceName, groups] of Object.entries(sourceSubtypeGroups)) {
    const values = (groups || []).flatMap((group) =>
      (group.items || []).map((item) => item?.value).filter(Boolean)
    );
    subtypeMap.set(sourceName, values);
  }
  for (const projection of variantCategoryProjections) {
    const sourceName = String(projection?.sourceName || "").trim();
    const variant = String(projection?.variant || "").trim();
    if (!sourceName || !variant) continue;
    const values = subtypeMap.get(sourceName) || [];
    if (!values.includes(variant)) {
      subtypeMap.set(sourceName, [...values, variant]);
    }
  }
  const shouldListBaseRankRoute = (source) =>
    !(subtypeMap.get(source)?.length && !aggregateSubtypeSources.has(source));

  const withLocalePrefix = (localeMeta, pathname) => {
    const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
    const prefix = localeMeta?.routePrefix || "";
    if (!prefix) return normalizedPath;
    return normalizedPath === "/" ? `${prefix}/` : `${prefix}${normalizedPath}`;
  };

  const absoluteUrl = (pathname) => `${resolvedSiteUrl}${pathname}`;

  const buildAlternateLinks = (basePathname) => {
    const defaultLocale = SUPPORTED_LOCALES.find((locale) => !locale.routePrefix);
    const alternates = SUPPORTED_LOCALES.map((localeMeta) => ({
      hreflang: localeMeta.htmlLang,
      href: absoluteUrl(withLocalePrefix(localeMeta, basePathname)),
    }));
    if (defaultLocale) {
      alternates.push({
        hreflang: "x-default",
        href: absoluteUrl(withLocalePrefix(defaultLocale, basePathname)),
      });
    }
    return alternates;
  };

  const routeEntries = [];
  const addLocalizedRouteGroup = (basePathname, { changefreq, priority }) => {
    const alternates = buildAlternateLinks(basePathname);
    SUPPORTED_LOCALES.forEach((localeMeta) => {
      const pathname = withLocalePrefix(localeMeta, basePathname);
      routeEntries.push({
        loc: absoluteUrl(pathname),
        changefreq,
        priority,
        alternates,
      });
    });
  };

  addLocalizedRouteGroup("/", { changefreq: "hourly", priority: "1.0" });
  addLocalizedRouteGroup("/about", { changefreq: "weekly", priority: "0.8" });
  addLocalizedRouteGroup("/ai-quota-radar", {
    changefreq: "hourly",
    priority: "0.9",
  });
  Object.keys(AI_QUOTA_VENDOR_METADATA || {}).forEach((vendorSlug) => {
    addLocalizedRouteGroup(`/ai-quota-radar/${vendorSlug}`, {
      changefreq: "hourly",
      priority: "0.9",
    });
  });
  addLocalizedRouteGroup("/gta6", {
    changefreq: "hourly",
    priority: "0.9",
  });
  Object.keys(GTA6_SUBROUTE_METADATA || {}).forEach((sectionSlug) => {
    addLocalizedRouteGroup(`/gta6/${sectionSlug}`, {
      changefreq: "hourly",
      priority: "0.9",
    });
  });
  categorySlugs.forEach((slug) => {
    addLocalizedRouteGroup(`/category/${slug}`, {
      changefreq: "hourly",
      priority: slug === "ai" ? "0.9" : "0.8",
    });
  });
  EVENT_HUB_METADATA.forEach((event) => {
    if (!event?.path) return;
    addLocalizedRouteGroup(event.path, {
      changefreq: "hourly",
      priority: "0.9",
    });
  });
  sourceNames.forEach((source) => {
    if (shouldListBaseRankRoute(source)) {
      addLocalizedRouteGroup(`/rank/${source}`, {
        changefreq: "hourly",
        priority: "0.7",
      });
    }
    (subtypeMap.get(source) || []).forEach((subtype) => {
      addLocalizedRouteGroup(`/rank/${source}/${subtype}`, {
        changefreq: "hourly",
        priority: "0.6",
      });
    });
  });

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${routeEntries
  .map(
    (entry) => `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
${entry.alternates
  .map(
    (alternate) =>
      `    <xhtml:link rel="alternate" hreflang="${escapeXml(
        alternate.hreflang
      )}" href="${escapeXml(alternate.href)}" />`
  )
  .join("\n")}
    <lastmod>${lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>
`;

  const robots = `User-agent: *
Allow: /
Disallow: /api/
Sitemap: ${resolvedSiteUrl}/sitemap.xml
`;

  fs.writeFileSync(path.join(publicDir, "sitemap.xml"), sitemap);
  fs.writeFileSync(path.join(publicDir, "robots.txt"), robots);

  if (!siteUrl) {
    console.warn(
      "[seo] VITE_SITE_URL is not set; using localhost for sitemap/robots."
    );
  }
}

main().catch((error) => {
  console.error("[seo] failed to generate sitemap/robots", error);
  process.exit(1);
});
