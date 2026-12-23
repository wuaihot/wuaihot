import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifiedWorlds2026BilibiliReplay,
  verifiedWorlds2026BilibiliReplayFromLpl} from '../src/utils/worlds2026VerifiedReplays.js';
import {normalizeLplWorlds2026Snapshot} from '../src/utils/worldsLplSchedule.js';

const official = (id,kickoff,home,away,hScore,aScore) => ({
  id,status:'OFFICIAL',startAt:kickoff,
  home:{name:home,result:String(hScore),winner:hScore>aScore},
  away:{name:away,result:String(aScore),winner:aScore>hScore},
});
const verified=[
  official('115660588583171786','2026-10-15T18:00:00Z','KC','C9',3,2),
  official('115660588583040710','2026-10-15T23:00:00Z','MVK','FUR',3,0),
  official('115660588583171790','2026-10-16T18:00:00Z','KC','MVK',3,0),
  official('115660588583171794','2026-10-16T23:00:00Z','FUR','C9',3,1),
  official('115660588583171798','2026-10-17T18:00:00Z','MVK','FUR',3,1),
  official('116299649498303884','2026-10-18T18:00:00Z','KC','MVK',3,0),
];
const urls=[
  'https://www.bilibili.com/video/BV1qrJm6EE6J/',
  'https://www.bilibili.com/video/BV1y8JS6eEtZ/',
  'https://www.bilibili.com/video/BV1XjJb6XEGU/',
  'https://www.bilibili.com/video/BV1LoJh6PENc/',
  'https://www.bilibili.com/video/BV15VJ66sEvH/',
  'https://www.bilibili.com/video/BV1STnL6LEiW/',
];
for(let i=0;i<verified.length;i++)
  assert.equal(verifiedWorlds2026BilibiliReplay(verified[i]),urls[i],
    'verified Riot completed fixture must bind only to its broadcaster full replay');

// Double-provider evidence: LPL's official 246 scoreboard has independent
// match IDs and results. The video link remains bound to the Riot fixture, not
// to an unstable title search or a guessed generic Bilibili game category.
const lpl={
  status:'0',lastUpTime:'2026-10-18 09:30:09',
  msg:[
    {GameId:'246',bMatchId:'13608',MatchDate:'2026-10-16 02:00:00',
      TeamShortNameA:'C9',TeamShortNameB:'KC',MatchStatus:'3',ScoreA:'2',ScoreB:'3',NewsId:'81449'},
    {GameId:'246',bMatchId:'13609',MatchDate:'2026-10-16 07:00:00',
      TeamShortNameA:'FUR',TeamShortNameB:'MVK',MatchStatus:'3',ScoreA:'0',ScoreB:'3',NewsId:'81452'},
    {GameId:'246',bMatchId:'13610',MatchDate:'2026-10-17 02:00:00',
      TeamShortNameA:'KC',TeamShortNameB:'MVK',MatchStatus:'3',ScoreA:'3',ScoreB:'0',NewsId:'81455'},
    {GameId:'246',bMatchId:'13611',MatchDate:'2026-10-17 07:00:00',
      TeamShortNameA:'C9',TeamShortNameB:'FUR',MatchStatus:'3',ScoreA:'1',ScoreB:'3',NewsId:'81456'},
    {GameId:'246',bMatchId:'13612',MatchDate:'2026-10-18 02:00:00',
      TeamShortNameA:'MVK',TeamShortNameB:'FUR',MatchStatus:'3',ScoreA:'3',ScoreB:'1',NewsId:'81457'},
    {GameId:'246',bMatchId:'13620',MatchDate:'2026-10-19 02:00:00',
      TeamShortNameA:'KC',TeamShortNameB:'MVK',MatchStatus:'3',ScoreA:'3',ScoreB:'0',NewsId:'81467'},
  ],
};
const independent=normalizeLplWorlds2026Snapshot(lpl,'2026-10-18T12:00:00Z');
for(let i=0;i<verified.length;i++){
  const r=verified[i],l=independent.matches[i];
  assert.equal(l.id,['13608','13609','13610','13611','13612','13620'][i]);
  assert.equal(Date.parse(l.startsAt),Date.parse(r.startAt));
  assert.equal(l.status,'completed');
  const riot=Object.fromEntries([r.home,r.away].map(side=>[side.name,Number(side.result)]));
  assert.equal(l.scoreA,riot[l.teamA]);
  assert.equal(l.scoreB,riot[l.teamB]);
}

