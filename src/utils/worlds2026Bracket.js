/**
 * Public-fixture bracket projection for Worlds 2026.
 * Source results remain authoritative. Structural slots convey tournament format,
 * never guessed opponents, scores or advancements.
 */
export const PLAY_IN_LAYOUT = Object.freeze([
  { key: 'upper-semis', slots: 2 },
  { key: 'upper-and-lower', slots: 2 },
  { key: 'lower-final', slots: 1 },
  { key: 'play-in-final', slots: 1 },
]);
export const PLAY_IN_SOURCE_IDS = Object.freeze([
  '115660588583040710', '115660588583171786',
  '115660588583171790', '115660588583171794',
  '115660588583171798', '116299649498303884',
]);
export const PLAY_IN_POSITIONS = Object.freeze([
  [0, 148],    // upper bracket opening series
  [74, 340],  // upper final / separate lower semifinal lane
  [340],      // lower final
  [215],      // deciding final joins upper and lower routes
]);
export const SWISS_RECORD_ROUTE = Object.freeze({
  '1': '0–0',
  '2': '1–0 / 0–1',
  '3': '2–0 / 1–1 / 0–2',
  '4': '2–1 / 1–2',
  '5': '2–2',
});
export function swissRoundByChicagoDate(date) {
  if (date <= '2026-10-23') return '1';
  if (date <= '2026-10-24') return '2';
  if (date <= '2026-10-26') return '3';
  if (date <= '2026-10-30') return '4';
  return '5';
}
export function playInProjection(items) {
  const verified = [...items].filter(item => item?.id && item?.startAt);
  if (verified.length !== 6) return null;
  const byId = new Map(verified.map(item => [String(item.id),item]));
  // The 2026 graph topology is bound to verified source fixtures, not merely
  // "any six matches" that happen to be scheduled in this period.
  // Changed, duplicate or unknown identities fall back to a plain fixture list.
  if (byId.size !== PLAY_IN_SOURCE_IDS.length || !PLAY_IN_SOURCE_IDS.every(id => byId.has(id))) return null;
  const sorted = PLAY_IN_SOURCE_IDS.map(id => byId.get(id));
  // The opening two series share the same verified upper-final/lower-semi
  // destinations. Their provider slot order is not necessarily kickoff order.
  // Reorder only these equivalent opening nodes when BOTH UTC kickoffs parse;
  // keep the remaining bracket identities and all later feeders unchanged.
  const opening = sorted.slice(0, 2);
  const firstKickoff = Date.parse(opening[0].startAt);
  const secondKickoff = Date.parse(opening[1].startAt);
  if (Number.isFinite(firstKickoff) && Number.isFinite(secondKickoff) && firstKickoff !== secondKickoff) {
    opening.sort((a, b) => Date.parse(a.startAt) - Date.parse(b.startAt));
  }
  const display = [...opening, ...sorted.slice(2)];
  return PLAY_IN_LAYOUT.map(({key,slots},index) => {
    const from = [0,2,4,5][index];
    return {key, matches:display.slice(from,from+slots)};
  });
}
// Advance the default view only after the *verified* Riot grand-final result.
// A kickoff date, predicted winner, or incomplete bracket cannot qualify a team.
export function confirmedPlayInWinner(items) {
  const final=playInProjection(items)?.[3]?.matches?.[0];
  return verifiedMatchOutcome(final)?.winner || '';
}

