import assert from "node:assert/strict";
import fs from "node:fs";
import { getRankingItemTimestamp } from "../src/utils/rankingItemMeta.js";

const read = (path) => fs.readFileSync(path, "utf8");

const api = read("src/api/index.js");
const stream = read("src/components/CategoryStream.vue");
const rail = read("src/components/CategorySourceRail.vue");
const hotList = read("src/components/HotList.vue");
const list = read("src/views/List.vue");

assert.match(
  api,
  /variant:\s*feed\?\.variant\s*\|\|\s*["']{2}/,
  "normalized Trends results must preserve the API-returned variant",
);
assert.match(
  api,
  /const normalizeTrendsDisplayMetric = \(item = \{\}\) => \{/,
  "Trends Display items must pass through a dedicated metric compatibility normalizer",
);
assert.match(
  api,
  /kind === ["']heat["'][\s\S]{0,260}\bhot:/,
  "Display heat must be projected onto the canonical hot field for legacy consumers",
);
assert.match(
  api,
  /TRENDS_CANONICAL_METRIC_KEYS[\s\S]{0,420}\bmetrics:\s*\{[\s\S]{0,220}\[kind\]:/,
  "Display engagement metrics must be projected onto the canonical metrics bag",
);
assert.match(
  api,
  /const normalizeTrendsRankingItem = [\s\S]{0,180}normalizeTrendsDisplayMetric\(item\)/,
  "every normalized Trends ranking item must apply Display metric compatibility",
);

for (const [name, source] of Object.entries({ stream, rail, hotList, list })) {
  assert.match(source, /getRankingItemMeta\(/, `${name} must use the shared ranking metadata resolver`);
  assert.match(
    source,
    /getRankingItemMeta\([\s\S]*?variant:/,
    `${name} must pass variant context to the shared resolver`,
  );
}

assert.match(
  stream,
  /:class="\{ 'is-primary': isXiaohongshuSourcePage && metric\.isPrimary && metric\.key !== 'hot' \}"/,
  "only non-heat primary metrics on the Xiaohongshu source detail page may receive theme emphasis",
);

assert.doesNotMatch(
  stream,
  /metric\.key === ['"]hot['"][\s\S]{0,180}is-primary/,
  "Xiaohongshu heat must stay visually neutral even when hot is the active variant",
);
assert.doesNotMatch(
  list,
  /:class="\{ 'is-primary': metric\.isPrimary \}"|&\.is-primary/,
  "legacy list view metrics must stay visually neutral",
);

assert.match(
  hotList,
  /promotePrimary:\s*false/,
  "HotList hover preview must preserve its neutral metadata contract",
);
assert.match(
  hotList,
  /item\.inlineMetric[\s\S]{0,120}item-inline-metric/,
  "HotList must render governed inline ranking metrics next to the title",
);
assert.match(
  hotList,
  /item\.inlineMetric\?\.kind === 'score'[\s\S]{0,220}class="item-inline-metric is-score"[\s\S]{0,180}<strong>\{\{ item\.inlineMetric\.value \}\}<\/strong>/,
  "score metrics must render as the colored value immediately after the card title",
);
assert.match(
  hotList,
  /\.item-inline-metric[\s\S]{0,750}&\.is-score[\s\S]{0,180}color: var\(--n-warning-color, #f0a020\)/,
  "card score values must keep the established colored score treatment",
);
assert.match(
  hotList,
  /&\.is-score \{[\s\S]{0,180}font-size: 1em;/,
  "card score values must stay at the same typographic size as the title instead of shrinking below it",
);
assert.match(
  stream,
  /const previewGovernance = resolveRankingPreviewGovernance\(/,
  "CategoryStream must route ranking items through the shared preview governance",
);
assert.match(
  stream,
  /inlineMetric:\s*previewGovernance\.inlineMetric/,
  "CategoryStream must expose only the governed inline metric",
);
assert.match(
  stream,
  /entry\.inlineMetric[\s\S]{0,180}category-stream__inline-metric/,
  "CategoryStream must render governed inline metrics in the title row",
);
assert.match(
  stream,
  /entry\.inlineMetric\.kind !== 'score'[\s\S]{0,140}\{\{ entry\.inlineMetric\.label \}\}/,
  "score metrics must suppress the redundant score label in category streams",
);
assert.match(
  stream,
  /\.category-stream__inline-metric\.is-score[\s\S]{0,140}color: var\(--n-warning-color, #f0a020\)/,
  "category stream score values must preserve their colored title Meta",
);
assert.match(
  stream,
  /\.category-stream__inline-metric\.is-score \{[\s\S]{0,160}font-size: var\(--category-stream-font-size, 15px\);/,
  "category stream score values must match the title font size",
);
assert.match(
  hotList,
  /previewItem\.previewHeat !== null[\s\S]{0,180}previewItem\.previewHeat !== undefined[\s\S]{0,180}previewItem\.previewHeat !== ['"]{2}/,
  "HotList hover preview must render a governed real zero heat value instead of treating it as missing",
);
assert.doesNotMatch(
  hotList,
  /previewIsMediaOnly\s*&&\s*previewItem\.previewHeat(?=\s*")/,
  "media-only hover previews must not use a truthy governed heat check that drops zero",
);
assert.match(
  hotList,
  /previewIsMediaOnly[\s\S]{0,180}previewItem\.previewHeat !== null[\s\S]{0,180}previewItem\.previewHeat !== undefined[\s\S]{0,180}previewItem\.previewHeat !== ['"]{2}/,
  "media-only hover previews must preserve an explicit governed zero heat value",
);
assert.doesNotMatch(
  hotList,
  /\.preview-metric\.is-primary/,
  "HotList hover preview must not inherit card-level primary metric emphasis",
);

const primaryStyleBlock = (name, source, selector) => {
  const start = source.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `${name} must define ${selector}`);
  const end = source.indexOf("}", start);
  assert.notEqual(end, -1, `${name} must close ${selector}`);
  return source.slice(start, end);
};

const streamPrimaryBlock = primaryStyleBlock(
  "CategoryStream",
  stream,
  ".category-stream__metric.is-primary",
);
assert.match(streamPrimaryBlock, /\bcolor\s*:/, "Xiaohongshu detail primary metric must keep theme color");
assert.doesNotMatch(
  streamPrimaryBlock,
  /\b(?:background(?:-color)?|border(?:-[\w-]+)?|padding(?:-[\w-]+)?|font-weight)\s*:/,
  "Xiaohongshu detail primary metric must use color as its only visual distinction",
);

const railPrimaryBlock = primaryStyleBlock(
  "CategorySourceRail",
  rail,
  ".category-story-card__primary-metric",
);
assert.match(railPrimaryBlock, /color:\s*inherit/, "card metrics must keep the default neutral text color");

assert.doesNotMatch(
  rail,
  /\.category-story-card\.has-cover \.category-story-card__primary-metric\s*\{/,
  "CategorySourceRail covered cards must not restore a primary metric badge",
);

assert.doesNotMatch(
  stream,
  /copy\.heat\s*\}\}\s*\{\{\s*formatCompactMetric\(entry\.hot/,
  "CategoryStream must not label every ranking value as heat",
);
assert.doesNotMatch(
  rail,
  /entry\.hot\s*\?\s*`\$\{copy\.heat\}/,
  "CategorySourceRail must not label every ranking value as heat",
);

assert.match(stream, /const isXiaohongshuSourcePage = computed\([\s\S]{0,180}props\.sourcePageSource === ["']xiaohongshu["']/, "Xiaohongshu metric emphasis must be scoped to its source detail page");
assert.match(stream, /XIAOHONGSHU_METRIC_ICONS = Object\.freeze\(\{[\s\S]{0,220}views: PreviewOpen[\s\S]{0,80}likes: Like[\s\S]{0,80}comments: Comment[\s\S]{0,80}collects: Star/, "Xiaohongshu engagement labels must use established IconPark glyphs");
assert.match(stream, /isXiaohongshuSourcePage && XIAOHONGSHU_METRIC_ICONS\[metric\.key\][\s\S]{0,260}:title="metric\.label"[\s\S]{0,160}:aria-label="metric\.label"/, "Xiaohongshu engagement icons must retain accessible text semantics");
assert.match(stream, /metric\.key === ['"]hot['"][\s\S]{0,240}<n-icon :component="Fire" \/>/, "CategoryStream heat metrics must use the established IconPark Fire icon");
assert.match(rail, /primaryMetric\.key === ['"]hot['"][\s\S]{0,300}<n-icon :component="Fire" \/>/, "CategorySourceRail heat metrics must use the established IconPark Fire icon");
assert.match(list, /metric\.key === ['"]hot['"][\s\S]{0,240}<n-icon :component="Fire" \/>/, "List heat metrics must use the established IconPark Fire icon");
assert.match(hotList, /preview-hot-icon[\s\S]{0,120}:component="Fire"/, "HotList preview heat must preserve the established IconPark Fire icon");
for (const [name, source] of Object.entries({ stream, rail, list })) {
  assert.doesNotMatch(
    source,
    /(?:heat-label|primaryMetric\.key === ['"]hot['"])[\s\S]{0,180}:title=/,
    `${name} heat metrics must not add a redundant native hover tooltip`,
  );
}
const listMetricStyleStart = list.indexOf(".ranking-metric {");
const listMetricStyleEnd = list.indexOf("}", listMetricStyleStart);
const listMetricStyle = list.slice(listMetricStyleStart, listMetricStyleEnd);
assert.doesNotMatch(
  listMetricStyle,
  /border-radius|padding|border\s*:/,
  "List ranking metrics must render as plain semantic metadata, not rounded pills",
);
for (const [name, source] of Object.entries({ stream, rail, hotList, list })) {
  assert.doesNotMatch(source, /<UiGlyph[^>]*name="fire"/, `${name} must not replace the established heat icon with a custom UiGlyph fire`);
}

assert.ok(hotList.includes("inlineHeatMetric: previewGovernance.inlineHeatMetric"),
  "governed heat metadata must stay available for preview / detail consumers");
assert.ok(!hotList.includes("v-else-if=\"item.inlineHeatMetric?.key === 'hot'\""),
  "card heat must not steal width from the constrained title");
assert.ok(hotList.includes("!['score', 'heat'].includes(item.inlineMetric.kind)"),
  "governed heat must not appear after the card title");
assert.ok(stream.includes("entry.inlineMetric.kind !== 'heat'"),
  "category list heat must not appear after the article title");
assert.ok(!stream.includes("v-else-if=\"!showDescriptions && entry.rankingMeta?.primaryMetric?.key === 'hot'\""),
  "category stream must not reinstate title-tail heat through the fallback branch");
assert.ok(stream.includes('metric.key === \'hot\''),
  "detailed category metadata must still display the authentic source heat");
console.log("HEAT_TITLE_SPACE_OK: heat stays in detail metadata, card and list titles retain width");

const badgeModule = read("src/utils/rankingBadges.js");
const badgeGroup = read("src/components/RankingBadgeGroup.vue");
assert.match(api, /normalizeTrendsRankingItem =[\s\S]{0,190}normalizeTrendsDisplayMetric\(item\)[\s\S]{0,130}\.\.\.normalizedItem/,
  "Display ranking normalization must retain upstream badge arrays unchanged");
assert.match(badgeModule, /if \(!Array\.isArray\(badges\)\) return \[\]/,
  "missing official badges must remain absent, not inferred from titles");
assert.ok(hotList.includes("props.hotData.name !== 'weibo'"),
  "Weibo official suffix badges must retain their colored visual meaning");
assert.ok(stream.includes("entry.sourceName !== 'weibo'"),
  "category stream must preserve Weibo native suffix badges");
assert.ok(badgeGroup.includes("subtleSuffix: Boolean") &&
  badgeGroup.includes("'is-subtle-suffix': isSubtleSuffix(badge)"),
  "the shared renderer must gate lightweight suffix mode explicitly");
for (const expected of ["badge.prominence !== 'strong'","!badge.animated","!iconUrl(badge)","badge.placement !== 'prefix'"])
  assert.ok(badgeGroup.includes(expected),"official graphic, animated, prominent and prefix states must be retained");
const subtleStart=badgeGroup.indexOf(".ranking-badge.is-subtle-suffix {");
assert.notEqual(subtleStart,-1);
const subtleCss=badgeGroup.slice(subtleStart,badgeGroup.indexOf("}",subtleStart));
assert.match(subtleCss,/background:\s*transparent;/);
assert.match(subtleCss,/border-radius:\s*0;/);
assert.match(subtleCss,/color:\s*var\(--n-text-color-3/);
assert.ok(badgeGroup.includes(':aria-label="badge.label"'),"badge labels remain accessible");
assert.ok(badgeGroup.includes(':title="nativeTitles && !isSubtleSuffix(badge) ? badge.label : undefined"'),
  "plain suffixes must not add a native hover repeating their exact accessible text");
assert.ok(badgeGroup.includes("'is-subtle-suffix': isSubtleSuffix(badge)"),
  "the same semantic eligibility predicate must drive both text style and tooltip admission");
console.log("RANKING_SUFFIX_TYPOGRAPHY_OK: native Weibo badges retained, other factual suffixes remain subtle");
// A Display API gateway request at 16:00 cannot turn a 3-day-old or
// unknown source collection into a current ranking. Legacy adapter fallback
// remains unchanged; strict Trends normalization must preserve the unknown.
const sampleSourceAt = "2026-10-14T08:05:15.617Z";
assert.equal(getRankingItemTimestamp({}, "", { fallbackToNow: false }), null,
  "unknown ranking source time must not silently become Date.now");
assert.equal(getRankingItemTimestamp({}, sampleSourceAt, { fallbackToNow: false }), Date.parse(sampleSourceAt));
assert.equal(getRankingItemTimestamp({ publishedAt: "2026-10-13T01:00:00Z" }, sampleSourceAt,
  { fallbackToNow: false }), Date.parse("2026-10-13T01:00:00Z"));
assert.ok(Number.isFinite(getRankingItemTimestamp({}, "")),
  "legacy adapters retain their previous current-clock fallback");
assert.ok(api.includes("getRankingItemTimestamp(normalizedItem, updateTime, { fallbackToNow: false })"));
assert.ok(api.includes('gatewayObservedAt: payload?.observation?.observedAt || null'));
assert.ok(api.includes('const rawUpdatedAt = feed?.updatedAt;'));
assert.ok(!api.includes('payload?.observation?.observedAt ||\\n    new Date().toISOString()'),
  "gateway observation and request clock must not spoof upstream last-success timestamp");
console.log("TRENDS_SOURCE_TIME_INTEGRITY_OK: source update vs observed gateway, unknown, item publication, legacy fallback");
console.log("[ranking-meta-consumers] result variant, shared resolver and semantic primary states verified");
