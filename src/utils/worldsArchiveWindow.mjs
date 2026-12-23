// Display the historic query interval from the authoritative archive response.
// The interval is not a claim of continuous rankings or full platform coverage.
export function formatWorldsArchiveWindow(window, locale = "zh-CN") {
  const dates = window?.dates;
  const first = Array.isArray(dates) ? dates[0] : null;
  const last = Array.isArray(dates) ? dates[dates.length - 1] : null;
  const safeDay = (raw) => {
    if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
    const stamp = new Date(raw + "T12:00:00.000Z");
    return Number.isFinite(stamp.getTime()) && stamp.toISOString().slice(0, 10) === raw ? stamp : null;
  };
  const a = safeDay(first), b = safeDay(last);
  if (!a || !b || a > b || window?.timeZone !== "Asia/Shanghai") return "";
  const label = String(locale || "zh-CN");
  const shortDate = (date, intlLocale) => new Intl.DateTimeFormat(intlLocale, {
    month: "short", day: "numeric", timeZone: "UTC",
  }).format(date);
  if (label.startsWith("zh")) {
    const start = shortDate(a, label), end = shortDate(b, label);
    return String(a.getUTCFullYear()) + "年" + start + "—" + end + " · 北京时间";
  }
  const intl = ["ja", "ko", "en"].includes(label) ? label : "en";
  const start = shortDate(a, intl), end = shortDate(b, intl);
  const year = a.getUTCFullYear() === b.getUTCFullYear()
    ? String(a.getUTCFullYear())
    : String(a.getUTCFullYear()) + "–" + String(b.getUTCFullYear());
  const suffix = intl === "ja" ? "中国標準時" : intl === "ko" ? "중국 표준시" : "China Standard Time";
  return start + " – " + end + ", " + year + " · " + suffix;
}


// Evidence span is derived only from original matched observations, never
// from a wider search calendar or claimed days of complete collection.
export function formatWorldsArchiveObservedWindow(events, locale = 'zh-CN') {
  if (!Array.isArray(events))return '';
  const days = events.flatMap(row => [row?.firstSeenAt,row?.lastSeenAt])
    .filter(raw => typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(raw))
    .map(raw => Date.parse(raw)).filter(Number.isFinite)
    .map(ms => new Date(ms+8*3600000).toISOString().slice(0,10)).sort();
  return days.length
    ? formatWorldsArchiveWindow({timeZone:'Asia/Shanghai',dates:[days[0],days.at(-1)]},locale)
    : '';
}

// Report only a verified missing *tail* after the most recent original sample.
// Do not confuse a wide search window with daily source coverage.
export function worldsArchiveMissingTail(events,now=Date.now()){
  if(!Array.isArray(events)||!Number.isFinite(now))return null;
  const safe=events.flatMap(row=>[row?.lastSeenAt])
    .filter(value=>typeof value==='string'&&/^\d{4}-\d\d-\d\dT/.test(value))
    .map(Date.parse).filter(t=>Number.isFinite(t)&&t<=now+5*60_000);
  if(!safe.length)return null;
  const beijing=t=>new Date(t+8*3600000).toISOString().slice(0,10);
  const observedThrough=beijing(Math.max(...safe));
  const today=beijing(now);
  const end=new Date(Date.parse(today+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const missingDays=Math.round((Date.parse(end+'T00:00:00Z')-
    Date.parse(observedThrough+'T00:00:00Z'))/86400000);
  if(missingDays<=0)return null;
  const from=new Date(Date.parse(observedThrough+'T00:00:00Z')+
    86400000).toISOString().slice(0,10);
  const sources=[...new Set(events.map(row=>String(row?.sourceKey||'').trim().toLowerCase())
    .filter(Boolean))].sort();
  return {observedThrough,missingFrom:from,missingThrough:end,missingDays,sources};
}
export function formatWorldsArchiveMissingTail(gap,locale='zh-CN'){
  if(!gap||!Number.isInteger(gap.missingDays)||gap.missingDays<1)return '';
  const {observedThrough,missingFrom,missingThrough,sources=[]}=gap;
  const suffix=sources.length===1&&sources[0]==='douyin';
  switch(locale){
    case 'zh-CN':return '本站历史观测最新至 '+observedThrough+'；'+missingFrom+' 至 '+missingThrough+' 暂无留存记录。'+(suffix?'当前存档仅含抖音来源。':'')+'这不表示期间没有讨论。';
    case 'zh-TW':return '本站歷史觀測最新至 '+observedThrough+'；'+missingFrom+' 至 '+missingThrough+' 暫無留存紀錄。'+(suffix?'目前存檔僅含抖音來源。':'')+'不代表期間沒有人討論。';
    case 'ja':return '保存済みの最新観測は '+observedThrough+'。'+missingFrom+'～'+missingThrough+' の記録はありません。'+(suffix?'現在の保存元はDouyinのみです。':'')+'話題がなかったことを意味しません。';
    case 'ko':return '마지막 저장 관측: '+observedThrough+'. '+missingFrom+'~'+missingThrough+' 저장 기록 없음. '+(suffix?'현재 Douyin 기록만 저장되어 있습니다. ':'')+'화제가 없었다는 뜻은 아닙니다.';
    default:return 'Latest preserved observation: '+observedThrough+'. No saved records for '+missingFrom+'–'+missingThrough+'. '+(suffix?'The archive currently contains Douyin only. ':'')+'This does not mean nobody discussed the event.';
  }
}
