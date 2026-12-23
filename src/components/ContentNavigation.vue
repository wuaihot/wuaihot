<template>
 <nav
  ref="root"
  class="content-navigation"
  :aria-label="copy.navigation"
  :style="themeStyle"
  @keydown.esc.prevent.stop="close(true)"
  @focusout="leaveFocus"
  @pointerdown.capture="markNavInteraction"
  @touchstart.capture="markNavInteraction"
>
  <router-link class="content-navigation__direct" :to="homeLocation" :aria-current="isHome ? 'page' : undefined">{{ copy.home }}</router-link>
  <template v-for="category in popular" :key="category.scope">
   <div
    v-if="categorySubmenus[category.slug]"
    class="content-navigation__disclosure"
    :class="{'is-secondary': ['entertainment','sports'].includes(category.slug)}"
    @mouseenter="scheduleOpen('cat-'+category.slug)"
    @mouseleave="scheduleClose"
   >
    <router-link
     class="content-navigation__trigger"
     :class="{'is-current': isCategoryGroupActive(category), 'is-open': active === 'cat-' + category.slug}"
     :to="cleanCategory(category.scope)"
     :aria-current="isCategoryDirectActive(category) ? 'page' : undefined"
     :aria-expanded="active === 'cat-' + category.slug"
     :aria-controls="'content-menu-cat-' + category.slug"
     @pointerdown="recordTriggerPointer($event)"
     @click="handleSubmenuTriggerClick($event, category)"
     @keydown.down.prevent="focusFirst('cat-' + category.slug)"
    ><span>{{ category.label }}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" /></svg></router-link>
    <div
     v-if="active === 'cat-' + category.slug"
     :id="'content-menu-cat-' + category.slug"
     class="content-navigation__panel content-navigation__panel--sub"
     @mouseenter="cancelTimers"
     @mouseleave="scheduleClose"
    >
     <router-link
      v-for="item in categorySubmenus[category.slug]"
      :key="item.id"
      :to="item.to"
      :aria-current="isSubmenuItemActive(item) ? 'page' : undefined"
      @click="close()"
     ><span>{{ item.label }}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m4.5 3 3 3-3 3" /></svg></router-link>
    </div>
   </div>
   <router-link
    v-else
    class="content-navigation__direct"
    :class="{'is-secondary': ['entertainment','sports'].includes(category.slug)}"
    :to="cleanCategory(category.scope)"
    :aria-current="route.path === cleanCategory(category.scope).path ? 'page' : undefined"
   >{{ category.label }}</router-link>
  </template>
  <div v-for="section in sections" :key="section.id" class="content-navigation__disclosure" @mouseenter="scheduleOpen(section.id)" @mouseleave="scheduleClose">
   <button type="button" :aria-expanded="active === section.id" :aria-controls="'content-menu-'+section.id" @click="toggle(section.id)" @keydown.down.prevent="focusFirst(section.id)">
    {{ section.label }}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4.5 3 3 3-3" /></svg>
   </button>
   <div v-if="active === section.id" :id="'content-menu-'+section.id" class="content-navigation__panel" :class="{ 'is-mega': section.id === 'more' }" @mouseenter="cancelTimers" @mouseleave="scheduleClose">
    <template v-if="section.id === 'more'">
     <div class="content-navigation__grid">
       <section v-for="category in moreCategories" :key="category.scope" class="content-navigation__category">
        <router-link class="content-navigation__main-link" :to="cleanCategory(category.scope)" @click="close()">{{ category.label }}<span aria-hidden="true">↗</span></router-link>
        <div class="content-navigation__children"><router-link v-for="child in category.children.filter(item=>item.kind === 'category')" :key="child.id" :to="cleanCategory(child.scope)" @click="close()">{{ child.label }}</router-link></div>
       </section>
       <section v-for="group in moreGroups" :key="group.id" class="content-navigation__category">
        <span class="content-navigation__group-title">{{ group.label }}</span>
        <div class="content-navigation__children"><router-link v-for="node in group.nodes" :key="node.id" :to="nodeLocation(node)" @click="close()">{{ node.label }}</router-link></div>
       </section>
      </div>
     </template>
    </div>
   </div>
  </nav>
