<template>
 <n-card :bordered="false" class="app-header unified-header" content-style="padding:0" @mouseenter="emit('mouseenter',$event)" @mouseleave="emit('mouseleave',$event)" @click="emit('click',$event)">
  <section class="header-layout">
   <div class="header-brand">
    <button v-if="showRankingNavigation" type="button" class="navigation-toggle" :aria-label="navigationButtonLabel" :aria-expanded="navigationOpen" aria-controls="ranking-navigation-panel" @click="emit('open-navigation')"><UiGlyph name="menu" /></button>
    <router-link class="logo" :to="buildHomePath(locale)" :aria-label="t('common.siteName')"><img :src="siteLogoUrl" alt="" /><span class="logo__text"><strong>{{ t("common.siteName") }}</strong><small>{{ t("common.siteTagline") }}</small></span></router-link>
   </div>
   <ContentNavigation />
   <div class="header-tools">
    <GlobalSearch />
    <QuickSettings :show-refresh="showRefresh" :countdown="store.autoRefreshEnabled ? countdownText : ''" :can-refresh-now="canManualRefresh" @refresh-now="manualRefresh" @open-settings="emit('open-settings')" @open-hotboard-manager="emit('open-hotboard-manager',$event)" />
    <a
      class="header-github-link header-tip"
      href="https://github.com/wuaihot/wuaihot"
      target="_blank"
      rel="noopener noreferrer"
      :aria-label="githubRepoLabel"
      :data-tip="githubRepoLabel"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 .5C5.37.5 0 5.87 0 12.5c0 5.3 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.295 24 17.795 24 12.5 24 5.87 18.63.5 12 .5Z" />
      </svg>
    </a>
   </div>
  </section>
 </n-card>
</template>
<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from "vue";
import UiGlyph from "@/components/ui/UiGlyph.vue";
import ContentNavigation from "@/components/ContentNavigation.vue";
import GlobalSearch from "@/components/GlobalSearch.vue";
import QuickSettings from "@/components/QuickSettings.vue";
import { getCurrentTime } from "@/utils/getTime.js";
import { getPublicAssetUrl } from "@/utils/publicAssets";
import { requestDataRefresh } from "@/utils/dataRefresh";
import { mainStore } from "@/store";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { buildHomePath, getLocaleFromRoute } from "@/utils/locale";
defineProps({ navigationOpen: Boolean, showRankingNavigation: Boolean });
const emit = defineEmits(["open-navigation","mouseenter","mouseleave","click","open-settings","open-hotboard-manager"]);
const router = useRouter();
const store = mainStore();
const { t, locale } = useI18n({ useScope:"global" });
const navigationButtonLabel = computed(()=>({'zh-CN':'切换榜单','zh-TW':'切換榜單',en:'Switch ranking',ja:'ランキングを切替',ko:'랭킹 전환'})[locale.value]||'Switch ranking');
const githubRepoLabel = computed(()=>({'zh-CN':'GitHub 开源仓库','zh-TW':'GitHub 開源倉庫',en:'GitHub Repository',ja:'GitHub リポジトリ',ko:'GitHub 저장소'})[locale.value]||'GitHub Repository');
const siteLogoUrl = getPublicAssetUrl("/ico/wuaihot.svg");
const timeInterval = ref(null), showRefresh = ref(false), countdownText = ref(""), countdownTimer = ref(null);
const isSettingPage = computed(()=>["setting","setting-locale"].includes(router.currentRoute.value?.name));
const isRefreshEnabledRoute = name=>["home","home-locale","category","category-locale","list","list-locale","list-legacy","wool-topic","wool-topic-locale","game-deals-topic","game-deals-topic-locale","finance-pulse-topic","finance-pulse-topic-locale","dev-radar-topic","dev-radar-topic-locale","security-radar-topic","security-radar-topic-locale","global-news-topic","global-news-topic-locale","chigua-topic","chigua-topic-locale","ai-topic","ai-topic-locale","ai-quota-radar","ai-quota-radar-locale","ai-quota-radar-vendor","ai-quota-radar-vendor-locale","gta6-radar","gta6-radar-locale","gta6-radar-section","gta6-radar-section-locale","event","event-locale","setting","setting-locale"].includes(name);
const canManualRefresh = computed(()=>showRefresh.value && !isSettingPage.value);
const manualRefresh = () => {
  if (!canManualRefresh.value) return;
  requestDataRefresh({ reason: "manual", force: true });
};

const formatCountdown = (remainMs) => {
  const totalSeconds = Math.max(Math.floor(remainMs / 1000), 0);
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const separator = locale.value === "en" ? " " : "";
  return [
    `${h}${t("header.hour")}`,
    `${m}${t("header.minute")}`,
    `${s}${t("header.second")}`,
  ].join(separator);
};

