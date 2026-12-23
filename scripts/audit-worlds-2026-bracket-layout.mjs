import assert from 'node:assert/strict';
import './audit-worlds-swiss-progression.mjs';
import {readFileSync} from 'node:fs';
import {playInProjection, confirmedPlayInWinner, mergeOfficialSwissDailySnapshots, swissMatchdayShortfalls, playInMatchPosition, playInGraphEdgePath, PLAY_IN_SOURCE_IDS, PLAY_IN_GRAPH_EDGES, PLAY_IN_OFFICIAL_EDGES, PLAY_IN_GRAPH_GEOMETRY, verifiedMatchOutcome, playInRouteOutcome, provisionalSwissMatches, swissRoundByChicagoDate, swissReadDates, swissRecoveryReadDates, SWISS_SOURCE_DATES_2026, PLAY_IN_LAYOUT, SWISS_RECORD_ROUTE} from '../src/utils/worlds2026Bracket.js';
// Official opening matches: C9–KC kicks off at 18:00Z, FUR–MVK at 23:00Z.
// The source slot IDs are intentionally NOT chronologically ordered.
const dates=['2026-10-15T23:00:00Z','2026-10-15T18:00:00Z','2026-10-16T18:00:00Z','2026-10-16T23:00:00Z','2026-10-17T18:00:00Z','2026-10-18T18:00:00Z'];
const playFixtures=dates.map((startAt,i)=>({id:PLAY_IN_SOURCE_IDS[i],startAt,status:'SCHEDULED',home:{name:i<2?'Verified team':'TBD'},away:{name:'TBD'}}));
const play=playInProjection([...playFixtures].reverse());
assert.deepEqual(play?.map(x=>x.matches.length),[2,2,1,1]);
assert.deepEqual(play?.flatMap(x=>x.matches.map(m=>m.id)),[
  PLAY_IN_SOURCE_IDS[1], PLAY_IN_SOURCE_IDS[0], ...PLAY_IN_SOURCE_IDS.slice(2),
], 'the opening cards must display C9–KC (02:00 Beijing) before FUR–MVK (07:00 Beijing)');
assert.deepEqual(playInProjection(playFixtures)?.[0].matches.map(m=>m.id),play[0].matches.map(m=>m.id),
  'opening display order must be independent of API payload order');
const invalidKickoff=playFixtures.map(item=>({...item}));
invalidKickoff[0].startAt='undated';
assert.deepEqual(playInProjection(invalidKickoff)?.[0].matches.map(m=>m.id),PLAY_IN_SOURCE_IDS.slice(0,2),
  'missing valid kickoff evidence must retain the original structural slot order');
const sameKickoff=playFixtures.map(item=>({...item,startAt:'2026-10-15T18:00:00Z'}));
assert.deepEqual(playInProjection(sameKickoff)?.[0].matches.map(m=>m.id),PLAY_IN_SOURCE_IDS.slice(0,2),
  'equal UTC kickoffs must retain deterministic structural order');
assert.deepEqual(PLAY_IN_LAYOUT.map(x=>x.slots),[2,2,1,1]);
// The default tab switches only on the Riot-confirmed grand-final result.
const completedFinal=playFixtures.map((item,index)=>index===5
  ?{...item,status:'OFFICIAL',home:{name:'KC',winner:true},away:{name:'MVK',winner:false}}
  :item);
assert.equal(confirmedPlayInWinner(completedFinal),'KC');
assert.equal(confirmedPlayInWinner(completedFinal.map(item=>({...item,status:'SCHEDULED'}))),'',
  'a draw date alone must not claim that the Play-In winner is official');
assert.equal(confirmedPlayInWinner([...completedFinal,{id:'unrecognized',startAt:'2026-10-19T02:00:00Z'}]),'',
  'unknown bracket identities must fail closed rather than advance a team');