</template>
<script setup>
import { computed, onMounted, onBeforeUnmount, nextTick, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { HOVER_MENU_OPEN_EVENT, announceHoverMenuOpen } from '@/utils/hoverMenu';
import { useThemeVars } from 'naive-ui';
import { mainStore } from '@/store';
import { getCategoryByRef } from '@/utils/categoryTree';
import { buildFixedLocalePath, buildHomePath } from '@/utils/locale';
import { ALL_SCOPE, buildRankingNavigationTree } from '@/utils/rankingNavigation';
import { useRankingNavigation } from '@/composables/useRankingNavigation';
const { locale, topicNodes, eventNodes, categoryLocation, nodeLocation } = useRankingNavigation();
const store = mainStore(), root = ref(null), active = ref(''), route = useRoute(), theme = useThemeVars();
let openTimer, closeTimer;
const viewportWidth = ref(typeof window === 'undefined' ? 1440 : window.innerWidth);
const updateViewport = () => { viewportWidth.value = window.innerWidth; };
const themeStyle = computed(()=>({'--menu-text':theme.value.textColor1,'--menu-muted':theme.value.textColor3,'--menu-bg':theme.value.cardColor,'--menu-border':theme.value.borderColor,'--menu-hover':theme.value.hoverColor,'--menu-primary':theme.value.primaryColor}));
const labels = {'zh-CN':['站点内容','首页','更多','专题','赛事','子菜单'],'zh-TW':['網站內容','首頁','更多','專題','賽事','子選單'],en:['Site content','Home','More','Topics','Events','submenu'],ja:['サイト内容','ホーム','その他','特集','大会','サブメニュー'],ko:['사이트 콘텐츠','홈','더 보기','주제','대회','하위 메뉴']};
const copy = computed(()=>{const a=labels[locale.value]||labels.en;return {navigation:a[0],home:a[1],more:a[2],topics:a[3],events:a[4],submenu:a[5]};});
const submenuLabels = {
  'zh-CN': { aiRank: 'AI热榜', aiTopic: '全网聚合看板', aiQuota: '额度重置监控', gamesRank: '游戏热榜', gameDeals: '游戏优惠专题', gta6: 'GTA 6 专题', entRank: '文娱热榜', chigua: '全网吃瓜雷达', techRank: '科技热榜', devRadar: '开源与开发者雷达', securityRadar: '安全与漏洞情报', financeRank: '财经热榜', financePulse: '财经快讯聚合' },
  'zh-TW': { aiRank: 'AI熱榜', aiTopic: '全網聚合看板', aiQuota: '額度重置監控', gamesRank: '遊戲熱榜', gameDeals: '遊戲優惠專題', gta6: 'GTA 6 專題', entRank: '文娛熱榜', chigua: '全網吃瓜雷達', techRank: '科技熱榜', devRadar: '開源與開發者雷達', securityRadar: '安全與漏洞情報', financeRank: '財經熱榜', financePulse: '財經快訊聚合' },
  en: { aiRank: 'AI Rankings', aiTopic: 'AI Live Board', aiQuota: 'Quota Reset Radar', gamesRank: 'Game Rankings', gameDeals: 'Game Deals', gta6: 'GTA 6 Hub', entRank: 'Entertainment', chigua: 'Entertainment Buzz', techRank: 'Tech Rankings', devRadar: 'Dev & OSS Radar', securityRadar: 'Security & CVE', financeRank: 'Finance Rankings', financePulse: 'Markets Pulse' },
  ja: { aiRank: 'AIランキング', aiTopic: 'AI総合ボード', aiQuota: 'クォータ監視', gamesRank: 'ゲームランキング', gameDeals: 'ゲームセール', gta6: 'GTA 6 特集', entRank: 'エンタメ', chigua: '話題レーダー', techRank: 'テックランキング', devRadar: '開発者・OSSレーダー', securityRadar: 'セキュリティ情報', financeRank: '金融ランキング', financePulse: '金融・市場パルス' },
  ko: { aiRank: 'AI 랭킹', aiTopic: 'AI 통합 보드', aiQuota: '할당량 모니터', gamesRank: '게임 랭킹', gameDeals: '게임 할인', gta6: 'GTA 6 허브', entRank: '엔터테인먼트', chigua: '화제 레이더', techRank: '테크 랭킹', devRadar: '개발자·OSS 레이더', securityRadar: '보안·취약점 레이더', financeRank: '금융 랭킹', financePulse: '금융·시장 펄스' },
};
// The site header only displays categories. Building platform and variant nodes
// here eagerly evaluates the full ranking tree on every direct page visit.
const categories = computed(() => buildRankingNavigationTree([], store.categories, locale.value)
  .filter(node => node.scope !== ALL_SCOPE)
  .map(node => ({ ...node, slug: getCategoryByRef(store.categories, node.scope)?.slug || '' })));
const popular = computed(()=>['ai','tech','finance','games','entertainment','sports'].map(slug=>categories.value.find(node=>node.slug === slug)).filter(Boolean));
const categorySubmenus = computed(()=>{
  const loc = locale.value;
  const sub = submenuLabels[loc] || submenuLabels.en;
  return {
    ai: [
      { id: 'ai-rank', label: sub.aiRank, to: { path: buildFixedLocalePath(loc, '/category/ai') }, prefixes: ['/category/ai'] },
      { id: 'ai-topic', label: sub.aiTopic, to: { path: buildFixedLocalePath(loc, '/topic/ai') }, prefixes: ['/topic/ai'] },
      { id: 'ai-quota', label: sub.aiQuota, to: { path: buildFixedLocalePath(loc, '/ai-quota-radar') }, prefixes: ['/ai-quota-radar'] },
    ],
    games: [
      { id: 'games-rank', label: sub.gamesRank, to: { path: buildFixedLocalePath(loc, '/category/games') }, prefixes: ['/category/games'] },
      { id: 'game-deals', label: sub.gameDeals, to: { path: buildFixedLocalePath(loc, '/topic/game-deals') }, prefixes: ['/topic/game-deals'] },
      { id: 'gta6-radar', label: sub.gta6, to: { path: buildFixedLocalePath(loc, '/gta6') }, prefixes: ['/gta6'] },
    ],
    tech: [
      { id: 'tech-rank', label: sub.techRank, to: { path: buildFixedLocalePath(loc, '/category/tech') }, prefixes: ['/category/tech'] },
      { id: 'dev-radar', label: sub.devRadar, to: { path: buildFixedLocalePath(loc, '/topic/dev-radar') }, prefixes: ['/topic/dev-radar'] },
      { id: 'security-radar', label: sub.securityRadar, to: { path: buildFixedLocalePath(loc, '/topic/security-radar') }, prefixes: ['/topic/security-radar'] },
    ],
    finance: [
      { id: 'finance-rank', label: sub.financeRank, to: { path: buildFixedLocalePath(loc, '/category/finance') }, prefixes: ['/category/finance'] },
      { id: 'finance-pulse', label: sub.financePulse, to: { path: buildFixedLocalePath(loc, '/topic/finance-pulse') }, prefixes: ['/topic/finance-pulse'] },
    ],
    entertainment: [
      { id: 'ent-rank', label: sub.entRank, to: { path: buildFixedLocalePath(loc, '/category/entertainment') }, prefixes: ['/category/entertainment'] },
      { id: 'chigua-topic', label: sub.chigua, to: { path: buildFixedLocalePath(loc, '/topic/chigua') }, prefixes: ['/topic/chigua'] },
    ],
  };
});
const isSubmenuItemActive = item => {
  const path = route.path;
  return path === item.to.path || item.prefixes.some(prefix => path === buildFixedLocalePath(locale.value, prefix) || path.startsWith(buildFixedLocalePath(locale.value, prefix) + '/'));
};
const isCategoryDirectActive = category => route.path === cleanCategory(category.scope).path;
const isCategoryGroupActive = category => isCategoryDirectActive(category) || (categorySubmenus.value[category.slug] || []).some(isSubmenuItemActive);
const moreCategories = computed(()=>categories.value.filter(category=>!popular.value.some(item=>item.scope===category.scope) || (viewportWidth.value<=1200 && ['entertainment','sports'].includes(category.slug))));
const moreGroups = computed(()=>[{id:'topics',label:copy.value.topics,nodes:topicNodes.value},{id:'events',label:copy.value.events,nodes:eventNodes.value}].filter(group=>group.nodes.length));
const homeLocation = computed(()=>buildHomePath(locale.value));
const isHome = computed(()=>route.path === homeLocation.value);
const cleanCategory = scope=>({path:categoryLocation(scope).path});
const sections = computed(()=>[{id:'more',label:copy.value.more}]);
const cancelTimers = ()=>{clearTimeout(openTimer);clearTimeout(closeTimer);};
const open = id=>{cancelTimers();active.value=id;announceHoverMenuOpen('content:'+id);};
const scheduleOpen = id=>{if(!window.matchMedia('(hover:hover) and (pointer:fine)').matches)return;cancelTimers();openTimer=setTimeout(()=>open(id),160);};
const scheduleClose = ()=>{cancelTimers();closeTimer=setTimeout(()=>{if(!root.value?.contains(document.activeElement))active.value='';},200);};
const toggle = id=>{if(active.value===id)close();else open(id);};
const close = (focus=false)=>{cancelTimers();const trigger=focus?root.value?.querySelector('[aria-expanded="true"]'):null;active.value='';trigger?.focus();};
const focusFirst = async id=>{open(id);await nextTick();root.value?.querySelector('#content-menu-'+id+' a')?.focus();};
let lastTriggerPointerType = '';
let navInteracting = false;
let navInteractTimer;
let navBlurTimer;

const clearNavFocusTimers = () => {
  clearTimeout(navInteractTimer);
  navInteractTimer = undefined;
  clearTimeout(navBlurTimer);
  navBlurTimer = undefined;
};

const markNavInteraction = () => {
  navInteracting = true;
  clearTimeout(navInteractTimer);
  clearTimeout(navBlurTimer);
  navBlurTimer = undefined;
  navInteractTimer = setTimeout(() => {
    navInteracting = false;
  }, 450);
};

const recordTriggerPointer = (event) => {
  lastTriggerPointerType = String(event?.pointerType || '');
  markNavInteraction();
};

const isCoarsePointerInteraction = (event) => {
  if (event?.pointerType === 'touch' || event?.pointerType === 'pen') return true;
  if (lastTriggerPointerType === 'touch' || lastTriggerPointerType === 'pen') return true;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return !window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  }
  return false;
};

