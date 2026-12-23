import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  canShowRankingPreview,
  removeRedundantPreviewDescription,
  resolveRankingPreviewGovernance,
  resolveRankingPreviewMode,
} from "../src/utils/rankingPreviewGovernance.mjs";

const baseMeta = (metrics = [], context = []) => ({
  context,
  metrics,
  hasMetrics: metrics.length > 0,
  hasContent: metrics.length > 0 || context.length > 0,
});

{
  const governed = resolveRankingPreviewGovernance({
    item: { metric: { kind: "rank", label: "排名", value: 1 }, title: "节目" },
    rankingMeta: baseMeta([{ key: "display:rank", label: "排名", value: "1", numeric: 1 }]),
    sourceName: "apple-podcasts",
    description: "",
  });
  assert.equal(governed.rankingMeta.hasContent, false, "rank is already visible in the list and must not be repeated in hover");
  assert.equal(resolveRankingPreviewMode({ hasCover: true, description: governed.description, rankingMeta: governed.rankingMeta }), "media-only");
}

{
  const governed = resolveRankingPreviewGovernance({
    item: {
      title: "山风山风等等我",
      author: "万海东",
      metric: { kind: "rank", label: "排名", value: 1 },
    },
    rankingMeta: baseMeta(
      [{ key: "display:rank", label: "排名", value: "1", numeric: 1 }],
      [{ key: "author", label: "作者", value: "万海东" }],
    ),
    sourceName: "kuwo-music",
    description: "万海东-山风山风等等我",
    authorVisible: true,
  });
  assert.equal(governed.description, "", "author-title descriptions must not repeat the visible row content");
  assert.equal(governed.rankingMeta.hasContent, false, "visible music authors and rank must not repeat in hover");
}

{
  const governed = resolveRankingPreviewGovernance({
    item: { title: "新浪新闻", metric: { kind: "value", label: "指标", value: 58 } },
    rankingMeta: baseMeta([{ key: "display:value", label: "指标", value: "58", numeric: 58 }]),
    sourceName: "sina-news",
    description: "",
  });
  assert.equal(governed.rankingMeta.hasContent, false, "generic metric-only metadata is not valuable hover content");
  assert.equal(resolveRankingPreviewMode({ hasCover: false, description: governed.description, rankingMeta: governed.rankingMeta }), "hidden");
}

{
  const governed = resolveRankingPreviewGovernance({
    item: { title: "知乎热榜", metric: { kind: "value", label: "指标", value: 29_620_000 } },
    rankingMeta: baseMeta([{ key: "display:value", label: "指标", value: "2962万", numeric: 29_620_000 }]),
    sourceName: "zhihu",
    description: "",
  });
  assert.equal(governed.heat, 29_620_000, "Zhihu generic Display value should be presented as heat");
  assert.equal(governed.rankingMeta.hasContent, false, "heat should use the heat visual instead of a generic metric pill");
  assert.equal(resolveRankingPreviewMode({ hasCover: true, description: governed.description, rankingMeta: governed.rankingMeta }), "media-only");
}

{
  const governed = resolveRankingPreviewGovernance({
    item: { title: "平凡的世界", metric: { kind: "value", label: "借阅次数", value: 374 } },
    rankingMeta: baseMeta([{ key: "display:value", label: "借阅次数", value: "374", numeric: 374 }]),
    sourceName: "hotbook-discovery",
    description: "",
  });
  assert.equal(governed.rankingMeta.metrics.length, 1);
  assert.equal(resolveRankingPreviewMode({ hasCover: true, description: governed.description, rankingMeta: governed.rankingMeta }), "compact-detail");
}

{
  const governed = resolveRankingPreviewGovernance({
    item: { title: "敦煌英雄", metric: { kind: "score", label: "豆瓣评分", value: 6 } },
    rankingMeta: baseMeta([{ key: "display:score", label: "豆瓣评分", value: "6", numeric: 6 }]),
    sourceName: "douban-movie",
    description: "2026 / 中国大陆 / 动作 古装",
  });
  assert.deepEqual(governed.inlineMetric, {
    key: "inline:score",
    kind: "score",
    label: "豆瓣评分",
    numeric: 6,
    value: "6",
  });
  assert.equal(governed.rankingMeta.hasContent, false, "score displayed inline must not repeat in preview metadata");
}

{
  const governed = resolveRankingPreviewGovernance({
    item: { title: "星愿", metric: { kind: "value", label: "销量", value: 39_651 } },
    rankingMeta: baseMeta([{ key: "display:value", label: "销量", value: "3.97万", numeric: 39_651 }]),
    sourceName: "autohome-sales",
    description: "6.48-9.48万 · 4.52分",
  });
  assert.deepEqual(governed.inlineMetric, {
    key: "inline:value",
    kind: "value",
    label: "销量",
    numeric: 39_651,
    value: "4万",
  });
  assert.equal(governed.rankingMeta.hasContent, false, "inline sales must not repeat in hover");
  assert.equal(governed.description, "6.48-9.48万 · 4.52分");
}

assert.equal(
  removeRedundantPreviewDescription({
    sourceName: "weibo",
    description: "艺人领域 · 标签 热 · 热度 29万",
    title: "赵雷",
  }),
  "",
  "Weibo metadata must not occupy the summary slot",
);

