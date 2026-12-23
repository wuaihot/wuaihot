const assert = require("node:assert/strict");
const {readdirSync,readFileSync} = require("node:fs");
const styles = readdirSync("dist/assets").filter(name=>name.endsWith(".css")).map(name=>readFileSync("dist/assets/"+name,"utf8")).join("\n");
// Different CSS optimizers may emit invert(1), invert(100%) or invert().
// Keep the security rule semantic rather than tied to one serializer spelling.
const fullInvert = /filter\s*:\s*invert\(\s*(?:1(?:\.0+)?|100%|)\s*\)/;
for (const declaration of ["filter:invert(1)", "filter:invert()", "filter:invert(100%)", "filter: invert(1.0)"]) {
  assert.ok(fullInvert.test(declaration), "full inversion must be recognized: " + declaration);
}
for (const declaration of ["filter:invert(0)", "filter:invert(50%)", "filter:invert(.5)", "filter:brightness(1)"]) {
  assert.ok(!fullInvert.test(declaration), "partial/non inversion cannot pass: " + declaration);
}
const invertRules = [...styles.matchAll(/([^{}]+)\{([^{}]*filter\s*:\s*invert\([^)]*\)[^{}]*)\}/g)]
  .map(match => ({ selector: match[1].trim(), declaration: match[2] }));
for (const {selector, declaration} of invertRules) {
  if (!fullInvert.test(declaration)) continue;
  assert.ok(!/^(?:html|body)(?:\[[^\]]*\])?$/i.test(selector), "whole-page inversion must never be emitted: " + selector);
}
assert.ok(!styles.includes('.board-meta img{'), "board source metadata no longer reserves platform image space");
assert.ok(invertRules.some(({selector, declaration}) =>
  selector.includes(".event-source-line") && selector.includes("img") && fullInvert.test(declaration)
), "reading source adjustment must target its image with full inversion");
console.log("AI_STYLE_OUTPUT_OK: text-only board metadata and targeted reading image contrast; no whole-page inversion");
