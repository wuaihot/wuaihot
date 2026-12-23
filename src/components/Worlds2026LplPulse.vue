<template>
  <section class="wlpl" :aria-label="copy.heading">
    <header class="wlpl-head">
      <div class="wlpl-heading">
        <strong>{{ copy.heading }}</strong>
        <small v-if="snapshot?.sourceUpdatedAt">{{ copy.sourceTime }} {{ dateLabel(snapshot.sourceUpdatedAt) }}</small>
        <small v-else>{{ copy.source }}</small>
      </div>
      <a :href="snapshot?.sourceUrl || officialUrl" target="_blank" rel="nofollow noopener noreferrer">
        {{ copy.official }} <span aria-hidden="true">↗</span>
      </a>
    </header>
    <p v-if="!snapshot" class="wlpl-note" role="status">{{ loading ? copy.loading : copy.unavailable }}</p>
    <template v-else>
      <p v-if="error" class="wlpl-note" role="status">{{ copy.refreshFailed }}</p>
      <p v-if="snapshot.stale || outdated" class="wlpl-note" role="status">{{ copy.stale }}</p>
      <ul v-if="visibleMatches.length" class="wlpl-list">
        <li v-for="match in visibleMatches" :key="match.id">
          <span class="wlpl-match">
            <small>{{ dateLabel(match.startsAt) }} · {{ match.stage }}</small>
            <strong>{{ match.teamA }} <span aria-hidden="true">–</span> {{ match.teamB }}</strong>
          </span>
          <span class="wlpl-score" :data-status="match.status">
            {{ match.status==='completed' ? match.scoreA+' : '+match.scoreB
               : match.status==='live' ? copy.live : copy.upcoming }}
          </span>
          <span class="wlpl-actions">
            <a v-if="match.liveUrl" :href="match.liveUrl" target="_blank" rel="nofollow noopener noreferrer">{{ copy.watch }}</a>
            <a v-if="match.dataUrl" :href="match.dataUrl" target="_blank" rel="nofollow noopener noreferrer">{{ copy.data }}</a>
            <a v-if="match.replayUrl" :href="match.replayUrl" target="_blank" rel="nofollow noopener noreferrer">{{ copy.replay }}</a>
            <small v-else-if="match.status==='completed' && !match.bilibiliReplayUrl">{{ copy.pendingReplay }}</small>
            <a v-if="match.bilibiliReplayUrl" :href="match.bilibiliReplayUrl"
               :title="copy.bilibiliReplay"
               target="_blank" rel="nofollow noopener noreferrer">{{ copy.bilibiliReplay }}</a>
          </span>
        </li>
      </ul>
      <p class="wlpl-note">{{ copy.explain }}</p>
    </template>
  </section>