// Swiss match dates are Riot tournament-local (America/Chicago), not the
// viewer's timezone. Query the most recent and next scheduled dates only;
// later draws can arrive before their first match begins.
export const SWISS_SOURCE_DATES_2026=Object.freeze([
  '2026-10-23','2026-10-24','2026-10-25','2026-10-26',
  '2026-10-28','2026-10-29','2026-10-30','2026-10-31',
]);
export const KNOCKOUT_SOURCE_DATES_2026=Object.freeze([
  '2026-11-03','2026-11-04','2026-11-05','2026-11-06',
  '2026-11-07','2026-11-08','2026-11-14',
]);
export function worlds2026KnockoutPlacements(items) {
  const empty = { champion: '', runnerUp: '', semifinalists: [], quarterfinalists: [] };
  if (!Array.isArray(items) || !items.length) return empty;
  const roundOf = (match) => {
    const phase = String(match?.phaseName || '');
    if (/quarter/i.test(phase)) return '1';
    if (/semi/i.test(phase)) return '2';
    if (/final/i.test(phase)) return '3';
    const iso = String(match?.startAt || '').slice(0, 10);
    if (!iso) return '';
    return iso < '2026-11-07' ? '1' : iso < '2026-11-14' ? '2' : '3';
  };
  const qfLosers = new Set(), sfLosers = new Set();
  let champion = '', runnerUp = '';
  for (const match of items) {
    const outcome = verifiedMatchOutcome(match);
    if (!outcome) continue;
    const round = roundOf(match);
    if (round === '1') qfLosers.add(outcome.loser);
    else if (round === '2') sfLosers.add(outcome.loser);
    else if (round === '3') { champion = outcome.winner; runnerUp = outcome.loser; }
  }
  return {
    champion,
    runnerUp,
    semifinalists: [...sfLosers],
    quarterfinalists: [...qfLosers],
  };
}
export function swissReadDates(localDay){
  const dates=SWISS_SOURCE_DATES_2026;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(String(localDay||'')))return [dates[0]];
  const next=dates.findIndex(date=>date>=localDay);
  if(next===-1)return [dates.at(-1)];
  if(next===0)return [dates[0]];
  return [dates[next-1],dates[next]];
}

// Each real scheduled Swiss matchday is read from the trusted same-origin Riot
// endpoint. A partial 13-day range fanout may omit one matchday even though
// all official fixtures exist. Recover only incomplete, already-started rounds
// on their exact Chicago dates; two normal reads, at most five if two old rounds remain incomplete.
export function swissRecoveryReadDates(localDay,items,localDateKey){
  const dates=swissReadDates(localDay);
  if(!/^2026-10-(?:2[3-9]|3[01])$/.test(String(localDay||'')) ||
     !Array.isArray(items)||typeof localDateKey!=='function')return dates;
  const rounds=provisionalSwissMatches(items,localDateKey);
  // Two normal dates plus at most four exact gap dates. A missing
  // historical fixture must not trigger full-stage scans every five minutes.
  const include=date=>{if(dates.length<6&&!dates.includes(date))dates.push(date);};
  // Prioritize CURRENT Round 4 gaps over stale earlier-round gaps so a
  // bounded six-date budget cannot starve today's two BO3 fixtures.
  // Round 4 spans THREE Chicago dates (28/29/30); a rolling two-day window
  // stops asking for Oct 28 once Oct 30 arrives.
  const uniqueByDay=new Map();
  for(const item of items){
    if(item?.phase!=='swiss'||!item.id||!item.startAt||
       !Number.isFinite(Date.parse(item.startAt)))continue;
    const day=localDateKey(item.startAt);
    if(!uniqueByDay.has(day))uniqueByDay.set(day,new Set());
    uniqueByDay.get(day).add(String(item.id));
  }
  for(const day of ['2026-10-28','2026-10-29','2026-10-30']){
    if(localDay>=day&&(uniqueByDay.get(day)?.size||0)<2)include(day);
  }
  if(localDay>='2026-10-24'&&(rounds[1]?.matches.length||0)<8)
    include('2026-10-24');
  // Round 3 spans the 25th and 26th. An announced draw can arrive before
  // the 26th, so preserve this verified prefetch even on the 25th.
  if(localDay>='2026-10-25'&&(rounds[2]?.matches.length||0)<8){
    include('2026-10-25');
    include('2026-10-26');
  }
  return dates;
}