// First-round refresh must only update source-backed existing fixture IDs.
const originalSwiss=[
  {id:'round1-a',phase:'swiss',startAt:'2026-10-23T17:00:00Z',home:{name:'TBD'},away:{name:'TBD'}},
  {id:'round2-b',phase:'swiss',startAt:'2026-10-24T17:00:00Z',home:{name:'TBD'},away:{name:'TBD'}},
  {id:'play-in',phase:'play-in',startAt:'2026-10-18T18:00:00Z',home:{name:'KC'},away:{name:'MVK'}},
];
const incoming=[
  {id:'round1-a',phase:'swiss',startAt:'2026-10-23T17:00:00Z',home:{name:'AL'},away:{name:'DK'}},
  {id:'unknown',phase:'swiss',home:{name:'BLG'},away:{name:'T1'}},
  {id:'play-in',phase:'swiss',home:{name:'FUR'},away:{name:'KC'}},
];
const refreshedSwiss=mergeOfficialSwissDailySnapshots(originalSwiss,incoming);
assert.deepEqual(refreshedSwiss[0].home.name,'AL');
assert.deepEqual(refreshedSwiss.slice(1),originalSwiss.slice(1),'unrelated rounds and Play-In are unchanged');
assert.equal(refreshedSwiss.length,originalSwiss.length,'an untrusted/undated source ID cannot create a fixture');
assert.deepEqual(mergeOfficialSwissDailySnapshots(originalSwiss,null),originalSwiss);

const confirmedSwiss={id:'confirmed',phase:'swiss',status:'OFFICIAL',home:{name:'KC',result:'1'},away:{name:'T1',result:'0'}};
const staleSwiss={...confirmedSwiss,status:'SCHEDULED',home:{name:'TBD'},away:{name:'TBD'}};
assert.strictEqual(mergeOfficialSwissDailySnapshots([confirmedSwiss],[staleSwiss])[0],confirmedSwiss,
  'stale source replicas must not erase confirmed winners or official status');
const scheduledNamed={...confirmedSwiss,status:'SCHEDULED'};
assert.strictEqual(mergeOfficialSwissDailySnapshots([scheduledNamed],[staleSwiss])[0],scheduledNamed,
  'an empty new pairing must not erase earlier published team names');
assert.strictEqual(mergeOfficialSwissDailySnapshots([scheduledNamed],[scheduledNamed,staleSwiss])[0],scheduledNamed,
  'duplicate conflicting IDs are ambiguous and must retain the last verified snapshot');
assert.equal(mergeOfficialSwissDailySnapshots([staleSwiss],[scheduledNamed])[0].home.name,'KC',
  'once both official source team names appear, the bracket must update');



// Regression for the exact user-visible Round 2 gap: the authoritative date
// read has eight uniquely identified matches, initial stage fanout only seven.
// These are test-only fixtures, not manually published Riot result records.
const swissR2Pairs=[
  ['AL','TES'],['CFO','MKOI'],['G2','LOS'],['LYON','KC'],
  ['TSW','IG'],['GEN','HLE'],['T1','DK'],['TLAW','BLG'],
];
const officialSecond=swissR2Pairs.map(([home,away],index)=>({
  id:String(116299649498303900n+BigInt(index)),
  phase:'swiss',status:'SCHEDULED',
  startAt:new Date(Date.parse('2026-10-24T17:00:00Z')+index*3600000).toISOString(),
  home:{name:home},away:{name:away},
}));
for(let omitted=0;omitted<8;omitted++){
  const initial=officialSecond.filter((_,i)=>i!==omitted);
  const recovered=mergeOfficialSwissDailySnapshots(initial,officialSecond);
  assert.equal(recovered.length,8,'any of eight missing official ID positions must recover');
  assert.deepEqual(new Set(recovered.map(item=>item.id)),
    new Set(officialSecond.map(item=>item.id)),'no other match may be lost');
  assert.deepEqual(mergeOfficialSwissDailySnapshots(recovered,officialSecond),recovered,
    'an unchanged authoritative date read must be idempotent');
}
assert.equal(officialSecond.at(-1).startAt,'2026-10-25T00:00:00.000Z');
const initialSeven=officialSecond.slice(0,7),last=officialSecond.at(-1);
const attempt=item=>mergeOfficialSwissDailySnapshots(initialSeven,[item]).length;
assert.equal(attempt({...last,id:'fake-ID'}),7,'numeric official match identity required');
assert.equal(attempt({...last,phase:'play-in'}),7,'reject other event stages');
assert.equal(attempt({...last,startAt:'2026-10-27T17:00:00Z'}),7,'reject unscheduled local date');
assert.equal(attempt({...last,startAt:'2026-11-18T00:00:00Z'}),7,'reject later seasons');
assert.equal(attempt({...last,status:'UNOFFICIAL'}),7,'reject non-official statuses');
assert.equal(attempt({...last,home:{name:'TBD'}}),7,'reject unknown team additions');
assert.equal(attempt({...last,home:{name:'AL'},away:{name:'TES'}}),7,'reject duplicate pair');
assert.equal(attempt({...last,home:{name:'AL'}}),7,'reject the same team twice in Round 2');
assert.equal(mergeOfficialSwissDailySnapshots(initialSeven,[last,last]).length,7,
  'conflicting duplicated source IDs must fail closed');