</template>
<script setup>
import {computed,onMounted,onBeforeUnmount,ref} from 'vue';
import {LPL_WORLDS_2026_PAGE,isLplWorlds2026Outdated} from '@/utils/worldsLplSchedule.mjs';
import {verifiedWorlds2026BilibiliReplayFromLpl} from '@/utils/worlds2026VerifiedReplays.js';
const props=defineProps({locale:{type:String,default:'zh-CN'}});
const officialUrl=LPL_WORLDS_2026_PAGE;
const snapshot=ref(null),loading=ref(false),error=ref(false),currentTime=ref(Date.now());
let controller=null,timer=null;
const translations={
  'zh-CN':{heading:'LPL 官方赛况补充',source:'LPL 赛事官网',sourceTime:'来源更新',official:'完整赛程',loading:'读取 LPL 赛况…',unavailable:'官方补充赛况暂不可读，可前往 LPL 查看。',stale:'上游更新时间较早，以下不代表即时比分。',refreshFailed:'本次更新失败，继续显示上次核验的赛况；请以赛事官网为准。',live:'进行中',upcoming:'待赛',watch:'直播',data:'详细数据',replay:'LPL回放',bilibiliReplay:'B站官方回放',pendingReplay:'回放待更新',explain:'独立 LPL 数据源仅作交叉核验；主赛程以 LoL Esports 为准。录像仅链接经逐场确认的官方平台页面。'},
  'zh-TW':{heading:'LPL 官方賽況補充',source:'LPL 賽事官網',sourceTime:'來源更新',official:'完整賽程',loading:'讀取賽況…',unavailable:'暫時無法讀取，可前往 LPL 查看。',stale:'資料來源更新較早，不代表即時比分。',refreshFailed:'本次更新失敗，繼續顯示上次核實的賽況；請以賽事官網為準。',live:'進行中',upcoming:'待賽',watch:'直播',data:'詳細資料',replay:'LPL回放',bilibiliReplay:'B站官方回放',pendingReplay:'回放待更新',explain:'LPL 僅供交叉核對，主要賽程以 LoL Esports 為準。官方影片經場次核驗才顯示外鏈。'},
  en:{heading:'LPL official match cross-check',source:'LPL Esports',sourceTime:'Source updated',official:'Full schedule',loading:'Reading LPL scoreboard…',unavailable:'The supplementary LPL scoreboard is unavailable.',stale:'Source data is older; do not treat as live scores.',refreshFailed:'Refresh failed. Showing the last verified snapshot, not current live scores.',live:'Live',upcoming:'Upcoming',watch:'Watch',data:'Stats',replay:'LPL VOD',bilibiliReplay:'Bilibili official VOD',pendingReplay:'VOD pending',explain:'LPL is supplementary; LoL Esports remains primary. Only match-verified platform VOD links are shown.'}
};
const copy=computed(()=>translations[props.locale]||translations.en);
const outdated=computed(()=>isLplWorlds2026Outdated(snapshot.value,currentTime.value));
const dateLabel=value=>{
  const d=new Date(value);return Number.isFinite(d.getTime())
    ?d.toLocaleString(props.locale,{timeZone:'Asia/Shanghai',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
};
const visibleMatches=computed(()=>{
  const all=snapshot.value?.matches||[];
  const completed=all.filter(x=>x.status==='completed').slice(-2).reverse();
  const pending=all.filter(x=>x.status!=='completed').slice(0,2);
  return [...completed,...pending].map(match=>({
    ...match,bilibiliReplayUrl:verifiedWorlds2026BilibiliReplayFromLpl(match)
  }));
});
const LOAD_TIMEOUT_MS=12_000;
const load=async({force=false}={})=>{
  if(controller){
    if(!force)return;
    controller.abort();
  }
  const request=new AbortController();
  controller=request;
  let timedOut=false;
  const deadline=setTimeout(()=>{timedOut=true;request.abort()},LOAD_TIMEOUT_MS);
  loading.value=true;
  try{
    const res=await fetch('/api/worlds-lpl-2026',{signal:request.signal,headers:{Accept:'application/json'}});
    if(!res.ok)throw Error('lpl_unavailable');
    const body=await res.json();
    if(body?.data?.schema!=='worlds-lpl-schedule-v1'||!Array.isArray(body.data.matches))throw Error('invalid_data');
    // A delayed foreground response must never overwrite a newer resume read.
    if(controller!==request)return;
    snapshot.value=body.data;error.value=false;currentTime.value=Date.now();
  }catch(e){if(controller===request&&(timedOut||e?.name!=='AbortError'))error.value=true}
  finally{
    clearTimeout(deadline);
    if(controller===request){controller=null;loading.value=false}
  }
};
const refreshOnResume=()=>{
  if(document.visibilityState!=='visible')return;
  currentTime.value=Date.now();
  void load({force:true});
};
const onPageShow=event=>{if(event.persisted)refreshOnResume()};
onMounted(()=>{
  void load();
  timer=setInterval(()=>{currentTime.value=Date.now();if(document.visibilityState==='visible')void load()},120000);
  document.addEventListener('visibilitychange',refreshOnResume);
  window.addEventListener('pageshow',onPageShow);
});
onBeforeUnmount(()=>{
  if(timer)clearInterval(timer);
  document.removeEventListener('visibilitychange',refreshOnResume);
  window.removeEventListener('pageshow',onPageShow);
  controller?.abort();
});
</script>
<style scoped>
.wlpl{border:1px solid color-mix(in srgb,currentColor 19%,transparent);border-radius:12px;margin:4px 0 14px;padding:12px;color:inherit;min-width:0}
.wlpl-head,.wlpl-list li{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.wlpl-heading{display:grid;gap:3px}.wlpl-heading strong{font-size:13px}.wlpl-heading small,.wlpl-note,.wlpl-match small{font-size:11px;opacity:.72;line-height:1.6}
.wlpl-head>a,.wlpl-actions a{font-size:12px;color:var(--n-primary-color,#3d86d6);text-decoration:none}
.wlpl-head>a:hover,.wlpl-actions a:hover{text-decoration:underline}
.wlpl-list{list-style:none;margin:10px 0;padding:0;display:grid;gap:0}
.wlpl-list li{padding:9px 0;border-top:1px solid color-mix(in srgb,currentColor 12%,transparent)}
.wlpl-match{display:grid;gap:3px;min-width:135px;flex:1 1 170px}.wlpl-match strong{font-size:12px}
.wlpl-score{font-size:13px;font-weight:800;font-variant-numeric:tabular-nums}.wlpl-score[data-status=live]{color:#d76c26}
.wlpl-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.wlpl-actions small{font-size:11px;opacity:.68}
.wlpl-note{margin:8px 0 0}
@media(max-width:520px){.wlpl{padding:10px}.wlpl-list li{align-items:flex-start}.wlpl-score{order:2}.wlpl-actions{flex:1 1 100%;order:3}.wlpl-actions a{min-height:38px;display:inline-flex;align-items:center}}
</style>