// Source-only completeness check. An official match can temporarily disappear
// from a live schedule response; never treat a 3/4 day as a complete draw or
// fabricate a fourth fixture. The bracket can display a bounded status while
// its existing five-minute Riot refresh continues.
export const SWISS_DAY_EXPECTED_2026=Object.freeze([
  {day:'2026-10-23',count:8,kickoff:'2026-10-23T17:00:00Z'},
  {day:'2026-10-24',count:8,kickoff:'2026-10-24T17:00:00Z'},
  {day:'2026-10-25',count:4,kickoff:'2026-10-25T17:00:00Z'},
  {day:'2026-10-26',count:4,kickoff:'2026-10-26T17:00:00Z'},
  {day:'2026-10-28',count:2,kickoff:'2026-10-28T20:00:00Z'},
  {day:'2026-10-29',count:2,kickoff:'2026-10-29T20:00:00Z'},
  {day:'2026-10-30',count:2,kickoff:'2026-10-30T20:00:00Z'},
  {day:'2026-10-31',count:3,kickoff:'2026-10-31T17:00:00Z'},
]);
export function swissMatchdayShortfalls(items,now=Date.now(),localDateKey){
  if(!Array.isArray(items)||!Number.isFinite(now)||typeof localDateKey!=='function')return [];
  const sets=new Map();
  for(const item of items){
    if(item?.phase!=='swiss'||!item?.id||!item?.startAt||!Number.isFinite(Date.parse(item.startAt)))continue;
    const day=localDateKey(item.startAt);
    if(!sets.has(day))sets.set(day,new Set());
    sets.get(day).add(String(item.id));
  }
  return SWISS_DAY_EXPECTED_2026.filter(({kickoff})=>Date.parse(kickoff)<=now)
    .map(({day,count})=>({day,expected:count,actual:sets.get(day)?.size||0}))
    .filter(item=>item.actual<item.expected);
}

