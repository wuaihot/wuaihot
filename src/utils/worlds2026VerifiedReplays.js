// Manually verified Worlds 2026 broadcaster VODs. These are media links,
// never a guessed league season ID or a substitute for the Riot schedule.
// Proof: Riot fixture ID + kickoff + official result, independent LPL
// bMatchId + result, and the first-party Bilibili tournament account.
// Unrecognized, changed, or unverified matches fail closed.
const VERIFIED_REPLAYS = Object.freeze({
  '115660588583171786': Object.freeze({
    lplMatchId:'13608',
    kickoff:'2026-10-15T18:00:00Z',
    scores:Object.freeze({KC:3,C9:2}),
    winner:'KC',
    publishedAt:'2026-10-16T03:05:07+08:00',
    url:'https://www.bilibili.com/video/BV1qrJm6EE6J/',
  }),
  '115660588583040710': Object.freeze({
    lplMatchId:'13609',
    kickoff:'2026-10-15T23:00:00Z',
    scores:Object.freeze({MVK:3,FUR:0}),
    winner:'MVK',
    publishedAt:'2026-10-16T07:58:01+08:00',
    url:'https://www.bilibili.com/video/BV1y8JS6eEtZ/',
  }),
  '115660588583171790': Object.freeze({
    lplMatchId:'13610',
    kickoff:'2026-10-16T18:00:00Z',
    scores:Object.freeze({KC:3,MVK:0}),
    winner:'KC',
    publishedAt:'2026-10-17T02:55:13+08:00',
    url:'https://www.bilibili.com/video/BV1XjJb6XEGU/',
  }),
  '115660588583171798': Object.freeze({
    lplMatchId:'13612',
    kickoff:'2026-10-17T18:00:00Z',
    scores:Object.freeze({MVK:3,FUR:1}),
    winner:'MVK',
    publishedAt:'2026-10-18T03:07:36+08:00',
    url:'https://www.bilibili.com/video/BV15VJ66sEvH/',
  }),
  '115660588583171794': Object.freeze({
    lplMatchId:'13611',
    kickoff:'2026-10-16T23:00:00Z',
    scores:Object.freeze({FUR:3,C9:1}),
    winner:'FUR',
    publishedAt:'2026-10-17T05:48:49+08:00',
    // Official Bilibili UID 50329118 prelisted this page ~71m before Riot kickoff;
    // its current metadata confirms a complete four-game 12,964-second replay.
    prelistedCompleteVod:Object.freeze({ownerMid:50329118,durationSeconds:12964,gameChapters:4}),
    url:'https://www.bilibili.com/video/BV1LoJh6PENc/',
  }),
  '116299649498303884': Object.freeze({
    lplMatchId:'13620',
    kickoff:'2026-10-18T18:00:00Z',
    scores:Object.freeze({KC:3,MVK:0}),
    winner:'KC',
    publishedAt:'2026-10-19T02:54:18+08:00',
    url:'https://www.bilibili.com/video/BV1STnL6LEiW/',
  }),
});

// A verified broadcaster's link is not proof that a future fixture completed.
// Require the fixed Riot fixture, date, both participants, both final scores,
// and the recorded official winner. No title/date-only fuzzy video matching.
export function verifiedWorlds2026BilibiliReplay(match) {
  const proof=VERIFIED_REPLAYS[String(match?.id||'')];
  const kickoff=Date.parse(proof?.kickoff||''),published=Date.parse(proof?.publishedAt||'');
  // Most complete VODs are published after kickoff. A verified broadcaster can
  // prelist its video page before the match and fill it with the full replay.
  // Accept that case only for a recorded official UID, 3+ game chapters,
  // 3+ hour complete duration, and bounded (<=2h) prelisting.
  const prelisted=proof?.prelistedCompleteVod;
  const verifiedEarlyReplay=prelisted?.ownerMid===50329118 &&
    prelisted?.durationSeconds>=3*3600 && prelisted?.gameChapters>=3 &&
    published>=kickoff-2*3600_000 && published<=kickoff;
  if(!proof || match?.status!=='OFFICIAL' || match?.startAt!==proof.kickoff ||
    !Number.isFinite(kickoff)||!Number.isFinite(published) ||
    (published<=kickoff&&!verifiedEarlyReplay))return '';
  const home=match.home,away=match.away;
  const sides=[home,away];
  if(sides.some(side=>!side?.name ||
    !Object.hasOwn(proof.scores,String(side.name).toUpperCase()) ||
    !/^\d+$/.test(String(side.result??'')) ||
    Number(side.result)!==proof.scores[String(side.name).toUpperCase()] ||
    (Boolean(side.winner)!==(String(side.name).toUpperCase()===proof.winner))))return '';
  if(String(home.name).toUpperCase()===String(away.name).toUpperCase())return '';
  return proof.url;
}


// LPL's independent gameId=246 scoreboard has bMatchIds, while the verified
// broadcaster proof is keyed by the authoritative Riot fixture IDs. Reuse
// that SAME canonical Riot+LPL+official VOD proof: no second BV inventory,
// no weaker match-title search, no separate publication-time exceptions.
export function verifiedWorlds2026BilibiliReplayFromLpl(match) {
  if(!match||match.status!=="completed"||typeof match.id!=="string"||
     typeof match.startsAt!=="string"||
     !Number.isInteger(match.scoreA)||!Number.isInteger(match.scoreB)||
     match.scoreA<0||match.scoreB<0||match.scoreA===match.scoreB||
     typeof match.teamA!=="string"||typeof match.teamB!=="string")return "";
  const linked=Object.entries(VERIFIED_REPLAYS)
    .filter(([,proof])=>proof.lplMatchId===match.id);
  if(linked.length!==1)return "";
  const [riotId,proof]=linked[0];
  if(Date.parse(match.startsAt)!==Date.parse(proof.kickoff))return "";
  const home={name:match.teamA,result:String(match.scoreA),winner:match.scoreA>match.scoreB};
  const away={name:match.teamB,result:String(match.scoreB),winner:match.scoreB>match.scoreA};
  return verifiedWorlds2026BilibiliReplay({
    id:riotId,status:"OFFICIAL",startAt:proof.kickoff,home,away
  });
}