assert.equal(mergeOfficialSwissDailySnapshots(officialSecond,[{...last,id:'116299649498303999'}]).length,8,
  'Round 2 capacity must never exceed eight');
// Only a FULL 8-match first round may establish the 16-team entrant set.
const r1Pool=['AL','TES','CFO','MKOI','G2','LOS','LYON','KC','TSW','IG','GEN','HLE','T1','DK','TLAW','BLG'];
const firstRoundPool=r1Pool.slice(0,8).map((home,index)=>({
  id:String(115660588583190000n+BigInt(index)),
  phase:'swiss',status:'OFFICIAL',
  startAt:new Date(Date.parse('2026-10-23T17:00:00Z')+index*3600000).toISOString(),
  home:{name:home},away:{name:r1Pool[index+8]},
}));
assert.equal(mergeOfficialSwissDailySnapshots(firstRoundPool.concat(initialSeven),[last]).length,16);
assert.equal(mergeOfficialSwissDailySnapshots(firstRoundPool.concat(initialSeven),[
  {...last,home:{name:'NOTQUALIFIED'},away:{name:'TLAW'}}
]).length,15,'a non-participant cannot be added after Round 1 proves the entrant field');
const bracketSource=readFileSync('src/components/Worlds2026Bracket.vue','utf8');
// The next Swiss round has eight actual source fixtures spread across TWO
// Chicago dates (four on Oct25, four on Oct26). At Oct25 current polling reads
// Oct24/25, so recovering a missing Oct26 fanout must be explicit and bounded.
const chicagoKey=time=>{
  const fields=new Intl.DateTimeFormat('en-US',{
    timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit',
  }).formatToParts(new Date(time));
  return ['year','month','day'].map(key=>fields.find(part=>part.type===key)?.value).join('-');
};
const swissR3Pairs=[
  ['HLE','IG'],['TES','G2'],['MKOI','DK'],['GEN','LYON'],
  ['CFO','T1'],['BLG','KC'],['LOS','TSW'],['TLAW','AL'],
];
const officialThird=swissR3Pairs.map(([home,away],index)=>({
  id:String(116299649498304000n+BigInt(index)),
  phase:'swiss',status:'SCHEDULED',
  startAt:new Date(Date.parse(index<4?'2026-10-25T17:00:00Z':'2026-10-26T17:00:00Z')
    +(index%4)*3600000).toISOString(),
  home:{name:home},away:{name:away},
}));
assert.deepEqual(swissReadDates('2026-10-25'),['2026-10-24','2026-10-25'],
  'ordinary two-day polling cannot read all Round 3 fixtures on October 25');
const thirdPartial=[...officialSecond,...officialThird.slice(0,4)];
assert.deepEqual(swissRecoveryReadDates('2026-10-25',thirdPartial,chicagoKey),
  ['2026-10-24','2026-10-25','2026-10-26'],
  'four missing official Round 3 matches must request only the missing Chicago date');
