<template>
<section class="worlds-guide">
 <div class="wg-intro">
  <div class="wg-equation" :aria-label="c.equation">
   <span><strong>19</strong><small>{{ c.qualified }}</small></span><b>→</b>
   <span><strong>4 → 1</strong><small>{{ c.play }}</small></span><b>→</b>
   <span><strong>16 → 8</strong><small>{{ c.swiss }}</small></span><b>→</b>
   <span><strong>8 → 1</strong><small>{{ c.knockout }}</small></span>
  </div>
 </div>
 <div class="wg-guide-cards">
  <article><strong>{{ c.play }}</strong><p>{{ c.playText }}</p></article>
  <article><strong>{{ c.swiss }}</strong><p>{{ c.swissText }}</p></article>
  <article><strong>{{ c.knockout }}</strong><p>{{ c.knockoutText }}</p></article>
 </div>
 <div class="wg-podium" :aria-label="c.podiumTitle">
  <div class="wg-podium-head">
    <strong>🏆 {{ c.podiumTitle }}</strong>
    <span>{{ c.podiumSub }}</span>
  </div>
  <div class="wg-podium-grid">
    <div class="wg-podium-card is-champion">
      <small>{{ c.championPlace }}</small>
      <div class="wg-podium-team"><img src="/assets/worlds-2026/blg-logo.png" alt="BLG" width="24" height="24" loading="lazy"/><strong>BLG</strong><span>LPL #2 · 3–1 GEN</span></div>
      <em>Bin · Xun · Knight (FMVP) · Viper · ON · Flandre</em>
    </div>
    <div class="wg-podium-card is-runnerup">
      <small>{{ c.runnerUpPlace }}</small>
      <div class="wg-podium-team"><img src="https://static.lolesports.com/teams/1773829250929_GENGLOGO_GOLD.png" alt="GEN" width="22" height="22" loading="lazy"/><strong>GEN</strong><span>LCK #1 · 1–3 BLG</span></div>
      <em>{{ c.runnerUpNote }}</em>
    </div>
    <div class="wg-podium-card">
      <small>{{ c.semiPlace }}</small>
      <div class="wg-podium-team"><strong>T1 · IG</strong></div>
      <em>T1 (1–3 BLG) · IG (0–3 GEN)</em>
    </div>
    <div class="wg-podium-card">
      <small>{{ c.quarterPlace }}</small>
      <div class="wg-podium-team"><strong>DK · TES · KC · LYON</strong></div>
      <em>{{ c.quarterNote }}</em>
    </div>
  </div>
 </div>
 <div class="wg-head"><h3>{{ c.teams }}</h3><span>{{ teams.length }} {{ c.teamsUnit }}</span></div>

 <div class="wg-regions">
  <section v-for="group in groups" :key="group.key" class="wg-region">
   <header><strong>{{ group.key }}</strong><span>{{ group.entries.length }}</span></header>
   <div class="wg-members">
    <article v-for="team in group.entries" :key="team.id||team.code" class="wg-team" :class="{ 'is-champion-team': String(team.code||'').toUpperCase() === 'BLG' }">
     <img v-if="teamLogoUrl(team)" :src="teamLogoUrl(team)" :alt="team.code" width="26" height="26" loading="lazy"/>
     <strong>{{ team.code||team.name }}</strong>
     <span>{{ seed(team) }}</span>
     <small :class="{ 'is-champion': finalPlacement(team.code)==='champion', 'is-runner-up': finalPlacement(team.code)==='runner-up', 'is-semifinalist': finalPlacement(team.code)==='semifinalist', 'is-quarterfinalist': finalPlacement(team.code)==='quarterfinalist', 'is-playin': guideStatus(team.code)==='playin-pending', 'is-playin-winner': guideStatus(team.code)==='playin-advanced', 'is-playin-eliminated': guideStatus(team.code)==='playin-eliminated', 'is-swiss-advanced': guideStatus(team.code)==='swiss-advanced', 'is-swiss-eliminated': guideStatus(team.code)==='swiss-eliminated' }">{{ guideStatusText(team.code) }}</small>
    </article>
   </div>
  </section>
 </div>
 <div class="wg-head"><h3>{{ c.ruleTitle }}</h3></div>
 <Worlds2026Primer :locale="locale" :playin-winner="playinWinner" :swiss-first-round="swissFirstRound" :swiss-complete="swissQualifiedTeams.length === 8 && swissEliminatedTeams.length === 8"/>
 <div class="wg-head"><h3>{{ c.stagesTitle }}</h3></div>
 <div class="wg-stages">
  <div v-for="(stage,index) in stages" :key="stage.key">
   <b>{{ String(index+1).padStart(2,'0') }} · {{ localStage(stage.key) }}</b>
   <time>{{ localizedStageDate(stage) }}</time>
   <small>{{ localizedStageVenue(stage) }}</small>
  </div>
 </div>