// The independent LPL schedule supplement uses the same canonical SIX
// Riot+official broadcaster proofs, not a duplicated four-BV list. Its
// bMatchId, kickoff and completed scores must all still match.
for(let i=0;i<independent.matches.length;i++){
  const row=independent.matches[i];
  assert.equal(verifiedWorlds2026BilibiliReplayFromLpl(row),urls[i],
    "LPL rows must inherit exact Riot+LPL+broadcaster identity, including both KC-MVK dates");
}
const strictLpl=independent.matches[0];
for(const bad of [
  null,{},{...strictLpl,id:"99999"},
  {...strictLpl,startsAt:"2026-10-17T02:00:00+08:00"},
  {...strictLpl,teamA:"MVK"},
  {...strictLpl,teamA:strictLpl.teamB,teamB:strictLpl.teamA},
  {...strictLpl,scoreA:3},
  {...strictLpl,scoreB:2},
  {...strictLpl,scoreA:"2"},
  {...strictLpl,status:"live"},
  {...strictLpl,status:"scheduled"},
])assert.equal(verifiedWorlds2026BilibiliReplayFromLpl(bad),"",
  "LPL cross-source adapter must reject changed match identity or score");
assert.notEqual(verifiedWorlds2026BilibiliReplayFromLpl(independent.matches[2]),
  verifiedWorlds2026BilibiliReplayFromLpl(independent.matches[5]),
  "same KC-MVK teams on 17 and 19 October must link different official full videos");
const lplVue=readFileSync('src/components/Worlds2026LplPulse.vue','utf8');
assert.ok(lplVue.includes("verifiedWorlds2026BilibiliReplayFromLpl"),
  "LPL supplementary UI must consume the shared canonical broadcaster registry");
assert.ok(lplVue.includes('match.bilibiliReplayUrl')&&
  lplVue.includes('copy.bilibiliReplay'),
  "only the reviewed match identity may create the official Bilibili VOD anchor");
assert.ok(lplVue.includes('match.dataUrl')&&lplVue.includes('match.replayUrl'),
  "LPL original data links and LPL NewsId replay must remain unchanged");

// Fail closed for every unsupported identity / partial score / scheduled or
// unofficial state, and for nearby but different matches with the same teams.
const openingMatch=verified[0];
for(const bad of [
  null,{}, {...openingMatch,id:'115660588583171790'},
  {...openingMatch,startAt:'2026-10-16T18:00:00Z'},
  {...openingMatch,status:'SCHEDULED'},
  {...openingMatch,status:'UNOFFICIAL'},
  {...openingMatch,home:{...openingMatch.home,result:'2'}},
  {...openingMatch,away:{...openingMatch.away,result:'3'}},
  {...openingMatch,home:{...openingMatch.home,winner:false}},
  {...openingMatch,away:{...openingMatch.away,winner:true}},
  {...openingMatch,away:{...openingMatch.away,name:'MVK'}},
  {...openingMatch,away:{...openingMatch.away,name:'KC'}},
  {...openingMatch,home:{...openingMatch.home,result:undefined}},
  {...openingMatch,home:{...openingMatch.home,result:'1e3'}},
])assert.equal(verifiedWorlds2026BilibiliReplay(bad),'','do not guess or misattach a replay');
assert.equal(verifiedWorlds2026BilibiliReplay(official(
  '115660588583171798','2026-10-17T18:00:00Z','MVK','FUR',3,0)),'',
  'same teams and identical date cannot borrow a different match score or VOD');
assert.equal(verifiedWorlds2026BilibiliReplay(official(
  '115660588583171794','2026-10-16T23:00:00Z','FUR','C9',3,0)),'',
  'verified fifth match must reject an incorrect score even on the exact date');
assert.equal(verifiedWorlds2026BilibiliReplay({
  ...verified[3],status:'SCHEDULED',home:{name:'KC'},away:{name:'MVK'},
}),'','future play-in final cannot receive completed-match VOD');

for(const bad of [
  {...verified.at(-1),id:'115660588583171798'},
  {...verified.at(-1),startAt:'2026-10-19T18:00:00Z'},
  {...verified.at(-1),away:{...verified.at(-1).away,result:'1'}},
  {...verified.at(-1),status:'SCHEDULED'},
  {...verified.at(-1),home:{...verified.at(-1).home,winner:false}},
])assert.equal(verifiedWorlds2026BilibiliReplay(bad),'',
  'grand final replay must fail closed if Riot identity, time, score or result changes');

const vue=readFileSync('src/components/Worlds2026Bracket.vue','utf8');
assert.ok(vue.includes("import { verifiedWorlds2026BilibiliReplay }"),
  'the real play-in bracket must consume the shared exact identity resolver');
assert.ok(vue.includes('v-if="verifiedWorlds2026BilibiliReplay(match)"'),
  'only verified completed fixtures may expose the broadcaster action');
assert.ok(vue.includes('copy.bilibiliFullReplay') &&
  vue.includes('target="_blank"') &&
  vue.includes('rel="nofollow noopener noreferrer"'),
  'VOD links need distinct first-party labelling and safe external navigation');
for(const language of ['zh-CN','zh-TW','en','ja','ko']) {
  const prefix=language.startsWith('zh') ? "'"+language+"':{bilibiliShort:" : language+":{bilibiliShort:";
  assert.ok(vue.includes(prefix),'broadcaster playback label must be localized for '+language);
}

console.log('WORLDS_2026_BILIBILI_VERIFIED_VOD_OK: six Riot+LPL scores and official broadcaster Bilibili videos; changed identities and results fail closed');