const restoredThird=mergeOfficialSwissDailySnapshots(thirdPartial,officialThird.slice(4));
assert.equal(restoredThird.length,16,'Round 2 and Round 3 must preserve sixteen Riot fixtures');
assert.equal(provisionalSwissMatches(restoredThird,chicagoKey)[2].matches.length,8,
  'Round 3 must show eight different real source slots');
assert.deepEqual(swissRecoveryReadDates('2026-10-25',restoredThird,chicagoKey),
  ['2026-10-24','2026-10-25'],
  'once Round 3 is 8/8, extra Oct26 reads must stop');
assert.deepEqual(swissRecoveryReadDates('2026-10-27',thirdPartial,chicagoKey),
  ['2026-10-26','2026-10-28','2026-10-25'],
  'a still incomplete Round 3 must recover its missing earlier Chicago date');
const bothIncomplete=[...officialSecond.slice(0,7),...officialThird.slice(0,4)];
assert.deepEqual(swissRecoveryReadDates('2026-10-27',bothIncomplete,chicagoKey),
  ['2026-10-26','2026-10-28','2026-10-24','2026-10-25'],
  'a dual-round recovery stays within four exact official dates');
assert.deepEqual(swissRecoveryReadDates('2026-10-23',bothIncomplete,chicagoKey),
  ['2026-10-23'],'do not poll future rounds before their official source day');
assert.deepEqual(swissRecoveryReadDates('2026-10-30',bothIncomplete,chicagoKey),
  ['2026-10-29','2026-10-30','2026-10-28','2026-10-24','2026-10-25','2026-10-26'],
  'across three incomplete rounds, prioritize current dates within six source reads');
assert.deepEqual(swissRecoveryReadDates('2026-11-01',bothIncomplete,chicagoKey),
  ['2026-10-31'],'no indefinite polling beyond the Swiss stage');
// Round 4 has six real source slots across three distinct Chicago days.
// Oct 28 can disappear from a rolling two-day poll on Oct 30; a later
// official day read MUST be allowed to re-admit only its verified Riot IDs.
const roundFourSources=[
 ['2026-10-28','MKOI','T1'],['2026-10-28','LYON','IG'],
 ['2026-10-29','CFO','KC'],['2026-10-29','BLG','TES'],
 ['2026-10-30','TLAW','LOS'],['2026-10-30','G2','HLE']
].map(([day,home,away],index)=>({
 id:String(115660540726095061n+BigInt(index*4)),phase:'swiss',status:'SCHEDULED',
 startAt:day+'T'+(index%2?'23:00:00Z':'20:00:00Z'),
 home:{name:home},away:{name:away}
}));
const allEarlierSwiss=[...officialSecond,...officialThird];
const roundFourComplete=[...allEarlierSwiss,...roundFourSources];
assert.deepEqual(swissRecoveryReadDates('2026-10-30',roundFourComplete,chicagoKey),
  ['2026-10-29','2026-10-30'],
  'complete Round 4 should not waste old-day network reads');
const missedOct28=roundFourComplete.filter(x=>x.id!==roundFourSources[0].id);
assert.deepEqual(swissRecoveryReadDates('2026-10-30',missedOct28,chicagoKey),
  ['2026-10-29','2026-10-30','2026-10-28'],
  'Round 4 missing Oct 28 must recover it on Oct 30');
const missedOct28And29=roundFourComplete.filter(x=>
  x.id!==roundFourSources[0].id&&x.id!==roundFourSources[2].id);
assert.deepEqual(swissRecoveryReadDates('2026-10-31',missedOct28And29,chicagoKey),
  ['2026-10-30','2026-10-31','2026-10-28','2026-10-29'],
  'Round 4 must revisit both earlier missing days during the Round 5 draw');
assert.deepEqual(swissRecoveryReadDates('2026-10-28',missedOct28,chicagoKey),
  ['2026-10-26','2026-10-28'],
  'do not read future Oct 29/30 on Oct 28');
assert.ok(swissRecoveryReadDates('2026-10-30',bothIncomplete,chicagoKey).length<=6,
  'official gaps must never turn the five-minute poll into full-stage fanout');
