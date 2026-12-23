<template>
  <div ref="readerRoot" class="ranking-quick-reader" :class="{ 'is-mobile-card-feed': mobileFeedMode === 'cards' }">
    <div class="ranking-quick-reader__tools">
      <strong id="ranking-quick-title">{{ copy.preview }}</strong>
      <div class="ranking-quick-reader__mode-switch" role="group" :aria-label="copy.viewMode">
        <button type="button" :class="{ active: mobileFeedMode === 'cards' }" @click="mobileFeedMode = 'cards'">{{ copy.cardFeed }}</button>
        <button type="button" :class="{ active: mobileFeedMode === 'list' }" @click="mobileFeedMode = 'list'">{{ copy.compactList }}</button>
      </div>
      <button type="button" class="ranking-quick-reader__close" :aria-label="copy.close" @click="emit('close')">×</button>
      <a class="ranking-quick-reader__full" :href="fullHref" @click="openFull">{{ copy.full }} ↗</a>
    </div>
    <label class="ranking-quick-reader__search">
      <span class="sr-only">{{ copy.search }}</span>
      <input type="search" :aria-label="copy.search" :placeholder="copy.search" :value="query" @input="updateQuery($event.target.value)" />
    </label>
    <List />
  </div>
</template>
<script setup>
import { computed, provide, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import List from "@/views/List.vue";
import { RANKING_READER_CONTEXT } from "@/composables/useRankingReaderContext";
import { createRankingPreviewContext } from "@/utils/rankingPreviewContext";
const props = defineProps({ target: { type: Object, required: true } });
const emit = defineEmits(["close"]);
const actualRouter = useRouter();
const isMobileViewport = typeof window !== "undefined" && window.innerWidth <= 680;
const initialTarget = isMobileViewport && props.target && typeof props.target === "object" && !props.target.query?.size
  ? { ...props.target, query: { ...(props.target.query || {}), size: "50" } }
  : props.target;
const context = createRankingPreviewContext(actualRouter, initialTarget);
provide(RANKING_READER_CONTEXT, context);
const readerRoot = ref(null);
const mobileFeedMode = ref("cards");
watch(() => context.route.fullPath, () => {
  readerRoot.value?.closest(".n-scrollbar-container")?.scrollTo({ top:0, behavior:"instant" });
}, { flush:"post" });
const { locale } = useI18n({ useScope: "global" });
const copy = computed(() => ({
  "zh-CN": { preview:"榜单浏览", full:"独立页", close:"关闭预览", search:"搜索此榜单", viewMode:"浏览样式", cardFeed:"信息流", compactList:"列表" },
  "zh-TW": { preview:"榜單瀏覽", full:"獨立頁", close:"關閉預覽", search:"搜尋此榜單", viewMode:"瀏覽樣式", cardFeed:"資訊流", compactList:"列表" },
  en: { preview:"Ranking view", full:"Full page", close:"Close preview", search:"Search this ranking", viewMode:"View mode", cardFeed:"Feed", compactList:"List" },
  ja: { preview:"ランキング", full:"詳細ページ", close:"閉じる", search:"ランキング内検索", viewMode:"表示切替", cardFeed:"フィード", compactList:"リスト" },
  ko: { preview:"랭킹 보기", full:"전체 페이지", close:"닫기", search:"랭킹 검색", viewMode:"보기 방식", cardFeed:"피드", compactList:"목록" },
})[locale.value] || { preview:"Ranking view", full:"Full page", close:"Close preview", search:"Search this ranking", viewMode:"View mode", cardFeed:"Feed", compactList:"List" });
const fullHref = computed(() => {
  const cleanQuery = { ...context.route.query };
  if (cleanQuery.size === "50" && isMobileViewport) delete cleanQuery.size;
  return actualRouter.resolve({ path:context.route.path, query:cleanQuery }).href;
});
const query = computed(() => String(context.route.query.q || ""));
const updateQuery = value => {
  const next = { ...context.route.query };
  if (value.trim()) next.q = value; else delete next.q;
  delete next.page;
  context.router.replace({ path:context.route.path, query:next });
};
const openFull = event => {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  emit("close");
  const cleanQuery = { ...context.route.query };
  if (cleanQuery.size === "50" && isMobileViewport) delete cleanQuery.size;
  actualRouter.push({ path:context.route.path, query:cleanQuery });
};
</script>
<style scoped>
.ranking-quick-reader { min-width:0; padding:0 18px 24px; }
.ranking-quick-reader__tools { display:flex; align-items:center; gap:10px; min-height:56px; position:sticky; top:0; z-index:4; background:var(--n-color); border-bottom:1px solid var(--n-border-color); }
.ranking-quick-reader__tools strong { flex:1; font-weight:600; font-size:14px; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ranking-quick-reader__mode-switch { display:none; align-items:center; padding:2px; border-radius:999px; background:var(--n-action-color); gap:2px; flex-shrink:0; }
.ranking-quick-reader__mode-switch button { border:0; background:transparent; color:var(--n-text-color-3); font:inherit; font-size:12px; padding:4px 10px; border-radius:999px; cursor:pointer; }
.ranking-quick-reader__mode-switch button.active { background:var(--n-color); color:var(--n-text-color); font-weight:600; box-shadow:0 1px 2px rgba(0,0,0,0.08); }
.ranking-quick-reader__full { order:1; color:inherit; font-size:13px; text-decoration:none; min-height:44px; display:flex; align-items:center; white-space:nowrap; }
.ranking-quick-reader__close { order:2; display:grid; place-items:center; width:44px; height:44px; border:0; border-radius:5px; background:transparent; color:inherit; cursor:pointer; font-size:24px; }
.ranking-quick-reader__close:hover { background:var(--n-action-color); }
.ranking-quick-reader__search { display:block; margin:12px 0; }
.ranking-quick-reader__search input { width:100%; height:38px; box-sizing:border-box; border:1px solid var(--n-border-color); border-radius:5px; color:inherit; background:transparent; padding:0 10px; font:inherit; }
.ranking-quick-reader :deep(.category-stream__main) { max-width:none; }
.ranking-quick-reader :deep(.category-stream__context) { border-radius:0; border:0; padding:8px 0 12px; margin:0; }
.ranking-quick-reader :deep(.list .card) { background:transparent; border:0; }
.ranking-quick-reader :deep(.list .n-card-header) { padding:12px 0; }
.ranking-quick-reader :deep(.list .n-card__content) { padding:0; }
.sr-only { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; }
@media(max-width:680px) {
  .ranking-quick-reader { padding:0 12px 24px; }
  .ranking-quick-reader__mode-switch { display:inline-flex; }
  .ranking-quick-reader__search input { height:44px; }
  .ranking-quick-reader.is-mobile-card-feed :deep(.category-stream__list) {
    display:grid;
    gap:12px;
    border:0;
    background:transparent;
    overflow:visible;
  }
  .ranking-quick-reader.is-mobile-card-feed :deep(.category-stream__row) {
    display:flex !important;
    flex-direction:column;
    align-items:stretch !important;
    gap:10px !important;
    padding:14px !important;
    min-height:0 !important;
    border:1px solid var(--category-stream-border, var(--n-border-color)) !important;
    border-radius:14px !important;
    background:var(--category-stream-panel, var(--n-color));
    box-shadow:0 2px 8px rgba(0, 0, 0, 0.04);
  }
  .ranking-quick-reader.is-mobile-card-feed :deep(.category-stream__rank) {
    align-self:flex-start !important;
    min-width:26px;
    height:22px;
    padding:0 8px;
    border-radius:999px;
    background:var(--n-action-color);
    font-size:12px !important;
    line-height:22px !important;
    display:inline-flex;
    align-items:center;
    justify-content:center;
  }
  .ranking-quick-reader.is-mobile-card-feed :deep(.category-stream__media) {
    order:2;
    width:100% !important;
    max-width:100% !important;
    height:auto !important;
    max-height:210px !important;
    border-radius:10px !important;
    overflow:hidden !important;
    background:var(--n-action-color) !important;
  }
  .ranking-quick-reader.is-mobile-card-feed :deep(.category-stream__media img) {
    width:100% !important;
    height:auto !important;
    max-height:210px !important;
    object-fit:cover !important;
    border-radius:10px !important;
  }
  .ranking-quick-reader.is-mobile-card-feed :deep(.category-stream__content-wrap) {
    order:1;
    width:100%;
  }
  .ranking-quick-reader.is-mobile-card-feed :deep(.category-stream__title) {
    white-space:normal !important;
    display:-webkit-box;
    -webkit-box-orient:vertical;
    -webkit-line-clamp:3;
    font-size:16px !important;
    line-height:1.45 !important;
  }
  .ranking-quick-reader.is-mobile-card-feed :deep(.category-stream__desc) {
    -webkit-line-clamp:3 !important;
    font-size:13px !important;
    line-height:1.55 !important;
    margin-top:6px !important;
  }
  .ranking-quick-reader.is-mobile-card-feed :deep(.category-stream__meta) {
    margin-top:8px !important;
    font-size:12px !important;
  }
}
</style>