</section>
</template>
<script setup>
import {computed} from 'vue';
import Worlds2026Primer from './Worlds2026Primer.vue';
import { worlds2026GuideTeamStatus } from '@/utils/worlds2026GuideStatus.mjs';
const props=defineProps({locale:{type:String,default:'zh-CN'},teams:{type:Array,default:()=>[]},stages:{type:Array,default:()=>[]},stageDateLabels:{type:Object,default:()=>({})},stageVenueLabels:{type:Object,default:()=>({})},playinWinner:{type:String,default:''},swissFirstRound:{type:Array,default:()=>[]},swissQualifiedTeams:{type:Array,default:()=>[]},swissEliminatedTeams:{type:Array,default:()=>[]},knockoutPlacements:{type:Object,default:null}});
const i18n={
 'zh-CN':{title:'2026 世界赛观赛指南',intro:'已完赛结算 · 一穿四 LCK 夺冠总览、参赛队伍最终名次与官方规则场馆。',equation:'19 支获得参赛资格，4 支参加入围赛争夺 1 个瑞士轮席位，16 支打瑞士轮产生八强，最终单败决出冠军。',qualified:'参赛队伍',play:'入围赛',swiss:'瑞士轮',knockout:'淘汰赛',playText:'KC 3–0 战胜 MVK 唯一突围晋级瑞士轮；C9、FUR、MVK 止步入围赛。',swissText:'16 队五轮瑞士轮完赛，BLG（生死战 2–0 HLE）等 8 队晋级八强，8 队淘汰。',knockoutText:'八强 BLG 3–0 DK → 四强 3–1 胜 T1 破魔咒 → 布鲁克林总决赛 3–1 战胜 GEN 加冕总冠军。',podiumTitle:'S16 全球总决赛最终名次（11/14 已完赛）',podiumSub:'BLG 一穿四 LCK 四大种子夺冠',championPlace:'🏆 S16 全球总冠军',runnerUpPlace:'🥈 总决赛亚军',runnerUpNote:'半决赛 3–0 IG · 决赛 1–3 BLG',semiPlace:'🏅 淘汰赛四强',quarterPlace:'⚔️ 淘汰赛八强',quarterNote:'BLG 3–0 DK · IG 3–1 TES · T1 3–1 KC · GEN 3–0 LYON',championTag:'🏆 S16 总冠军',runnerUpTag:'🥈 亚军',semiTag:'四强',quarterTag:'八强',teams:'参赛队伍与赛区种子',teamsUnit:'支',playinStatus:'待争夺瑞士轮席位',playinAdvanced:'已晋级瑞士轮',playinEliminated:'入围赛已淘汰',swissStatus:'已获瑞士轮席位',swissAdvanced:'晋级八强',swissEliminated:'瑞士轮淘汰',seedUnknown:'种子顺位待公布',ruleTitle:'详细赛制与抽签规则',stagesTitle:'阶段、时间与场馆',lplOriginal:'LPL 中文赛事官网',globalOriginal:'LoL Esports 全球赛事',rulesOriginal:'官方赛事规则'},
 'zh-TW':{title:'2026 世界賽觀賽指南',intro:'已完賽結算 · 參賽隊伍最終名次、賽制與場館。',equation:'19隊參賽，4隊入圍賽爭奪1席，瑞士輪16隊產生8強，最終決出冠軍。',qualified:'參賽隊伍',play:'入圍賽',swiss:'瑞士輪',knockout:'淘汰賽',playText:'KC 3–0 擊敗 MVK 晉級瑞士輪；C9、FUR、MVK 止步入圍賽。',swissText:'16 隊五輪瑞士輪完賽，8 隊晉級八強、8 隊淘汰。',knockoutText:'八強 BLG 3–0 DK → 四強 3–1 破魔咒勝 T1 → 決賽 3–1 GEN 奪冠。',podiumTitle:'S16 全球總決賽最終名次（11/14 已完賽）',podiumSub:'BLG 一穿四 LCK 奪冠',championPlace:'🏆 S16 全球總冠軍',runnerUpPlace:'🥈 總決賽亞軍',runnerUpNote:'四強 3–0 IG · 決賽 1–3 BLG',semiPlace:'🏅 四強',quarterPlace:'⚔️ 八強',quarterNote:'八強單敗 BO5 賽果已結算',championTag:'🏆 S16 總冠軍',runnerUpTag:'🥈 亞軍',semiTag:'四強',quarterTag:'八強',teams:'參賽隊伍與種子',teamsUnit:'隊',playinStatus:'爭奪瑞士輪資格',playinAdvanced:'已晉級瑞士輪',playinEliminated:'入圍賽已淘汰',swissStatus:'瑞士輪資格已定',swissAdvanced:'晉級八強',swissEliminated:'瑞士輪淘汰',seedUnknown:'種子順位待公布',ruleTitle:'賽制及抽籤規則',stagesTitle:'賽事階段與場館',lplOriginal:'LPL 中文官網',globalOriginal:'LoL Esports 全球官網',rulesOriginal:'官方賽事規則'},
 en:{title:'Worlds 2026 viewing guide',intro:'Final tournament standings, regional seeds, venues and verified official sources.',equation:'19 qualified, four play in for one Swiss spot, 16 Swiss entrants, eight knockout teams and one champion.',qualified:'qualified teams',play:'Play-In',swiss:'Swiss',knockout:'Knockout',playText:'KC swept MVK 3–0 for the sole Swiss berth; C9, FUR and MVK were eliminated in Play-In.',swissText:'16 teams played five Swiss rounds; 8 advanced (including BLG 2–0 vs HLE in 2–2 decider).',knockoutText:'BLG beat DK 3–0, broke T1/Faker Bo5 streak 3–1, and defeated GEN 3–1 in Brooklyn to win Worlds 2026.',podiumTitle:'Worlds 2026 Final Standings (Concluded Nov 14)',podiumSub:'BLG swept all 4 LCK contenders',championPlace:'🏆 World Champions',runnerUpPlace:'🥈 Runner-up',runnerUpNote:'3–0 IG · 1–3 BLG',semiPlace:'🏅 Semifinalists',quarterPlace:'⚔️ Quarterfinalists',quarterNote:'Final Top 8 Bo5 results settled',championTag:'🏆 Champion',runnerUpTag:'🥈 Runner-up',semiTag:'Semifinalist',quarterTag:'Quarterfinalist',teams:'Teams and regional seeds',teamsUnit:'teams',playinStatus:'Competing for Swiss berth',playinAdvanced:'Advanced to Swiss',playinEliminated:'Eliminated in Play-In',swissStatus:'Swiss berth confirmed',swissAdvanced:'Qualified for knockouts',swissEliminated:'Eliminated in Swiss',seedUnknown:'Seed pending',ruleTitle:'Format and draw rules',stagesTitle:'Schedule and venues',lplOriginal:'LPL official news',globalOriginal:'LoL Esports global',rulesOriginal:'Official rules library'},
 ja:{title:'Worlds 2026 観戦ガイド',intro:'最終順位・出場チーム・会場・大会ルール。',equation:'19チーム参加、4チームが1枠を争う、スイス16、決勝トーナメント8。',qualified:'出場チーム',play:'プレイイン',swiss:'スイス',knockout:'ノックアウト',playText:'KC が MVK に 3–0 で勝利しスイス進出。C9・FUR・MVK はプレイイン敗退。',swissText:'全5ラウンド終了し、上位8チームが決勝T進出、8チームが敗退。',knockoutText:'BLG が DK (3–0)・T1 (3–1)・GEN (3–1) を破り S16 世界王者に戴冠。',podiumTitle:'Worlds 2026 最終順位（11/14 閉幕）',podiumSub:'BLG が LCK 4強を4連破して優勝',championPlace:'🏆 S16 世界王者',runnerUpPlace:'🥈 準優勝',runnerUpNote:'準決勝 3–0 IG · 決勝 1–3 BLG',semiPlace:'🏅 ベスト4',quarterPlace:'⚔️ ベスト8',quarterNote:'準々決勝〜決勝 全BO5終了',championTag:'🏆 S16 優勝',runnerUpTag:'🥈 準優勝',semiTag:'ベスト4',quarterTag:'ベスト8',teams:'チーム・シード',teamsUnit:'チーム',playinStatus:'スイス進出を争う',playinAdvanced:'スイス進出確定',playinEliminated:'プレイイン敗退',swissStatus:'スイス進出確定',swissAdvanced:'決勝T進出確定',swissEliminated:'スイス敗退',seedUnknown:'シード未確認',ruleTitle:'方式と抽選規則',stagesTitle:'日程・会場',lplOriginal:'LPL 公式',globalOriginal:'LoL Esports',rulesOriginal:'公式大会規則'},
 ko:{title:'Worlds 2026 관전 가이드',intro:'최종 순위, 참가 팀, 경기장 및 공식 규정.',equation:'19개 팀 참가, 4개 팀 플레이인 1장, 스위스 16팀, 토너먼트 8팀.',qualified:'참가 팀',play:'플레이인',swiss:'스위스',knockout:'토너먼트',playText:'KC가 MVK를 3–0으로 꺾고 스위스 진출. C9·FUR·MVK는 플레이인 탈락.',swissText:'스위스 5라운드 종료: 8팀 8강 진출, 8팀 탈락.',knockoutText:'BLG가 DK(3–0), T1(3–1), GEN(3–1)을 연파하며 월즈 2026 우승을 차지했습니다.',podiumTitle:'Worlds 2026 최종 순위 (11/14 종료)',podiumSub:'BLG LCK 4개 시드 연파 우승',championPlace:'🏆 S16 우승',runnerUpPlace:'🥈 준우승',runnerUpNote:'4강 3–0 IG · 결승 1–3 BLG',semiPlace:'🏅 4강',quarterPlace:'⚔️ 8강',quarterNote:'8강~결승 BO5 최종 확정',championTag:'🏆 우승',runnerUpTag:'🥈 준우승',semiTag:'4강',quarterTag:'8강',teams:'팀 및 시드',teamsUnit:'팀',playinStatus:'스위스 진출 경쟁',playinAdvanced:'스위스 진출 확정',playinEliminated:'플레이인 탈락',swissStatus:'스위스 직행',swissAdvanced:'8강 진출 확정',swissEliminated:'스위스 탈락',seedUnknown:'시드 확인 필요',ruleTitle:'대회 방식 및 추첨',stagesTitle:'일정과 경기장',lplOriginal:'LPL 공식',globalOriginal:'LoL Esports',rulesOriginal:'공식 규정'}
};
const c=computed(()=>i18n[props.locale]||i18n.en);
const order=['LPL','LCK','LEC','LCS','LCP','CBLOL'];
const FINAL_PLACEMENTS=Object.freeze({
 BLG:'champion',GEN:'runner-up',T1:'semifinalist',IG:'semifinalist',
 DK:'quarterfinalist',TES:'quarterfinalist',KC:'quarterfinalist',LYON:'quarterfinalist',
});
const teamLogoUrl=t=>{
 const code=String(t?.code||t?.name||'').trim().toUpperCase();
 if(code==='BLG')return '/assets/worlds-2026/blg-logo.png';
 return t?.image||'';
};
const finalPlacement=code=>{
 const team=String(code||'').trim().toUpperCase();
 const kp=props.knockoutPlacements;
 if(kp?.champion){
  if(kp.champion===team)return 'champion';
  if(kp.runnerUp===team)return 'runner-up';
  if(kp.semifinalists?.includes(team))return 'semifinalist';
  if(kp.quarterfinalists?.includes(team))return 'quarterfinalist';
 }
 if(props.swissQualifiedTeams.length<8)return '';
 return FINAL_PLACEMENTS[team]||'';
};
const guideStatus=code=>{
 const team=String(code||'').trim().toUpperCase();
 if(props.swissQualifiedTeams.includes(team))return 'swiss-advanced';
 if(props.swissEliminatedTeams.includes(team))return 'swiss-eliminated';
 return worlds2026GuideTeamStatus(code,props.playinWinner);
};
const guideStatusText=code=>{
 const placement=finalPlacement(code);
 if(placement==='champion')return c.value.championTag;
 if(placement==='runner-up')return c.value.runnerUpTag;
 if(placement==='semifinalist')return c.value.semiTag;
 if(placement==='quarterfinalist')return c.value.quarterTag;
 const status=guideStatus(code);
 return status==='playin-advanced'?c.value.playinAdvanced:
   status==='playin-eliminated'?c.value.playinEliminated:
   status==='playin-pending'?c.value.playinStatus:status==='swiss-advanced'?c.value.swissAdvanced:status==='swiss-eliminated'?c.value.swissEliminated:c.value.swissStatus;
};
const seeds={LPL:{AL:1,BLG:2,TES:3,IG:4},LCS:{TLAW:1,LYON:2,C9:3},LCK:{GEN:1,HLE:2,T1:3,DK:4},LEC:{G2:1,MKOI:2,KC:3},LCP:{TSW:1,CFO:2,MVK:3},CBLOL:{LOS:1,FUR:2}};
const groups=computed(()=>{
 const all=new Map();
 for(const t of props.teams){const k=t.group||t.groupName||'OTHER';if(!all.has(k))all.set(k,[]);all.get(k).push(t);}
 return [...all].sort((a,b)=>order.indexOf(a[0])-order.indexOf(b[0])).map(([key,entries])=>({key,entries:[...entries].sort((a,b)=>(seeds[key]?.[a.code]||99)-(seeds[key]?.[b.code]||99))}));
});
const seed=t=>{const s=seeds[t.group||t.groupName]?.[t.code];if(!s)return c.value.seedUnknown;if(props.locale==='en')return 'Seed '+s;if(props.locale==='ko')return s+'번 시드';if(props.locale==='ja')return '第'+s+'シード';return s+(props.locale==='zh-TW'?'號種子':'号种子');};
const translatedStages = {
  'zh-CN': {
    dates: {'play-in':'10 月 15–18 日',swiss:'10 月 23–26 日、28–31 日',knockout:'11 月 3–8 日',final:'11 月 14 日'},
    venues: {'play-in':'Riot Games Arena · 美国加利福尼亚州洛杉矶',swiss:'Credit Union of Texas Event Center · 美国得克萨斯州艾伦',knockout:'Credit Union of Texas Event Center · 美国得克萨斯州艾伦',final:'Barclays Center · 美国纽约布鲁克林'},
  },
  'zh-TW': {
    dates: {'play-in':'10 月 15–18 日',swiss:'10 月 23–26 日、28–31 日',knockout:'11 月 3–8 日',final:'11 月 14 日'},
    venues: {'play-in':'Riot Games Arena · 美國加州洛杉磯',swiss:'Credit Union of Texas Event Center · 美國德州艾倫',knockout:'Credit Union of Texas Event Center · 美國德州艾倫',final:'Barclays Center · 美國紐約布魯克林'},
  },
  ja: {
    dates: {'play-in':'10月15日〜18日',swiss:'10月23日〜26日・28日〜31日',knockout:'11月3日〜8日',final:'11月14日'},
    venues: {'play-in':'Riot Games Arena · 米国カリフォルニア州ロサンゼルス',swiss:'Credit Union of Texas Event Center · 米国テキサス州アレン',knockout:'Credit Union of Texas Event Center · 米国テキサス州アレン',final:'Barclays Center · 米国ニューヨーク・ブルックリン'},
  },
  ko: {
    dates: {'play-in':'10월 15~18일',swiss:'10월 23~26일 · 28~31일',knockout:'11월 3~8일',final:'11월 14일'},
    venues: {'play-in':'Riot Games Arena · 미국 캘리포니아주 로스앤젤레스',swiss:'Credit Union of Texas Event Center · 미국 텍사스주 앨런',knockout:'Credit Union of Texas Event Center · 미국 텍사스주 앨런',final:'Barclays Center · 미국 뉴욕 브루클린'},
  },
};
const localizedStageDate=stage=>translatedStages[props.locale]?.dates?.[stage.key] || props.stageDateLabels[stage.key] || stage.dateLabel;
const localizedStageVenue=stage=>translatedStages[props.locale]?.venues?.[stage.key] || props.stageVenueLabels[stage.key] || [stage.venue,stage.location].filter(Boolean).join(' · ');
const localStage=key=>{
 if(key==='play-in')return c.value.play||'Play-In';
 if(key==='final')return ({'zh-CN':'总决赛','zh-TW':'總決賽',en:'Grand Final',ja:'決勝戦',ko:'결승전'})[props.locale]||'Grand Final';
 return c.value[key]||key;
};
</script>
<style scoped>
.worlds-guide{display:grid;gap:16px;min-width:0}
.wg-kicker{font-size:10px;letter-spacing:.08em;color:var(--event-muted)}
.wg-intro h2{font-size:19px;margin:5px 0}.wg-intro p,.wg-note{margin:3px 0;color:var(--event-muted);font-size:12px;line-height:1.65}
.wg-equation{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px;padding:12px;border:1px solid var(--event-border);border-radius:9px}
.wg-equation span{display:grid;gap:3px;text-align:center}.wg-equation span strong{font-size:20px;font-variant-numeric:tabular-nums}.wg-equation small{color:var(--event-muted);font-size:10px}.wg-equation>b{font-size:14px;color:var(--event-muted)}
.wg-guide-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.wg-guide-cards article{padding:12px;border:1px solid var(--event-border);border-radius:9px}.wg-guide-cards strong{font-size:13px}.wg-guide-cards p{font-size:11px;line-height:1.7;margin:5px 0 0;color:var(--event-muted)}
.wg-head{display:flex;align-items:center;justify-content:space-between;gap:9px;margin-bottom:-10px}.wg-head h3{font-size:14px;margin:0}.wg-head span{font-size:11px;color:var(--event-muted)}
.wg-regions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.wg-region{min-width:0;border:1px solid var(--event-border);border-radius:10px;padding:12px}.wg-region>header{display:flex;justify-content:space-between;margin-bottom:9px}.wg-region>header strong{font-size:13px}.wg-region>header span{font-size:11px;color:var(--event-muted)}
.wg-podium{padding:12px;border:1px solid color-mix(in srgb,#fa7299 38%,var(--event-border));border-radius:10px;background:linear-gradient(135deg,color-mix(in srgb,#142c8e 10%,var(--event-surface)) 0%,color-mix(in srgb,#fa7299 7%,var(--event-surface)) 100%)}
.wg-podium-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 12px;margin-bottom:10px}
.wg-podium-head strong{font-size:13.5px;color:var(--n-text-color)}
.wg-podium-head span{font-size:11px;color:#e06388;font-weight:700}
.wg-podium-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.wg-podium-card{display:grid;gap:4px;padding:9px 10px;border:1px solid var(--event-border);border-radius:8px;background:color-mix(in srgb,var(--event-surface) 92%,transparent)}
.wg-podium-card.is-champion{border-color:color-mix(in srgb,#fa7299 55%,var(--event-border));background:color-mix(in srgb,#fa7299 8%,var(--event-surface))}
.wg-podium-card small{font-size:10px;color:var(--event-muted);font-weight:700}
.wg-podium-card.is-champion small{color:#e06388}
.wg-podium-team{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.wg-podium-team img{object-fit:contain;flex:none}
.wg-podium-team strong{font-size:13px;font-weight:800;color:var(--n-text-color)}
.wg-podium-team span{font-size:11px;color:var(--event-muted)}
.wg-podium-card em{font-style:normal;font-size:10.5px;color:var(--event-muted);line-height:1.45}
.wg-members{display:grid;gap:6px}.wg-team{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}.wg-team.is-champion-team strong{color:#e06388;font-weight:800}.wg-team img{object-fit:contain;flex:none}.wg-team strong{font-size:12px}.wg-team span{font-size:10px;color:var(--event-muted)}.wg-team small{margin-left:auto;font-size:10px;color:var(--n-primary-color)}.wg-team small.is-champion{color:#e06388;font-weight:850}.wg-team small.is-runner-up{color:#b4832c;font-weight:750}.wg-team small.is-semifinalist{color:var(--n-primary-color);font-weight:700}.wg-team small.is-quarterfinalist{color:var(--n-primary-color);opacity:.88;font-weight:650}.wg-team small.is-playin,.wg-team small.is-playin-eliminated{color:var(--event-muted)}.wg-team small.is-playin-winner,.wg-team small.is-swiss-advanced{color:var(--n-success-color,#267858);font-weight:750}.wg-team small.is-swiss-eliminated{color:var(--event-muted);text-decoration:line-through;text-decoration-thickness:1px}
.wg-stages{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.wg-stages>div{display:grid;gap:6px;padding:11px;border:1px solid var(--event-border);border-radius:9px}.wg-stages b{font-size:12px}.wg-stages time,.wg-stages small{font-size:11px;color:var(--event-muted)}
.wg-sources{display:flex;flex-wrap:wrap;gap:9px 17px;padding-top:10px;border-top:1px solid var(--event-border)}.wg-sources a{color:var(--n-primary-color);font-size:11px;text-decoration:none}
@media(max-width:700px){.wg-guide-cards,.wg-podium-grid,.wg-regions,.wg-stages{grid-template-columns:1fr}.wg-equation{gap:6px}.wg-equation span strong{font-size:17px}}
</style>