assert.deepEqual(swissRecoveryReadDates('2026-10-31',bothIncomplete,chicagoKey),
  ['2026-10-30','2026-10-31','2026-10-28','2026-10-29','2026-10-24','2026-10-25'],
  'persistent older-round gaps must never starve missing Round 4 matchdays');
assert.equal(mergeOfficialSwissDailySnapshots(missedOct28,[roundFourSources[0]]).length,
  roundFourComplete.length,'trusted Round 4 match ID is re-admitted when its day reappears');
assert.ok(bracketSource.includes("swissRecoveryReadDates(chicagoDate(now),data.value.swiss.items,chicagoDate)"),
  'the visual bracket must use bounded official recovery dates');
assert.ok(bracketSource.includes("watch(()=>Boolean(data.value.swiss?.items?.length)"),
  'first completed stage read must initiate missing-fixture reconciliation');

assert.equal(playInMatchPosition(1,1),340);
assert.equal(playInProjection(playFixtures.slice(0,5)),null,'incomplete fixture coverage must not invent a sixth match');
assert.equal(playInProjection([...playFixtures,{id:'unexpected-new',startAt:'2026-10-19T12:00:00Z'}]),null,'changed format must not silently drop extra source fixtures');
assert.equal(playInProjection(playFixtures.map((f,i)=>({...f,id:'new-'+i}))),null,'unrecognized fixture identities must not inherit the old topology');
assert.equal(playInProjection([...playFixtures.slice(0,5),{...playFixtures[0]}]),null,'duplicate match IDs must not be accepted');
const expectedRoutes=[
  ['upper-a-win','win',0,1],['upper-b-win','win',0,1],
  ['upper-a-loss','loss',0,1],['upper-b-loss','loss',0,1],
  ['lower-semi-win','win',1,2],['upper-final-loss','loss',1,2],
  ['upper-final-win','win',1,3],['lower-final-win','win',2,3],
];
assert.equal(PLAY_IN_GRAPH_EDGES.length,8,'The upper-final winner must connect directly to grand final');
assert.deepEqual(PLAY_IN_GRAPH_EDGES.map(e=>[e.key,e.route,e.from[0],e.to[0]]),expectedRoutes);
assert.equal(PLAY_IN_GRAPH_GEOMETRY.width,868);
assert.equal(PLAY_IN_GRAPH_GEOMETRY.height,455);
assert.deepEqual(PLAY_IN_OFFICIAL_EDGES,["upper-a-win","upper-b-win","lower-semi-win","upper-final-win","lower-final-win"]);
assert.equal(PLAY_IN_GRAPH_EDGES.filter(x=>PLAY_IN_OFFICIAL_EDGES.includes(x.key)).length,5,'Only five official-style advancement feeders on the base diagram');
assert.equal(verifiedMatchOutcome({status:'SCHEDULED',home:{name:'FUR',winner:true},away:{name:'KC'}}),null,'Scheduled winner flags may not imply a result');
assert.equal(verifiedMatchOutcome({status:'UNOFFICIAL',home:{name:'FUR',winner:true},away:{name:'KC'}}),null,'Unverified data must not assert advancement');
const official={status:'OFFICIAL',home:{name:'FUR',winner:true},away:{name:'KC',winner:false}};
assert.deepEqual(verifiedMatchOutcome(official),{winner:'FUR',loser:'KC'});
const decided=play.map(round=>({...round,matches:round.matches.map(match=>({...match,status:'SCHEDULED'}))}));
assert.equal(playInRouteOutcome(PLAY_IN_GRAPH_EDGES[0],decided),'');
decided[0].matches[0]= {...official,id:PLAY_IN_SOURCE_IDS[0],startAt:dates[0]};
assert.equal(playInRouteOutcome(PLAY_IN_GRAPH_EDGES[0],decided),'FUR');
assert.equal(playInRouteOutcome(PLAY_IN_GRAPH_EDGES[2],decided),'KC');
for(const edge of PLAY_IN_GRAPH_EDGES){
  const match=play[edge.from[0]].matches[edge.from[1]];
  const destination=play[edge.to[0]].matches[edge.to[1]];
  assert.ok(match?.id && destination?.id,'Every structural edge must connect existing source fixtures');
  assert.match(playInGraphEdgePath(edge),/^M \d+ [\d.]+ H \d+ V [\d.]+ H \d+$/);
}
const grandFinalRoutes=PLAY_IN_GRAPH_EDGES.filter(edge=>['upper-final-win','lower-final-win'].includes(edge.key))
  .map(edge=>playInGraphEdgePath(edge));
