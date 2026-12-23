// Worlds 2026 official Riot Swiss bracket is the bounded secondary *official*
// source when their schedule feed momentarily omits an in-progress match.
// Parse literal Next Flight JSON only; do not evaluate scripts or infer matches.
const RIOT_SWISS_STAGE_2026 =
  'https://lolesports.com/en-US/tournament/115660540725177488/stage/115660540725570706';
const SLOTS=Object.freeze({
  '2026-10-23':8,'2026-10-24':8,'2026-10-25':4,'2026-10-26':4,
  '2026-10-28':2,'2026-10-29':2,'2026-10-30':2,'2026-10-31':3,
});
const ENTRANTS=new Set([
  'GEN','AL','TLAW','G2','LOS','TSW','HLE','BLG',
  'LYON','MKOI','T1','TES','CFO','IG','DK','KC',
]);
const ID=/^\d{15,21}$/;
const ISO=/^2026-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/;
const chicagoDay=value=>{
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',
    year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));
  const get=key=>parts.find(part=>part.type===key)?.value||'';
  return [get('year'),get('month'),get('day')].join('-');
};
function balancedObject(text,start){
  if(text[start]!=='{')return null;
  let depth=0,quoted=false,escaped=false;
  for(let i=start;i<Math.min(start+28000,text.length);i++){
    const c=text[i];
    if(quoted){
      if(escaped)escaped=false;
      else if(c==='\\')escaped=true;
      else if(c==='"')quoted=false;
    }else if(c==='"')quoted=true;
    else if(c==='{')depth++;
    else if(c==='}'&&--depth===0){
      try{return JSON.parse(text.slice(start,i+1));}catch{return null;}
    }
  }
  return null;
}
function parseRiotSwissStagePage(html){
  if(typeof html!=='string'||Buffer.byteLength(html,'utf8')>800000)return [];
  let flight='',count=0;
  for(const fragment of html.matchAll(/<script[^>]*>self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g)){
    if(++count>20)return [];
    let entry;try{entry=JSON.parse(fragment[1]);}catch{return [];}
    if(entry?.[0]===1&&typeof entry[1]==='string'){
      flight+=entry[1];
      if(flight.length>700000)return [];
    }
  }
  const matches=new Map();
  let observed=0;
  for(const found of flight.matchAll(/"match_[a-f0-9]{10}":\{"__typename":"Match"/g)){
    if(++observed>120)return [];
    const start=found.index+found[0].indexOf('{');
    const m=balancedObject(flight,start);
    const codes=m?.matchTeams?.map(team=>String(team?.code||'').toUpperCase());
    if(m?.__typename!=='Match'||!ID.test(String(m.id||''))||
       !ISO.test(String(m.startTime||''))||!Number.isFinite(Date.parse(m.startTime))||
       !SLOTS[chicagoDay(m.startTime)]||
       !Array.isArray(codes)||codes.length!==2||codes[0]===codes[1]||
       !codes.every(c=>ENTRANTS.has(c))||
       !['unstarted','inProgress','completed'].includes(m.state))continue;
    const earlier=matches.get(String(m.id));
    if(earlier){
      if(earlier.startTime!==m.startTime||
         earlier.matchTeams.map(t=>t.code).join('|')!==m.matchTeams.map(t=>t.code).join('|'))
        return [];
      continue;
    }
    matches.set(String(m.id),m);
  }
  return [...matches.values()];
}
function scheduleRow(match){
  const sides=match.matchTeams.map(team=>{
    const result=Number(team.result?.gameWins);
    return {name:team.code,noc:team.code,
      ...(Number.isInteger(result)&&result>=0&&result<=5?{result:String(result)}:{}),
      ...(match.state==='completed'&&['win','loss'].includes(team.result?.outcome)
        ?{winner:team.result.outcome==='win'}:{})
    };
  });
  const finished=match.state==='completed';
  const running=match.state==='inProgress';
  const format=/\((?:2-0|0-2|2-1|1-2|2-2)\)/.test(match.description||'')?'BO3':'BO1';
  return {id:String(match.id),discipline:'LOL',disciplineName:'League of Legends',
    event:'worlds-2026',eventName:'Worlds 2026',phase:'swiss',phaseName:'Swiss Stage',
    unitName:sides[0].name+' vs '+sides[1].name+' · '+format,
    startAt:match.startTime,status:finished?'OFFICIAL':running?'RUNNING':'SCHEDULED',
    statusLabel:finished?'Completed':running?'Live':'Scheduled',
    isLive:running,medalEvent:false,showResults:finished,
    resultUrl:'https://lolesports.com/en-US/schedule?leagues=worlds',
    home:sides[0],away:sides[1]};
}
function reconcileRiotSwissDay(payload,day,bracket){
  const data=payload?.data,old=data?.items;
  const expected=SLOTS[day];
  // A Riot schedule list may omit an entire live matchday. Admit 0 -> N
  // only from a full, verified Riot Swiss bracket on the exact known day;
  // the same stringent ID, team and scheduled-date checks apply.
  if(!expected||data?.profile!=='event-hub-schedule-v1'||
     data?.event!=='worlds-2026'||data?.date!==day||
     !Array.isArray(old)||!Array.isArray(bracket)||old.length>=expected)
    return payload;
  const candidates=bracket.filter(m=>chicagoDay(m.startTime)===day);
  // Fail closed unless the independent Riot bracket has the entire confirmed
  // matchday with distinct real entrant identities (never TBD slots).
  if(candidates.length!==expected)return payload;
  const used=new Set(),ids=new Set();
  for(const row of candidates){
    if(!ID.test(String(row.id))||ids.has(String(row.id)))return payload;
    ids.add(String(row.id));
    for(const team of row.matchTeams){
      const code=String(team.code).toUpperCase();
      if(used.has(code))return payload;
      used.add(code);
    }
  }
  const existingIds=new Set(old.map(row=>String(row?.id||'')));
  // Never admit a source day whose official IDs disagree with the primary.
  if(old.some(row=>{
    const matching=candidates.find(candidate=>String(candidate.id)===String(row?.id||''));
    const actual=[row?.home?.name,row?.away?.name].map(v=>String(v||'').trim().toUpperCase()).sort();
    const verified=matching?.matchTeams?.map(t=>String(t.code||'').trim().toUpperCase()).sort();
    return !matching || row.startAt!==matching.startTime ||
      !actual[0]||!actual[1]||actual.join('|')!==verified.join('|');
  }))return payload;
  const additions=candidates.filter(row=>!existingIds.has(String(row.id))).map(scheduleRow);
  if(!additions.length||old.length+additions.length!==expected)return payload;
  const items=[...old,...additions].sort((a,b)=>String(a.startAt).localeCompare(String(b.startAt)));
  return {...payload,data:{...data,items,total:items.length,
    liveCount:items.filter(row=>row.isLive).length,
    completedCount:items.filter(row=>row.status==='OFFICIAL').length,
    upcomingCount:items.filter(row=>row.status==='SCHEDULED').length,
    sourceIntegrity:{state:'riot-official-stage-reconciled',recoveredIds:additions.map(row=>row.id),
      officialSource:RIOT_SWISS_STAGE_2026}}};
}
let retained={at:0,items:null},inflight=null;
async function recoverWorldsSwissDayFromOfficialStage(payload,day,{fetchImpl=fetch,now=Date.now()}={}){
  if(!SLOTS[day]||payload?.data?.profile!=='event-hub-schedule-v1'||
     payload.data.event!=='worlds-2026'||payload.data.date!==day||
     !Array.isArray(payload.data.items)||
     payload.data.items.length>=SLOTS[day])
    return payload;
  try{
    const load=async()=>{
      const response=await fetchImpl(RIOT_SWISS_STAGE_2026,{
        method:'GET',redirect:'error',headers:{Accept:'text/html'},
        signal:AbortSignal.timeout(6800)});
      if(!response.ok)throw Error('riot_stage_read_unavailable');
      const size=Number(response.headers.get('content-length'));
      if(Number.isFinite(size)&&size>800000)throw Error('riot_stage_oversized');
      let raw='',bytes=0;const decoder=new TextDecoder();
      for await(const chunk of response.body){
        bytes+=chunk.length;if(bytes>800000)throw Error('riot_stage_oversized');
        raw+=decoder.decode(chunk,{stream:true});
      }
      return parseRiotSwissStagePage(raw+decoder.decode());
    };
    let matches;
    const useCache=fetchImpl===fetch;
    if(useCache&&retained.items&&now-retained.at<45000)matches=retained.items;
    else if(useCache&&inflight)matches=await inflight;
    else{
      const pending=load();
      if(useCache)inflight=pending;
      try{matches=await pending;if(useCache)retained={at:now,items:matches};}
      finally{if(useCache)inflight=null;}
    }
    return reconcileRiotSwissDay(payload,day,matches);
  }catch{return payload;} // Source outage cannot corrupt existing official data.
}

module.exports={RIOT_SWISS_STAGE_2026,parseRiotSwissStagePage,reconcileRiotSwissDay,recoverWorldsSwissDayFromOfficialStage};
