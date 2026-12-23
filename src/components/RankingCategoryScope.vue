<template>
  <nav
    v-if="scope !== ALL_SCOPE && visibleNodes.length > 1"
    class="ranking-category-scope"
    :aria-label="copy.scope"
  >
    <div class="ranking-category-scope__links">
      <router-link
        v-for="(node, index) in visibleNodes"
        :key="node.scope"
        :to="categoryLocation(node.scope)"
        :aria-label="index === 0 ? node.label + ': ' + copy.all : node.label"
        :title="index === 0 ? node.label + ': ' + copy.all : node.label"
        :aria-current="scope === node.scope ? 'page' : undefined"
      >
        {{ index === 0 ? copy.all : node.label }}
      </router-link>
    </div>
  </nav>
</template>
<script setup>
import { computed } from "vue";
import { useRankingNavigation } from "@/composables/useRankingNavigation";
import { ALL_SCOPE } from "@/utils/rankingNavigation";

const { tree, scope, locale, categoryLocation } = useRankingNavigation();
const labels = {
  "zh-CN": ["子分类范围", "全部"],
  "zh-TW": ["子分類範圍", "全部"],
  en: ["Subcategories", "All"],
  ja: ["サブカテゴリ", "すべて"],
  ko: ["하위 분류", "전체"],
};
const copy = computed(() => ({
  scope: (labels[locale.value] || labels.en)[0],
  all: (labels[locale.value] || labels.en)[1],
}));
const categoryChildren = (node) =>
  (node.children || []).filter((item) => item.kind === "category");
const pathTo = (nodes, id, path = []) => {
  for (const node of nodes) {
    if (node.kind !== "category") continue;
    const next = [...path, node];
    if (node.scope === id) return next;
    const found = pathTo(categoryChildren(node), id, next);
    if (found.length) return found;
  }
  return [];
};
const visibleNodes = computed(() => {
  if (scope.value === ALL_SCOPE) return [];
  const path = pathTo(tree.value, scope.value);
  const current = path.at(-1);
  if (!current) return [];
  const parent = categoryChildren(current).length ? current : path.at(-2) || current;
  return [parent, ...categoryChildren(parent)];
});
</script>
<style scoped>
.ranking-category-scope {
  display: flex;
  align-items: center;
  min-width: 0;
  max-width: 100%;
  font-size: 14px;
  padding-inline-start: 12px;
  border-inline-start: 1px solid color-mix(in srgb, currentColor 16%, transparent);
}
.ranking-category-scope__links {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
  max-width: 100%;
  overflow-x: auto;
  scrollbar-width: none;
}
.ranking-category-scope__links::-webkit-scrollbar {
  display: none;
}
.ranking-category-scope a {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: 7px 10px;
  min-height: 34px;
  box-sizing: border-box;
  color: inherit;
  opacity: 0.72;
  text-decoration: none;
  white-space: nowrap;
  border-radius: 4px;
  background: transparent;
  transition: opacity 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}
.ranking-category-scope a:hover {
  opacity: 1;
}
.ranking-category-scope a[aria-current="page"] {
  opacity: 1;
  color: var(--n-primary-color, #ea444d);
  background: transparent;
  font-weight: 650;
}
.ranking-category-scope a:focus-visible {
  outline: 2px solid var(--n-primary-color, #ea444d);
  outline-offset: -2px;
}
@media (max-width: 768px) {
  .ranking-category-scope {
    padding-inline-start: 0;
    border-inline-start: 0;
    width: 100%;
  }
  .ranking-category-scope__links {
    width: 100%;
  }
  .ranking-category-scope a {
    min-height: 40px;
    padding: 6px 10px;
    box-sizing: border-box;
  }
}
</style>