const grandFinalBends=grandFinalRoutes.map(path=>Number(path.match(/ H (\d+) V /)?.[1]));
assert.deepEqual(grandFinalBends,[660,660],'Both grand-final feeders must turn on the exact same vertical guide, without a 2px kink');
assert.equal(PLAY_IN_GRAPH_EDGES.find(e=>e.key==='upper-final-win')?.to[0],3);
assert.equal(PLAY_IN_GRAPH_EDGES.find(e=>e.key==='upper-final-loss')?.to[0],2);
const chicago=value=>{const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));const field=key=>parts.find(p=>p.type===key)?.value;return [field('year'),field('month'),field('day')].join('-');};
// Official stage fixture calendar: 8+8+8+6+3. Assign by the tournament-local day,
// not the reader's display timezone. No synthetic teams or round results.
const cohorts=[['2026-10-23',8],['2026-10-24',8],['2026-10-25',4],['2026-10-26',4],['2026-10-28',2],['2026-10-29',2],['2026-10-30',2],['2026-10-31',3]];
const auditSourceDays=cohorts.flatMap(([day,count])=>Array.from({length:count},(_,i)=>({
  id:day+'-'+i,phase:'swiss',startAt:day+'T20:00:00Z',home:{name:'TBD'},away:{name:'TBD'}
})));
const missingLiveMatch=auditSourceDays.filter(row=>row.id!=='2026-10-26-2');
assert.deepEqual(swissMatchdayShortfalls(missingLiveMatch,Date.parse('2026-10-26T20:30:00Z'),chicago),
  [{day:'2026-10-26',expected:4,actual:3}],
  'Worlds R3 day two must visibly report a missing official live fixture');
assert.deepEqual(swissMatchdayShortfalls(auditSourceDays,Date.parse('2026-10-26T20:30:00Z'),chicago),[],
  'all eight official Round 3 fixtures must clear the source-completeness notice');
assert.deepEqual(swissMatchdayShortfalls(missingLiveMatch,Date.parse('2026-10-26T16:59:00Z'),chicago),[],
  'future matchday is not yet a source completeness failure');
assert.deepEqual(swissMatchdayShortfalls([...missingLiveMatch,missingLiveMatch.at(-1)],
  Date.parse('2026-10-26T20:30:00Z'),chicago),[{day:'2026-10-26',expected:4,actual:3}],
  'duplicate Riot fixture IDs must not inflate a matchday count');
assert.equal(swissMatchdayShortfalls(null,Date.now(),chicago).length,0,
  'failed source response must not masquerade as an observed empty schedule');
const rounds=provisionalSwissMatches(cohorts.flatMap(([date,count])=>Array.from({length:count},(_,i)=>({id:date+'-'+i,startAt:date+'T20:00:00Z',home:{name:'TBD'},away:{name:'TBD'}}))),chicago);
assert.deepEqual(rounds.map(x=>x.key),['1','2','3','4','5']);
assert.deepEqual(rounds.map(x=>x.matches.length),[8,8,8,6,3]); // Official Swiss bracket: 3+3 Round 4, then three 2-2 deciders.
assert.equal(swissRoundByChicagoDate('2026-10-31'),'5');

