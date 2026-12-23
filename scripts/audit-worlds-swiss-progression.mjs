import assert from 'node:assert/strict';
import fs from 'node:fs';
import {projectWorldsSwissProgress,swissMatchGroup,swissMatchDecision} from '../src/utils/worldsSwissProgress.mjs';
const done=(id,home,away,winner)=>({id,phase:'swiss',status:'OFFICIAL',
  startAt:'2026-10-25T18:00:00Z',home:{name:home,winner:winner===home},
  away:{name:away,winner:winner===away}});
const next=(id,home,away)=>({id,phase:'swiss',status:'SCHEDULED',
  startAt:'2026-10-28T20:00:00Z',home:{name:home},away:{name:away}});
const stages=[
{key:'1',matches:[
done('r1-gen','GEN','IG','GEN'),done('r1-hle','HLE','TES','HLE'),
done('r1-mkoi','MKOI','BLG','MKOI'),done('r1-kc','KC','AL','KC'),
done('r1-dk','DK','G2','DK'),done('r1-cfo','CFO','TLAW','CFO'),
done('r1-t1','T1','LOS','T1'),done('r1-lyon','LYON','TSW','LYON')]},
{key:'2',matches:[
done('r2-tes','TES','AL','TES'),done('r2-mkoi','MKOI','CFO','MKOI'),
done('r2-g2','G2','LOS','G2'),done('r2-lyon','LYON','KC','LYON'),
done('r2-ig','IG','TSW','IG'),done('r2-gen','GEN','HLE','GEN'),
done('r2-dk','DK','T1','DK'),done('r2-blg','BLG','TLAW','BLG')]},
{key:'3',matches:[
done('r3-ig','IG','HLE','IG'),done('r3-tes','TES','G2','TES'),
done('r3-dk','MKOI','DK','DK'),done('r3-gen','LYON','GEN','GEN'),
done('r3-t1','T1','CFO','T1'),done('r3-blg','BLG','KC','BLG'),
done('r3-los','TSW','LOS','LOS'),done('r3-tlaw','AL','TLAW','TLAW')]},
{key:'4',matches:[
next('r4-a','MKOI','T1'),next('r4-b','LYON','IG'),
next('r4-c','CFO','KC'),next('r4-d','BLG','TES'),
next('r4-e','TLAW','LOS'),next('r4-f','G2','HLE')]},
{key:'5',matches:[next('r5-a','TBD','TBD')]}];
const progress=projectWorldsSwissProgress(stages);
assert.deepEqual(progress.qualified.sort(),['DK','GEN']);
assert.deepEqual(progress.eliminated.sort(),['AL','TSW']);
assert.equal(swissMatchGroup(progress,stages[2].matches[2]),'2–0');
assert.equal(swissMatchGroup(progress,stages[2].matches[0]),'1–1');
assert.equal(swissMatchGroup(progress,stages[2].matches[6]),'0–2');
assert.deepEqual([...new Set(progress.groupedRounds.get('3').map(x=>swissMatchGroup(progress,x)))],['2–0','1–1','0–2']);
assert.deepEqual([...new Set(progress.groupedRounds.get('4').map(x=>swissMatchGroup(progress,x)))],['2–1','1–2']);
assert.equal(swissMatchGroup(progress,stages[4].matches[0]),'','TBD must never get a fabricated record');
assert.equal(swissMatchDecision(progress,stages[2].matches[2],stages[2].matches[2].away),'qualified');
assert.equal(swissMatchDecision(progress,stages[2].matches[7],stages[2].matches[7].home),'eliminated');
assert.equal(swissMatchDecision(progress,stages[3].matches[0],stages[3].matches[0].home),'','future winners cannot qualify');
const invalid=stages.map(x=>({...x,matches:x.matches.map(m=>({...m}))}));
invalid[2].matches[2].status='SCHEDULED';
assert.ok(!projectWorldsSwissProgress(invalid).qualified.includes('DK'),
  'official provenance required before declaring a team qualified');
// A duplicated Riot match in one round must not award two victories.
const copied=stages.map(r=>({...r,matches:[...r.matches]}));
copied[2].matches.push({...copied[2].matches[2],id:'duplicate-r3-dk'});
assert.deepEqual(projectWorldsSwissProgress(copied).qualified.sort(),['DK','GEN']);
const wrongPhase=stages.map(r=>({...r,matches:[...r.matches]}));
wrongPhase[2].matches[2]={...wrongPhase[2].matches[2],phase:'play-in'};
assert.ok(!projectWorldsSwissProgress(wrongPhase).qualified.includes('DK'),
  'a valid win from a different phase is not a Swiss advancement');
const view=fs.readFileSync('src/components/Worlds2026Bracket.vue','utf8');
for(const token of ['swissSortedMatches(round)','wb-swiss-group-heading','swissDecision(match,side)',
  'swissProgress.qualified','swissProgress.eliminated','wb-playin-complete','verifiedPlayInWinner'])
 assert.ok(view.includes(token),'missing live bracket Swiss status '+token);
assert.ok(!view.includes('swissRecordText(round.key).split'), 'visual record labels must partition actual matches');
assert.ok(view.includes('v-if="swissGroupLabel(match)"'),'pending fifth-round groups must not duplicate the same placeholder description');
console.log('WORLDS_SWISS_PROGRESS_OK: 2 qualified, 2 eliminated, 3 record groups in R3, 2 in R4, no pending result inference');