console.log("Ranking preview governance audit passed.");

const socialPreview = { desktop: true, description: "Verified social announcement", rankingMeta: baseMeta() };
assert.equal(canShowRankingPreview(socialPreview), true, "social cards use a single rich preview");
assert.equal(canShowRankingPreview({ ...socialPreview, desktop: false }), false, "mobile retains native title fallback");
assert.equal(canShowRankingPreview({ desktop: true }), false, "rows without preview content retain native title fallback");
assert.equal(canShowRankingPreview({ desktop: true, hasCover: true }), true, "cover-only previews also suppress competing native titles");
assert.equal(canShowRankingPreview({ ...socialPreview, fundMetric: true }), false, "fund rows retain their dedicated native information");
assert.equal(canShowRankingPreview({ ...socialPreview, marketQuote: true }), false, "market quotes retain their dedicated native information");
assert.equal(canShowRankingPreview({ ...socialPreview, marketQuote: true, indexOverview: true }), true);
const card = readFileSync(new URL("../src/components/HotList.vue", import.meta.url), "utf8");
assert.ok(card.includes('const nativeTitle = cardNativeTitle(item, item.originalTitle);'), "translation DOM repair must use the same title fallback policy");
assert.ok(!card.includes('linkNode.setAttribute("title", item.originalTitle)'), "translation must not restore a competing native tooltip");
assert.ok(card.includes(':native-titles="!canShowItemPreview(item)"'), "nested badges must not reintroduce native tooltips");
{
  const heatOnly = baseMeta([{ key: "hot", label: "热度", value: "65万", numeric: 650000, isPrimary: true }]);
  assert.equal(resolveRankingPreviewMode({ hasCover: false, rankingMeta: heatOnly }), "hidden",
    "heat already displayed inline must not create a one-value hover card");
  assert.equal(canShowRankingPreview({ desktop: true, rankingMeta: heatOnly }), false);
  assert.equal(resolveRankingPreviewMode({ hasCover: true, rankingMeta: heatOnly }), "compact-detail",
    "a legitimate cover is extra information and keeps the preview");
  assert.equal(resolveRankingPreviewMode({ hasCover: false, rankingMeta: baseMeta(
    [{ key: "hot", label: "热度", value: "65万" }], [{ key: "published", label: "发布", value: "10/14" }]
  ) }), "detail", "publication metadata adds genuine detail");
  assert.equal(resolveRankingPreviewMode({ hasCover: false, rankingMeta: baseMeta(
    [{ key: "display:score", label: "评分", value: "8.9" }]
  ) }), "compact-text", "non-heat numerical metrics preserve normal preview admission");
  assert.ok(!card.includes("v-else-if=\"item.inlineHeatMetric?.key === 'hot'\""),
    "rank card heat must never squeeze the title tail");
  assert.ok(card.includes("!['score', 'heat'].includes(item.inlineMetric.kind)"),
    "authoritative heat stays in item DTO and detail surface, not the narrow card title row");
}
{
  const officialHeat = resolveRankingPreviewGovernance({
    item: { title: "官方热榜", hot: 650000, metric: { kind: "heat", label: "热度", value: 650000 } },
    rankingMeta: baseMeta(), sourceName: "sogou-hot", locale: "zh-CN", description: "",
  });
  assert.equal(officialHeat.inlineHeatMetric?.key,"hot","actual heat must be available for inline display even when preview metadata is neutral");
  assert.equal(officialHeat.inlineHeatMetric?.label,"热度");
  assert.equal(officialHeat.inlineHeatMetric?.numeric,650000);
  assert.ok(officialHeat.inlineHeatMetric?.value,"heat must have a readable compact value");
  assert.equal(officialHeat.rankingMeta.primaryMetric,undefined,"do not manufacture a preview primary metric");
  const tw = resolveRankingPreviewGovernance({
    item: { metric: { kind: "heat", label: "熱度", value: 0 } },
    rankingMeta: baseMeta(), sourceName: "weibo", locale: "zh-TW",
  });
  assert.equal(tw.inlineHeatMetric?.key,"hot");
  assert.equal(tw.inlineHeatMetric?.label,"熱度");
  assert.equal(tw.inlineHeatMetric?.numeric,0,"zero is a valid heat value");
  const notHeat = resolveRankingPreviewGovernance({
    item: { hot: 42, metric: { kind: "value", label: "销量", value: 42 } },
    rankingMeta: baseMeta(), sourceName: "autohome-sales", locale: "zh-CN",
  });
  assert.equal(notHeat.inlineHeatMetric,null,"non-heat value must never masquerade as heat");
  const heatLike = resolveRankingPreviewGovernance({
    item: { hot: 1234, metric: { kind: "value", label: "热度", value: 1234 } },
    rankingMeta: baseMeta(), sourceName: "qq-news", locale: "zh-CN",
  });
  assert.equal(heatLike.inlineHeatMetric?.key,"hot",
    "governed heat-like public metrics should still render as heat");
}
console.log("HOTLIST_HEAT_RUNTIME_OK: official heat/zero/locales/nonheat execute through preview governance");
console.log("HEAT_INLINE_PREVIEW_OK: heat-only popovers suppressed; cover/context/other metrics retained");

console.log("Card tooltip exclusivity audit passed: social, media-only, mobile, empty and financial rows.");