assert.deepEqual(SWISS_SOURCE_DATES_2026,['2026-10-23','2026-10-24','2026-10-25','2026-10-26','2026-10-28','2026-10-29','2026-10-30','2026-10-31']);
for (const [day,expected] of [
  ['2026-10-19',['2026-10-23']],
  ['2026-10-23',['2026-10-23']],
  ['2026-10-24',['2026-10-23','2026-10-24']],
  ['2026-10-27',['2026-10-26','2026-10-28']],
  ['2026-10-31',['2026-10-30','2026-10-31']],
  ['2026-11-01',['2026-10-31']],
  ['invalid-date',['2026-10-23']],
]) assert.deepEqual(swissReadDates(day),expected,'bounded source dates for '+day);
assert.ok(swissReadDates('2026-10-25').length<=2,'never trigger full tournament scans');

assert.equal(SWISS_RECORD_ROUTE['5'],'2–2');
const vue=readFileSync('src/components/Worlds2026Bracket.vue','utf8');
const guide=readFileSync('src/components/Worlds2026Guide.vue','utf8');
assert.ok(vue.includes('playInProjection(')&&vue.includes('provisionalSwissMatches('));

// Check timer, visibility/BFCache refresh and bounded official source reads.
// Do not replace real source data with synthetic Swiss opponent predictions.
for(const expected of [
  "confirmedPlayInWinner(matches)",
  "const SWISS_DRAW_POLL_MS=5*60_000",
  "swissRecoveryReadDates(chicagoDate(now),data.value.swiss.items,chicagoDate)",
  "Promise.allSettled(dates.map(date=>",
  "getEventSchedule('worlds-2026',{date,locale:props.locale,limit:0,force:true})",
  "mergeOfficialSwissDailySnapshots(current.items,trusted)",
  "document.addEventListener('visibilitychange',onSwissVisibility)",
  "document.removeEventListener('visibilitychange',onSwissVisibility)",
  "window.addEventListener('pageshow',onSwissPageShow)",
  "window.removeEventListener('pageshow',onSwissPageShow)",
  "if(event.persisted)void refreshSwissDrawIfVisible()",
  "if(swissPollTimer)clearInterval(swissPollTimer)",
])assert.ok(vue.includes(expected),'automatic verified Swiss synchronization missing: '+expected);
assert.ok(vue.includes('const awaitingSwissDraw=computed('));
assert.ok(vue.includes('role="status">{{ copy.pendingDraw }}</p>'));

assert.ok(vue.includes('wb-playin-route-map')&&vue.includes('playInGraphEdgePath(edge)')&&vue.includes('wb-swiss-group-heading')&&vue.includes('is-knockout'));
assert.ok(vue.includes('wb-official-playin-heads')&&vue.includes('visiblePlayInEdges')&&vue.includes('isTrackedPlayInEdge(edge)')&&vue.includes('knockoutPairTrackedPath('));
assert.ok(!vue.includes('class="wb-loss-direction"'),'Unconfirmed lower-bracket arrows must not clutter the official-style default');
assert.ok(vue.includes('repeat(4,196px)')&&vue.includes('repeat(3,210px)'),'Official bracket stages need compact consistent card columns');
assert.ok(vue.includes('.wb-playin-route-map path[data-route="win"].is-verified')&&vue.includes('.wb-playin-route-map path.is-tracked'),'Result and user tracking must be distinct visual layers');
for(const forbidden of ['不预填队伍','不生成假晋级路线','No fabricated teams','待官方排定','仅展示官方已公布','structuralNotice']){
  assert.ok(!vue.includes(forbidden),'Internal editorial/validation language must not leak to UI: '+forbidden);
}
assert.ok(!guide.includes('<p class="wg-note">{{ c.statusDisclaimer }}</p>'));
const css=readFileSync('src/views/EventHub.vue','utf8');
assert.ok(css.includes('height:auto;box-sizing:border-box;max-height:none;min-height:0;overflow:hidden;align-self:stretch'));
assert.ok(css.includes('flex:1 1 0;min-width:0;min-height:0;max-height:none;'));
console.log('WORLDS_2026_BRACKET_LAYOUT_OK: play-in 2/2/1/1, Swiss rounds 1-5, fixture-only, stage visuals and no leaked engineer copy');
