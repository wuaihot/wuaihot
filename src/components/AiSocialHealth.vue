<template>
  <n-popover v-if="payload" trigger="click" placement="bottom-end">
    <template #trigger><button type="button" class="ai-social-health" :class="{ degraded }" :aria-label="healthAria" :title="statusDetail" aria-haspopup="dialog">{{ healthTitle }} · {{ healthCountLabel }}</button></template>
    <div class="ai-social-health-detail">
      <p class="ai-social-health-detail__timestamp">{{ statusDetail }}</p>
      <p>{{ zh?'公开原帖采集，AI 辅助提炼。采集时间不是发布时间。':'Public posts with AI-assisted summaries. Collection time is not publication time.' }}</p>
      <ul><li v-for="feed in feeds" :key="feed.source"><strong>{{ feed.label }}</strong><span>{{ isHealthy(feed)?(zh?'正常':'Healthy'):(zh?'过期 / 采集故障':'Stale / unavailable') }}</span><time v-if="feed.lastSuccessfulAt">{{ zh?'最近成功采集':'Last successful collection' }}：{{ time(feed.lastSuccessfulAt) }}</time><span v-if="feed.pendingCount">{{ zh?'等待 AI 处理':'Awaiting AI processing' }}：{{ feed.pendingCount }}</span></li></ul>
      <p>{{ zh?'这是后台采集状态，不是网页读取状态。刷新页面无法替代失败的后台采集；超过 30 分钟未成功采集，相关消息退出精华看板。':'This reports collector health, not page loading. Refreshing the page cannot repair failed background collection; posts leave highlights after 30 minutes without a successful read.' }}</p>
    </div>
  </n-popover>
</template>
<script setup>
import {computed,ref,onMounted,onBeforeUnmount} from 'vue';
import {isSocialSourceHealthy,socialSourceHealthSummary} from '@/utils/aiSocialHealthPresentation.js';
const props=defineProps({payload:Object,locale:{type:String,default:'zh-CN'}});
const zh=computed(()=>props.locale.startsWith('zh')),clock=ref(Date.now());let timer;
onMounted(()=>{timer=setInterval(()=>clock.value=Date.now(),60000);});onBeforeUnmount(()=>clearInterval(timer));
const feeds=computed(()=>props.payload?.feeds||[]);
const isHealthy=feed=>isSocialSourceHealthy(feed,clock.value);
const summary=computed(()=>socialSourceHealthSummary(props.payload,clock.value));
const degraded=computed(()=>summary.value?.state!=='healthy');
const lastSuccess=computed(()=>summary.value?.latestSuccessAt||'');
const healthCountLabel=computed(()=>{
  const count=summary.value?.sourceCount||feeds.value.length;
  const affected=count-(summary.value?.healthyCount||0);
  if(degraded.value)return zh.value?`${affected}/${count} 来源异常`:`${affected}/${count} sources unavailable`;
  return zh.value?`${count}/${count} 来源正常`:`${count}/${count} sources healthy`;
});
const statusDetail=computed(()=>{
  if(!degraded.value) return zh.value?'计划每 5 分钟采集':'Scheduled every 5 min';
  if(!lastSuccess.value) return zh.value?'尚无成功采集记录':'No successful collection';
  const at=Date.parse(lastSuccess.value);
  if(!Number.isFinite(at)||at>clock.value+60000)return zh.value?'成功时间不可核实':'Last success unverified';
  const date=new Date(at).toLocaleString(props.locale,{
    month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'
  });
  return zh.value?'最近成功采集：'+date:'Last successful: '+date;
});
const healthAria=computed(()=>[healthTitle.value,
  healthCountLabel.value,statusDetail.value].join(' · '));
const healthTitle=computed(()=>{
  if(summary.value?.state==='unavailable')return zh.value?'采集故障':'Collection failed';
  if(summary.value?.state==='partial')return zh.value?'部分采集故障':'Partial collection failure';
  return zh.value?'自动追踪':'Auto tracking';
});
const time=value=>new Date(value).toLocaleString(props.locale);
</script>
<style scoped>
.ai-social-health{display:inline-flex;align-items:center;flex-wrap:wrap;min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere;text-align:start;gap:5px;cursor:pointer;border:0;background:transparent;color:var(--ranking-stream-muted,#64748b);font:inherit;font-size:11px;padding:4px 0}.ai-social-health span{opacity:.75}.ai-social-health.degraded{color:#b7791f}.ai-social-health:focus-visible{outline:2px solid currentColor;outline-offset:3px}.ai-social-health-detail{max-width:min(340px,80vw);font-size:12px;line-height:1.6}.ai-social-health-detail p{margin:4px 0;color:var(--n-text-color)}.ai-social-health-detail__timestamp{font-weight:700;overflow-wrap:anywhere}.ai-social-health-detail ul{list-style:none;padding:0;margin:10px 0}.ai-social-health-detail li{display:flex;flex-wrap:wrap;gap:4px 10px;padding:6px 0}.ai-social-health-detail time{flex-basis:100%;opacity:.75}.ai-social-health-detail li span{margin-left:auto}
</style>