const normalizeRemainingMs = (value) => {
  if (value === null || typeof value === "undefined" || value === "") {
    return null;
  }
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

const getSyncedAutoRefreshRemainingMs = () =>
  normalizeRemainingMs(store.autoRefreshRemainingMs) ??
  normalizeRemainingMs(window.$autoRefreshRemainingMs);

const updateCountdown = () => {
  if (typeof window === "undefined" || !store.autoRefreshEnabled) {
    countdownText.value = "";
    return;
  }
  if (store.autoRefreshRoutePaused || window.$autoRefreshPausedByRoute) {
    const remainingMs = getSyncedAutoRefreshRemainingMs();
    countdownText.value =
      Number.isFinite(remainingMs) && remainingMs >= 0
        ? formatCountdown(remainingMs)
        : "";
    return;
  }
  if (store.autoRefreshPaused) {
    countdownText.value = "";
    return;
  }
  const syncedRemainingMs = getSyncedAutoRefreshRemainingMs();
  if (syncedRemainingMs !== null) {
    countdownText.value = formatCountdown(syncedRemainingMs);
    return;
  }
  const target = window.$nextAutoRefreshAt;
  const intervalSeconds = Number(store.autoRefreshInterval);
  if (!target && intervalSeconds > 0) {
    window.$nextAutoRefreshAt = Date.now() + intervalSeconds * 1000;
  }
  const nextTime = window.$nextAutoRefreshAt;
  if (!nextTime) {
    countdownText.value = "";
    return;
  }
  const remain = nextTime - Date.now();
  if (remain <= 0) {
    countdownText.value = t("header.refreshInProgress");
    return;
  }
  countdownText.value = formatCountdown(remain);
};

const setupCountdown = () => {
  clearInterval(countdownTimer.value);
  if (typeof window === "undefined") return;
  countdownTimer.value = setInterval(updateCountdown, 1000);
  updateCountdown();
};

watch(
  () => [
    store.autoRefreshEnabled,
    store.autoRefreshPaused,
    store.autoRefreshRoutePaused,
    store.autoRefreshRemainingMs,
    store.autoRefreshInterval,
    router.currentRoute.value?.name,
    locale.value,
  ],
  () => {
    setupCountdown();
  },
  { immediate: true },
);

// 监听路由参数变化
watch(
  () => router.currentRoute.value,
  (val) => {
    locale.value = getLocaleFromRoute(val);
    showRefresh.value = isRefreshEnabledRoute(val?.name);
  },
  { immediate: true },
);

onMounted(()=>{
 window.$timeInterval = timeInterval.value = setInterval(()=>{store.timeData=getCurrentTime();},1000);
 locale.value=getLocaleFromRoute(router.currentRoute.value);
 showRefresh.value=isRefreshEnabledRoute(router.currentRoute.value?.name);
 setupCountdown();
});
onBeforeUnmount(()=>{clearInterval(timeInterval.value);clearInterval(countdownTimer.value);});
</script>
<style lang="scss" scoped>
.app-header { position:relative; z-index:1200; border-bottom:1px solid var(--n-border-color); background:var(--n-color); padding:0 var(--site-gutter,5vw); }
.header-layout { display:grid; grid-template-columns:auto minmax(0,1fr) auto; align-items:center; gap:16px; max-width: var(--site-container-width, 1400px); margin:auto; min-height:64px; }
.header-brand { display:flex; align-items:center; gap:9px; min-width:0; width:auto; flex-shrink:0; }
.logo { display:flex; align-items:center; gap:9px; color:inherit; text-decoration:none; white-space:nowrap; }.logo img { display:block; width:42px; height:42px; }.logo__text { display:grid; gap:2px; min-width:0; line-height:1.15; }.logo strong { font-size:19px; font-weight:700; }.logo small { max-width:170px; overflow:hidden; text-overflow:ellipsis; color:var(--n-text-color-3); font-size:11px; font-weight:500; letter-spacing:.04em; }
.navigation-toggle { display:grid; place-items:center; width:32px; height:40px; border:0; padding:0; background:transparent; color:inherit; cursor:pointer; }.navigation-toggle .ui-glyph { width:18px; height:18px; }
.header-tools { display:flex; align-items:center; justify-content:flex-end; gap:8px; min-width:0; }
.header-tools :deep(.header-control-btn) { width:36px; height:36px; padding:0; border-radius:6px; }
.header-github-link { position:relative; box-sizing:border-box; display:grid; place-items:center; width:36px; height:36px; border:1px solid var(--n-border-color); border-radius:6px; color:var(--n-text-color-1); text-decoration:none; flex-shrink:0; transition:background-color .15s ease; }
.header-github-link svg { display:block; width:18px; height:18px; fill:currentColor; }
.header-github-link:hover { background:var(--n-hover-color); }
.header-github-link:focus-visible { outline:2px solid var(--n-primary-color); outline-offset:2px; }
.navigation-toggle:focus-visible,.logo:focus-visible { outline:2px solid var(--n-primary-color); outline-offset:2px; }
.header-tip { position:relative; }
.header-tip::after { content:attr(data-tip); position:absolute; top:calc(100% + 8px); right:0; z-index:1400; padding:4px 8px; border-radius:6px; background:#1f2328; color:#fff; font-size:12px; line-height:1.4; white-space:nowrap; pointer-events:none; opacity:0; transition:opacity .12s ease; }
.header-tip:is(:hover,:focus-visible)::after { opacity:1; transition-delay:.35s; }
@media(hover:none) { .header-tip::after { display:none; } }
@media(max-width:1100px) { .header-layout { gap:12px; }.logo__text { display:none; } }
@media(max-width:768px) {
 .app-header { padding-inline:10px; }.header-layout { grid-template-columns:auto minmax(0,1fr); gap:0 8px; min-height:86px; padding-top:4px; }
 .header-brand { grid-column:1; grid-row:1; gap:3px; }.header-tools { grid-column:2; grid-row:1; gap:4px; }.header-tools :deep(.header-control-btn),.header-github-link { width:34px; height:36px; touch-action:manipulation; }
 .header-layout :deep(.content-navigation) { grid-column:1/-1; grid-row:2; width:100%; justify-content:flex-start; -webkit-overflow-scrolling:touch; scroll-snap-type:x proximity; }
 .logo img { width:34px; height:34px; }
}
@media(max-width:480px) {
 .header-github-link { display:none; }
}
</style>