// Merge bounded official reads without dropping other rounds, inventing fixture
// identities or allowing unrelated Play-In data to overwrite Swiss results.
export function mergeOfficialSwissDailySnapshots(existing, incoming) {
  if(!Array.isArray(existing))return [];
  const approved=new Set(existing.filter(item=>item?.phase==='swiss'&&item?.id).map(item=>String(item.id)));
  const allKnownIds=new Set(existing.filter(item=>item?.id).map(item=>String(item.id)));
  const updates=new Map(),duplicates=new Set();
  for(const item of Array.isArray(incoming)?incoming:[]) {
    const id=String(item?.id||'');
    if(item?.phase!=='swiss'||!id)continue;
    if(updates.has(id))duplicates.add(id);
    else updates.set(id,item);
  }
  const named=side=>Boolean(side?.name && side.name!=='TBD');
  const hydrated=existing.map(previous=>{
    const id=String(previous?.id||'');
    if(duplicates.has(id))return previous;
    const next=updates.get(id);
    if(!next||!approved.has(id))return previous;
    // A lagging Riot replica must not erase verified winners or team names.
    if(previous.status==='OFFICIAL'&&next.status!=='OFFICIAL')return previous;
    if(['home','away'].some(side=>named(previous[side])&&!named(next[side])))return previous;
    return next;
  });
  // A later official date read may contain an authentic Riot match ID missing
  // from the first 13-day fanout. Admit it only after strict same-season checks.
  const limits={'1':8,'2':8,'3':8,'4':6,'5':3};
  const chicagoDate=value=>{
    const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',
      year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));
    const get=type=>parts.find(part=>part.type===type)?.value||'';
    return [get('year'),get('month'),get('day')].join('-');
  };
  const roundOf=item=>swissRoundByChicagoDate(chicagoDate(item.startAt));
  const participants=item=>{
    if(!named(item?.home)||!named(item?.away))return [];
    const names=[String(item.home.name).trim().toUpperCase(),
      String(item.away.name).trim().toUpperCase()];
    return names[0]&&names[1]&&names[0]!==names[1]?names:[];
  };
  const pairKey=item=>participants(item).slice().sort().join('|');
  const countByRound=new Map(),pairsByRound=new Map(),teamsByRound=new Map();
  for(const item of hydrated.filter(row=>row?.phase==='swiss'&&row?.startAt)) {
    if(!Number.isFinite(Date.parse(item.startAt)))continue;
    const round=roundOf(item);
    countByRound.set(round,(countByRound.get(round)||0)+1);
    if(!pairsByRound.has(round))pairsByRound.set(round,new Set());
    if(!teamsByRound.has(round))teamsByRound.set(round,new Set());
    if(pairKey(item))pairsByRound.get(round).add(pairKey(item));
    for(const name of participants(item))teamsByRound.get(round).add(name);
  }
  // Full Round 1 = exactly eight source fixtures with 16 distinct teams.
  // Only then use its roster as a strict later-round admission list.
  const firstRoundTeams=new Set();
  let completeFirstRoundFixtures=0;
  for(const fixture of hydrated){
    if(fixture?.phase!=='swiss'||!fixture?.startAt||
       !Number.isFinite(Date.parse(fixture.startAt))||
       roundOf(fixture)!=='1')continue;
    const names=participants(fixture);
    if(names.length!==2)continue;
    completeFirstRoundFixtures++;
    names.forEach(name=>firstRoundTeams.add(name));
  }
  const verifiedTeamField=completeFirstRoundFixtures===8&&firstRoundTeams.size===16
    ?firstRoundTeams:null;
  const additions=[];
  for(const [id,item] of updates) {
    if(allKnownIds.has(id)||duplicates.has(id))continue;
    const startAt=String(item?.startAt||'');
    const start=Date.parse(startAt);
    if(!/^\d{15,21}$/.test(id)||
       !/^2026-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(startAt)||
       !Number.isFinite(start)||start<Date.parse('2026-10-23T00:00:00Z')||
       start>Date.parse('2026-11-01T09:00:00Z')||
       !['SCHEDULED','RUNNING','OFFICIAL'].includes(item.status)||
       !SWISS_SOURCE_DATES_2026.includes(chicagoDate(startAt)))continue;
    const round=roundOf(item),pair=pairKey(item),names=participants(item);
    if(!pair||!limits[round]||(countByRound.get(round)||0)>=limits[round]||
       pairsByRound.get(round)?.has(pair)||
       names.some(name=>teamsByRound.get(round)?.has(name))||
       (verifiedTeamField&&names.some(name=>!verifiedTeamField.has(name))))continue;
    additions.push(item);
    countByRound.set(round,(countByRound.get(round)||0)+1);
    if(!pairsByRound.has(round))pairsByRound.set(round,new Set());
    if(!teamsByRound.has(round))teamsByRound.set(round,new Set());
    pairsByRound.get(round).add(pair);
    for(const name of names)teamsByRound.get(round).add(name);
  }
  return [...hydrated,...additions];
}

export function playInMatchPosition(roundIndex,slot) {
  return PLAY_IN_POSITIONS[roundIndex]?.[slot] ?? 45;
}

// Explicit *format* graph, not confirmed progression. Match identity is
// resolved in playInProjection; edges are never colored as an actual result.
// node = [bracket column, match slot]. Layout matches the 2026 official
// upper/lower double-elimination tournament structure.
// The full topology is retained for verified team-trace logic. The official
// default display renders the FIVE upper/lower advancement feeders only;
// defeat-transfer edges are available only for evidence-based interaction.
export const PLAY_IN_OFFICIAL_EDGES = Object.freeze([
  'upper-a-win', 'upper-b-win', 'lower-semi-win',
  'upper-final-win', 'lower-final-win',
]);
export const PLAY_IN_GRAPH_EDGES = Object.freeze([
  {key:'upper-a-win',from:[0,0],to:[1,0],route:'win'},
  {key:'upper-b-win',from:[0,1],to:[1,0],route:'win'},
  {key:'upper-a-loss',from:[0,0],to:[1,1],route:'loss'},
  {key:'upper-b-loss',from:[0,1],to:[1,1],route:'loss'},
  {key:'lower-semi-win',from:[1,1],to:[2,0],route:'win'},
  {key:'upper-final-loss',from:[1,0],to:[2,0],route:'loss'},
  {key:'upper-final-win',from:[1,0],to:[3,0],route:'win'},
  {key:'lower-final-win',from:[2,0],to:[3,0],route:'win'},
]);

