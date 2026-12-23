import {scopedLolFallbackSchedule} from '../src/utils/lolFallbackSchedule.mjs';
import assert from 'node:assert/strict';import fs from 'node:fs';
import{parseOfficialNews,parseOfficialPhase,DC_PHASES,handleLolOfficial,parseOfficialMatchTimes,enrichOfficialPhaseTimes}from '../api/_lol-official.js';
import{WORLDS_2026_POOLS,WORLDS_2026_ROSTER,WORLDS_2026_PLAYIN_DRAW,WORLDS_2026_DRAW_SOURCE}from '../src/data/events/worlds-2026-primer.mjs';
import{officialPlayoffLayout,officialTeamPath,officialMatchLabel,officialPlayoffDisplayLabel,officialStartTime,officialMatchTime,officialTeamOutcome,OFFICIAL_PLAYOFF_ROW}from '../src/utils/lolPhaseLayout.js';
const f=JSON.parse(fs.readFileSync(new URL('./fixtures/lol-official-flight.json',import.meta.url),'utf8'));
const frame=(key,data)=>`<script>self.__next_f.push(${JSON.stringify([1,key+':'+JSON.stringify(data)+'\n'])})</script>`;
const news=parseOfficialNews(frame('31',f.news));assert.equal(news.length,1);assert.equal(news[0].publishedAt,'2026-10-05T15:00:00.000Z');assert.match(news[0].url,/^https:\/\/lolesports.com\/en-US\/lolesports\/news\//);assert.equal(news[0].hot,undefined);
const initial=parseOfficialPhase(frame('31',f.swiss),DC_PHASES[0]);const later=parseOfficialPhase(frame('31',f.round4)+frame('42',f.lazyRecord),DC_PHASES[1]);assert.equal(initial.teams[0].wins,0);assert.equal(later.teams[0].losses,2);assert.equal(initial.matches[0].format,'BO1');assert.equal(initial.matches[0].teams[0].score,0);const upcoming=JSON.parse(JSON.stringify(f.swiss));const match=upcoming.find?.(v=>v?.__typename==='Match');if(match){match.state='unstarted';assert.equal(parseOfficialPhase(frame('31',upcoming),DC_PHASES[0]).matches[0].teams[0].score,null)};assert.equal(later.teams[0].code,'GAM');assert.throws(()=>parseOfficialPhase('changed page',DC_PHASES[0]),/structure_changed/);
const playoffs=parseOfficialPhase(frame('31',[...f.playoffs,...f.swiss]),DC_PHASES.find(p=>p.key==='playoffs'));
assert.equal(playoffs.matches.length,7,'other phases cannot contaminate playoff matches');
assert.deepEqual(playoffs.matches.slice(0,4).map(m=>m.teams.map(t=>t.code)),[['BFX','JDG'],['KT','VIT'],['WE','FLY'],['BRO','LGD']]);
assert.ok(playoffs.matches.every(m=>m.format==='BO5'&&m.teams.every(t=>t.score===null)),'unstarted zeros are not live scores');
const layout=officialPlayoffLayout(playoffs.matches);assert.deepEqual(layout.rounds.map(r=>r.matches.length),[4,2,1]);assert.equal(layout.edges.length,6);
const shuffled=officialPlayoffLayout([...playoffs.matches].reverse());assert.deepEqual(shuffled,layout,'ordering is stable independent of payload order');
// 2026 DCGI: Riot structural Q2 (KT–VIT, 14:00) starts before Q1 (BFX–JDG, 17:00).
// Presentation uses verified kickoff order without rewriting match IDs, semifinal feeders
// or the underlying structural Q1/Q2 identifiers. Both UI labels and routes must agree.
const chronological=structuredClone(playoffs.matches);
const knownKickoffs=new Map([
  ['117133830110912099','2026-10-12T06:00:00Z'],
  ['117133830110912093','2026-10-12T09:00:00Z'],
  ['117133830110912105','2026-10-13T06:00:00Z'],
  ['117133830110912111','2026-10-13T09:00:00Z'],
]);
for(const match of chronological)if(knownKickoffs.has(match.id))match.startTime=knownKickoffs.get(match.id);
const orderedPlayoffs=officialPlayoffLayout(chronological);
const orderedQuarters=orderedPlayoffs.rounds[0].matches;
assert.deepEqual(orderedQuarters.map(n=>n.match.id),[
  '117133830110912099','117133830110912093',
  '117133830110912105','117133830110912111',
]);
assert.deepEqual(orderedQuarters.map(n=>n.match.description),['Q2','Q1','Q3','Q4'],
  'visual order cannot rewrite authoritative bracket structure');
assert.deepEqual(orderedQuarters.map(n=>n.displayOrdinal),[1,2,3,4]);
assert.deepEqual(orderedQuarters.slice(0,2).map(n=>officialPlayoffDisplayLabel(n.match,orderedPlayoffs)),
  ['1/4 决赛 1','1/4 决赛 2']);
assert.equal(officialPlayoffDisplayLabel(orderedQuarters[0].match,orderedPlayoffs,false),'Quarterfinal 1');
const edgeIdentity=graph=>graph.edges.map(({from,to,slot})=>`${from}>${to}:${slot}`).sort();
assert.deepEqual(edgeIdentity(orderedPlayoffs),edgeIdentity(layout),
  'chronological display must preserve each verified advancement destination');
assert.deepEqual(
  officialPlayoffLayout([...chronological].reverse()).rounds[0].matches.map(n=>n.match.id),
  orderedQuarters.map(n=>n.match.id),
  'presentation cannot depend on source result order');
const missingKickoff=structuredClone(chronological);
delete missingKickoff.find(m=>m.description==='Q2').startTime;
assert.deepEqual(officialPlayoffLayout(missingKickoff).rounds[0].matches.slice(0,2).map(n=>n.match.description),
  ['Q1','Q2'],'missing kickoff must fail closed to official structural order');
const unrelatedFeeder=structuredClone(chronological);
unrelatedFeeder.find(m=>m.description==='Q2').next.structuralId='unverified';
assert.deepEqual(officialPlayoffLayout(unrelatedFeeder).rounds[0].matches.slice(0,2).map(n=>n.match.description),
  ['Q1','Q2'],'unknown semifinal feeder must not be reordered');
const trace=officialTeamPath(playoffs.matches,'BFX');assert.equal(trace.ids.size,3);assert.equal(trace.slots.size,2);
assert.equal(officialTeamPath(playoffs.matches,'TBD').ids.size,0,'placeholder is not a shared real team');
const lost=structuredClone(playoffs.matches);lost[0].state='completed';lost[0].teams[0].winner=false;assert.equal(officialTeamPath(lost,'BFX').ids.size,1,'eliminated team must not receive a future path');
const assigned=structuredClone(playoffs.matches);assigned[4].teams[0].code='JDG';assert.equal(officialTeamPath(assigned,'BFX').ids.size,1,'confirmed future slot overrides hypothetical progression');
assert.equal(officialPlayoffLayout(playoffs.matches.map(m=>({...m,next:{structuralId:'missing',slot:1}}))).edges.length,0,'missing destinations do not create invented links');
assert.equal(officialMatchLabel(initial.matches[0]),'第 1 场 · 0–0');assert.equal(officialMatchLabel(playoffs.matches[0]),'1/4 决赛 1');
assert.throws(()=>parseOfficialPhase('changed page',DC_PHASES.find(p=>p.key==='playoffs')),/structure_changed/);
assert.equal(new Set(WORLDS_2026_ROSTER).size,19);assert.equal(WORLDS_2026_POOLS.length,4);assert.equal(WORLDS_2026_POOLS.flat().length,16);assert(!WORLDS_2026_POOLS.flat().includes('KC'));
assert(WORLDS_2026_POOLS[1].includes('LOS'),'CBLOL No. 1 must be LOS after the Oct 10 final');
assert.deepEqual(WORLDS_2026_PLAYIN_DRAW.map(({home,away})=>[home,away]),[['FUR','MVK'],['C9','KC']]);
const worlds2026OfficialPlayIn=new Map(WORLDS_2026_PLAYIN_DRAW.map(row=>[row.id,row]));
assert.equal(worlds2026OfficialPlayIn.size,2,'each published official match ID is unique');
assert.deepEqual(
  ['115660588583171786','115660588583040710'].map(id=>{
    const {home,away,startAt}=worlds2026OfficialPlayIn.get(id)||{};
    return {id,home,away,startAt};
  }),
  [
    {id:'115660588583171786',home:'C9',away:'KC',startAt:'2026-10-15T18:00:00Z'},
    {id:'115660588583040710',home:'FUR',away:'MVK',startAt:'2026-10-15T23:00:00Z'},
  ],
  'official team pairing and UTC kickoff must remain attached to the same match ID',
);
assert.match(WORLDS_2026_DRAW_SOURCE,/sheepesports\.com\/en\/articles\/worlds-2026-play-in-draw/);
let status=0;const response={setHeader(){},status(n){status=n;return this},json(){}};await handleLolOfficial({req:{method:'GET',query:{event:'other'}},res:response,pathValue:'lol-event-snapshot'});assert.equal(status,400);await handleLolOfficial({req:{method:'POST',query:{}},res:response,pathValue:'lolesports-news'});assert.equal(status,405);
const hub=fs.readFileSync('src/views/EventHub.vue','utf8');assert.match(hub,/isLolEvent\.value && locale\.value !== "en"/);assert.match(hub,/allowRawFallback: true/);
const readable=fs.readFileSync('src/utils/readableTitles.js','utf8');assert.match(readable,/allowRawFallback: sourceName === "lolesports-news"/);
const staticDay={date:'2026-10-03',items:[{id:'first-day'}],total:1};assert.equal(scopedLolFallbackSchedule(staticDay,'day','2026-10-07').items.length,0);assert.equal(scopedLolFallbackSchedule(staticDay,'day','2026-10-03').items.length,1);assert.equal(scopedLolFallbackSchedule(staticDay,'range','','2026-10-07','2026-10-08').items.length,0);assert.equal(scopedLolFallbackSchedule(staticDay,'all').items.length,1);
console.log('LOL_OFFICIAL_OK: publication evidence, URL scope, lazy rows, per-stage records, format, roster/pools, GET-only and translation gate');

assert.equal(officialStartTime('2026-10-12T09:00:00Z'),'2026-10-12T09:00:00.000Z');
for(const t of ['2026-02-31T09:00:00Z','2026-10-12T24:00:00Z','2026-10-12T09:00:00','not provided'])assert.equal(officialStartTime(t),'','invalid or timezone-free time cannot be guessed');
assert.equal(officialMatchTime({startTime:'2026-10-12T09:00:00Z'}).label,'10/12 17:00');assert.equal(officialMatchTime({}),null);
const timed=structuredClone(f.playoffs);timed[0].startTime='2026-10-12T09:00:00Z';
const repeated=structuredClone(timed[0]);delete repeated.startTime;
assert.equal(parseOfficialPhase(frame('31',[...timed,repeated]),DC_PHASES.find(p=>p.key==='playoffs')).matches[0].startTime,'2026-10-12T09:00:00.000Z','Flight duplicate lacking startTime cannot erase a known date');
const completed={state:'completed',description:'Q1'},winner={code:'BFX',outcome:'win'},loser={code:'JDG',outcome:'loss'};
assert.equal(officialTeamOutcome(completed,winner).label,'胜');assert.equal(officialTeamOutcome(completed,loser,{knockout:true}).label,'淘汰');assert.equal(officialTeamOutcome(completed,winner,{qualification:true}).label,'晋级');
assert.equal(officialTeamOutcome({...completed,description:'Finals'},winner,{knockout:true}).label,'冠军');assert.equal(officialTeamOutcome({...completed,description:'Finals'},loser,{knockout:true}).label,'亚军');
assert.equal(officialTeamOutcome({...completed,state:'unstarted'},winner,{knockout:true}),null);assert.equal(officialTeamOutcome(completed,{code:'BFX',winner:false}),null,'absence of a win is not a confirmed loss');
assert.equal(trace.edges.size,2);assert.ok(!trace.edges.has(`${playoffs.matches[1].structuralId}>${playoffs.matches[4].structuralId}:2`),'opponent feeder is not highlighted');
assert.equal(officialTeamPath(lost,'BFX').edges.size,0);assert.equal(layout.height,OFFICIAL_PLAYOFF_ROW*8);assert.equal(layout.rounds[0].matches.at(-1).y+74<layout.height,true,'last card fits within shared geometry');
console.log('LOL_RESULT_SEMANTICS_OK: real timezone/date, duplicate preservation, confirmed outcome, stage semantics, precise edges and geometry');

const officialDate='2026-10-03T08:00:00.000Z',timeRecord={...f.swiss.find(m=>m.__typename==='Match'),id:'117133805552196841',startTime:officialDate};
const times=parseOfficialMatchTimes(frame('31',[timeRecord,{...timeRecord,id:'not-real'}]),'https://lolesports.com/en-US/results/event/stage/playoffs');
const timeInitial=structuredClone(initial);timeInitial.matches[0].id=timeRecord.id;
assert.equal(times.length,1);assert.equal(enrichOfficialPhaseTimes([timeInitial],times)[0].matches[0].startTime,officialDate);
assert.equal(enrichOfficialPhaseTimes([timeInitial],[...times,{...times[0],startTime:'2026-10-04T08:00:00.000Z'}])[0].matches[0].startTime,'','conflicting cross-phase schedule must not be guessed');
assert.equal(enrichOfficialPhaseTimes([timeInitial],[{...times[0],id:'unrelated'}])[0].matches[0].startTime,'','cross-phase enrichment requires exact match ID');

const officialApi=fs.readFileSync("api/_lol-official.js","utf8");assert.doesNotMatch(officialApi,/^import[^\n]+['"][^'"]+\.mjs['"]/m,"cloud API must not synchronously require ESM-only helpers after compilation");