const handleSubmenuTriggerClick = (event, category) => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    lastTriggerPointerType = '';
    return;
  }
  const menuId = 'cat-' + category.slug;
  if (isCoarsePointerInteraction(event) && active.value !== menuId) {
    event.preventDefault();
    event.stopPropagation();
    open(menuId);
    lastTriggerPointerType = '';
    return;
  }
  lastTriggerPointerType = '';
  close();
};

const leaveFocus = event=>{
  if(root.value?.contains(event.relatedTarget))return;
  if(navInteracting)return;
  if(event.relatedTarget){close();return;}
  clearTimeout(navBlurTimer);
  navBlurTimer=setTimeout(()=>{
    if(navInteracting)return;
    const activeEl=typeof document!=='undefined'?document.activeElement:null;
    if(!root.value?.contains(activeEl))close();
  },180);
};
const outside = event=>{if(!root.value?.contains(event.target))close();};
const foreignMenu = event=>{if(event.detail?.id !== 'content:'+active.value)close();};
watch(()=>route.path,()=>close());
onMounted(()=>{window.addEventListener('resize',updateViewport);document.addEventListener('pointerdown',outside);window.addEventListener(HOVER_MENU_OPEN_EVENT,foreignMenu);});
onBeforeUnmount(()=>{cancelTimers();clearNavFocusTimers();window.removeEventListener('resize',updateViewport);document.removeEventListener('pointerdown',outside);window.removeEventListener(HOVER_MENU_OPEN_EVENT,foreignMenu);});
</script>
<style scoped>
.content-navigation { width:100%; display:flex; align-items:center; justify-content:center; gap:2px; color:var(--menu-text); font-size:15px; min-width:0; }
.content-navigation__direct,.content-navigation__trigger,.content-navigation button { display:inline-flex; align-items:center; justify-content:center; gap:5px; min-height:40px; padding:0 12px; border:0; border-radius:5px; background:transparent; color:inherit; text-decoration:none; font:inherit; white-space:nowrap; cursor:pointer; }
.content-navigation__trigger svg,.content-navigation button svg,.content-navigation__panel>a svg { width:12px; height:12px; flex:0 0 12px; fill:none; stroke:currentColor; stroke-width:1.5; stroke-linecap:round; stroke-linejoin:round; }
.content-navigation__trigger svg,.content-navigation button svg { transition:transform .15s ease; }
.content-navigation__trigger.is-open svg,.content-navigation button[aria-expanded=true] svg { transform:rotate(180deg); }
.content-navigation button[aria-expanded=true],.content-navigation__trigger.is-current,.content-navigation__trigger.is-open,.content-navigation a[aria-current=page] { color:var(--menu-primary); background:var(--menu-hover); }
.content-navigation__disclosure { position:relative; }
.content-navigation__panel { position:absolute; top:calc(100% + 6px); right:0; z-index:1300; display:grid; gap:2px; min-width:160px; max-height:calc(100dvh - 100px); overflow:auto; padding:6px; border:1px solid var(--menu-border); border-radius:10px; background:var(--menu-bg); box-shadow:0 12px 32px rgba(0,0,0,.12),0 2px 6px rgba(0,0,0,.06); animation:menu-pop .14s ease-out; }
.content-navigation__panel--sub { left:0; right:auto; min-width:154px; }
.content-navigation__panel>a { display:flex; align-items:center; justify-content:space-between; gap:12px; min-height:34px; padding:0 10px; border-radius:6px; color:inherit; text-decoration:none; font-size:14px; }.content-navigation__panel>a:hover { background:var(--menu-hover); }.content-navigation__panel>a svg { opacity:.45; transition:transform .12s ease,opacity .12s ease; }.content-navigation__panel>a:hover svg { opacity:1; transform:translateX(2px); }
.content-navigation__panel.is-mega { position:fixed; top:calc(var(--site-header-height,64px) + 2px); left:50%; right:auto; transform:translateX(-50%); width:max-content; max-width:calc(100vw - 48px); min-width:0; padding:14px 16px 12px; box-sizing:border-box; border-radius:12px; animation:mega-pop .16s ease-out; }
.content-navigation__grid { display:grid; grid-auto-flow:column; grid-auto-columns:max-content; gap:4px 20px; }
.content-navigation__category { min-width:0; }
.content-navigation__main-link,.content-navigation__group-title { display:flex; justify-content:space-between; align-items:center; min-height:32px; padding:0 8px; margin-bottom:4px; border-radius:6px; color:var(--menu-text); text-decoration:none; font-weight:650; font-size:14px; background:var(--menu-hover); }
.content-navigation__main-link span { color:var(--menu-muted); font-size:12px; opacity:.6; transition:transform .12s ease,opacity .12s ease; }.content-navigation__main-link:hover span { opacity:1; transform:translate(1px,-1px); }.content-navigation__children { display:grid; gap:1px; }
.content-navigation__children a { display:flex; align-items:center; min-height:30px; padding:2px 8px; padding-right:12px; border-radius:6px; color:var(--menu-muted); text-decoration:none; line-height:1.4; font-size:13px; }.content-navigation__children a:hover { background:var(--menu-hover); color:var(--menu-primary); }
@keyframes menu-pop { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:none; } }
@keyframes mega-pop { from { opacity:0; transform:translate(-50%,-4px); } to { opacity:1; transform:translate(-50%,0); } }
@media(prefers-reduced-motion:reduce) { .content-navigation__panel,.content-navigation__panel.is-mega { animation:none; } .content-navigation__trigger svg,.content-navigation button svg { transition:none; } }
.content-navigation :is(a,button):hover { color:var(--menu-primary); }.content-navigation :is(button,.content-navigation__direct,.content-navigation__trigger):hover { background:var(--menu-hover); }
.content-navigation :is(a,button):focus-visible { outline:2px solid var(--menu-primary); outline-offset:2px; }
@media(max-width:1200px) {
 .content-navigation__direct.is-secondary,.content-navigation__disclosure.is-secondary { display:none; }
 .content-navigation__grid { grid-auto-flow:row; grid-auto-columns:auto; grid-template-columns:repeat(4,minmax(max-content,1fr)); gap:14px 20px; }
}
@media(max-width:768px) {
 .content-navigation { overflow-x:auto; scrollbar-width:none; justify-content:flex-start; gap:0; font-size:14px; }.content-navigation__direct,.content-navigation__trigger,.content-navigation button { padding-inline:9px; min-height:44px; }
 .content-navigation__panel,.content-navigation__panel.is-mega { animation:menu-pop .14s ease-out; position:fixed; top:var(--site-header-height,96px); left:10px; right:10px; width:auto; transform:none; max-height:calc(100dvh - var(--site-header-height,96px) - 16px); }
 .content-navigation__panel.is-mega { padding:14px; }
 .content-navigation__grid { grid-auto-flow:row; grid-auto-columns:auto; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px 14px; }.content-navigation__children a { min-height:44px; display:flex; align-items:center; }
}
</style>
