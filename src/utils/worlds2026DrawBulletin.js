// Worlds 2026 R1: source-evidenced pairing announcement, never a Riot fixture.
export const SOURCES=Object.freeze({
  gamebeacon:'https://gamebeacon.co/worlds-2026-swiss-stage-draw/',
  yahoo:'https://tw.news.yahoo.com/2026%E3%80%8A%E8%8B%B1%E9%9B%84%E8%81%AF%E7%9B%9F%E3%80%8B%E4%B8%96%E7%95%8C%E8%B3%BD%E6%87%B6%E4%BA%BA%E5%8C%85%EF%BC%81%E7%91%9E%E5%A3%AB%E8%BC%AA%E5%B0%8D%E6%88%B0%E5%87%BA%E7%88%90-%E8%B3%BD%E7%A8%8B%E3%80%81%E6%88%B0%E7%B8%BE%E3%80%81%E7%9B%B4%E6%92%AD%E4%B8%80%E6%AC%A1%E7%9C%8B-205215353.html',
  official:'https://x.com/lolesports/status/2111918080737862133'
});
const teams=[['Gen.G','GEN'],['Invictus Gaming','IG'],['Team Liquid Alienware','TLAW'],
['CTBC Flying Oyster','CFO'],["Anyone's Legend",'AL'],['Karmine Corp','KC'],['G2 Esports','G2'],
['Dplus Kia','DK'],['Hanwha Life Esports','HLE'],['Top Esports','TES'],['LOS','LOS'],['T1','T1'],
['Team Secret Whales','TSW'],['LYON','LYON'],['Bilibili Gaming','BLG'],['Movistar KOI','MKOI']];
const codes=teams.map(x=>x[1]);
const esc=s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
const names=teams.map(x=>esc(x[0])).sort((a,b)=>b.length-a.length).join('|');
const region='\\s*\\((?:LCK|LPL|LCS|LCP|LEC|CBLOL)\\s*#\\d+\\)';
const pairLong=new RegExp('('+names+')'+region+'\\s+vs\\.?\\s+('+names+')'+region,'gi');
const pairShort=new RegExp('\\b('+codes.join('|')+')\\s+vs\\.?\\s+('+codes.join('|')+')\\b','gi');
const nameToCode=new Map(teams.map(x=>[x[0].toLowerCase(),x[1]]));
export function visibleText(html){
  if(typeof html!=='string'||html.length<300||Buffer.byteLength(html)>1250000)throw Error('draw_html_invalid');
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi,' ')
    .replace(/<[^>]+>/g,' ')
    .replace(/&#(?:x([0-9a-f]+)|(\d+));/gi,(_,hex,dec)=>{
      const n=parseInt(hex||dec,hex?16:10);
      return Number.isSafeInteger(n)&&n>31&&n<=0x10ffff?String.fromCodePoint(n):' ';
    })
    .replace(/&(amp|apos|quot|nbsp|rsquo|lsquo);/gi,(_,v)=>({amp:'&',apos:"'",quot:'"',nbsp:' ',rsquo:"'",lsquo:"'"}[v.toLowerCase()]||' '))
    .replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
}
function section(text,startLabel,endLabel,max){
  const i=text.lastIndexOf(startLabel);
  if(i<0)throw Error('draw_heading_absent');
  const slice=text.slice(i+startLabel.length,i+startLabel.length+max);
  const last=slice.indexOf(endLabel);
  if(last<0)throw Error('draw_section_incomplete');
  return slice.slice(0,last);
}
export function parseDraw(html,source){
  const text=visibleText(html),long=source==='gamebeacon';
  if(!long&&source!=='yahoo')throw Error('draw_unapproved_source');
  const block=long
    ?section(text,'All eight Worlds 2026 Swiss Stage Round 1 matchups','The order of play',1800)
    :section(text,'瑞士輪首輪完整對戰組合如下：','以上為首輪抽籤',850);
  const re=long?pairLong:pairShort;
  re.lastIndex=0;
  const rows=Array.from(block.matchAll(re),m=>{
    const a=long?nameToCode.get(m[1].toLowerCase()):m[1].toUpperCase();
    const b=long?nameToCode.get(m[2].toLowerCase()):m[2].toUpperCase();
    return [a,b];
  });
  if(rows.length!==8)throw Error('draw_not_eight');
  const seen=new Set(),unique=new Set();
  for(const [a,b] of rows){
    if(!codes.includes(a)||!codes.includes(b)||a===b||seen.has(a)||seen.has(b))throw Error('draw_team_invalid');
    seen.add(a);seen.add(b);unique.add([a,b].sort().join(':'));
  }
  if(seen.size!==16||unique.size!==8)throw Error('draw_incomplete');
  return [...unique].sort();
}
export function corroborateDraw(gamebeacon,yahoo,official){
  const a=parseDraw(gamebeacon,'gamebeacon'),b=parseDraw(yahoo,'yahoo');
  if(a.join('|')!==b.join('|'))throw Error('draw_disagreement');
  if(typeof official!=='string'||Buffer.byteLength(official)>500000||
     !official.includes('2111918080737862133')||
     !official.includes('The #Worlds2026 Swiss Stage bracket!')||
     !official.includes('Match order is still TBD'))
     throw Error('draw_official_unverified');
  return {schema:'worlds-2026-swiss-draw-v1',event:'worlds-2026',round:1,
    status:'draw-announced-schedule-pending',orderKnown:false,
    pairings:a.map(x=>({teams:x.split(':')})),sources:SOURCES};
}