export const PLAY_IN_GRAPH_GEOMETRY = Object.freeze({
  columnWidth:196,
  gap:28,
  cardHeight:98,
  width:868,
  height:455,
});

// Distinguish a real result from a structural possibility. A first loss
// transfers to the lower bracket; it is not the same as elimination.
export function verifiedMatchOutcome(match) {
  if (match?.status !== 'OFFICIAL' || !match.home?.name || !match.away?.name ||
      [match.home.name,match.away.name].some(name=>name==='TBD') ||
      Boolean(match.home.winner) === Boolean(match.away.winner)) return null;
  return {winner:String(match.home.winner?match.home.name:match.away.name).toUpperCase(),
    loser:String(match.home.winner?match.away.name:match.home.name).toUpperCase()};
}
export function playInRouteOutcome(edge,rounds) {
  const match=rounds?.[edge.from[0]]?.matches?.[edge.from[1]];
  const outcome=verifiedMatchOutcome(match);
  return outcome?.[edge.route==='loss'?'loser':'winner'] || '';
}
// One direction marker per *lower-bracket destination*, not one at the end of
// each overlapping source line. This avoids stacking arrows at shared nodes.
export const PLAY_IN_LOSS_DESTINATIONS=Object.freeze([
  {key:'lower-semi',column:1,slot:1},
  {key:'lower-final',column:2,slot:0},
]);
export function playInLossArrowPath(destination) {
  const {columnWidth,gap,cardHeight}=PLAY_IN_GRAPH_GEOMETRY;
  const x=destination.column*(columnWidth+gap);
  const y=playInMatchPosition(destination.column,destination.slot)+cardHeight/2;
  return `M ${x-19} ${y} H ${x-5}`;
}
export function playInGraphEdgePath(edge) {
  const {columnWidth,gap,cardHeight}=PLAY_IN_GRAPH_GEOMETRY;
  const [sourceColumn,sourceSlot]=edge.from;
  const [targetColumn,targetSlot]=edge.to;
  const y0=playInMatchPosition(sourceColumn,sourceSlot)+cardHeight/2;
  const y1=playInMatchPosition(targetColumn,targetSlot)+cardHeight/2;
  const startX=sourceColumn*(columnWidth+gap)+columnWidth;
  const endX=targetColumn*(columnWidth+gap);
  // The official bracket leaves the upper area of column three empty.
  // Both final feeders join at one short vertical stem in the last gap.
  // Both final feeders must bend on the *same* x-coordinate. Previously the
  // upper route used endX-12 (660) while the lower used startX+gap/2 (658),
  // leaving two visually misaligned elbows next to the grand final.
  const turnX=targetColumn===3 ? endX-12 : targetColumn>sourceColumn+1 ? endX-12 : startX+gap/2;
  return `M ${startX} ${y0} H ${turnX} V ${y1} H ${endX}`;
}
export function provisionalSwissMatches(items,localDateKey) {
  const groups=new Map();
  for (const item of items) {
    if (!item?.id || !item?.startAt) continue;
    const sourceRound = Number(item.round);
    const sourceLabel = [item.roundName,item.phaseName,item.description].filter(Boolean).join(' ');
    const explicitRound = /\bround\s*([1-5])\b/i.exec(sourceLabel)?.[1];
    const round = Number.isInteger(sourceRound) && sourceRound>=1 && sourceRound<=5
      ? String(sourceRound) : (explicitRound || swissRoundByChicagoDate(localDateKey(item.startAt)));
    if (!groups.has(round)) groups.set(round, []);
    groups.get(round).push(item);
  }
  return ['1','2','3','4','5'].map(key=>({
    key, matches:(groups.get(key)||[]).sort((a,b)=>a.startAt.localeCompare(b.startAt)),
  }));
}
