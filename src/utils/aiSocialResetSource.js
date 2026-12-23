// Pure, source-only interpretation for an author's numbered quota-reset posts.
// Shared by the private collector and public snapshot reader. No networking,
// private state, worker runtime, native Node imports or optimistic account claims.
import {tiboDayResetPreviewNumber} from './aiSocialSeries.js';

// Reading-side observation only: changing the external Collector's locked
// 18-file source closure is a separate Owner-authenticated release project.
export function tiboDayCombinedShipResetNumber(text) {
  const value=String(text||'').trim();
  const match=/^Day\s+(\d{1,3})\s*[/:-]\s*[\s\S]{0,900}?\bbut yes\s*[….,!?-]*\s*that['’]s a reset[.!]?\s*$/i.exec(value);
  if(!match||/\b(?:not|never)\s+(?:a\s+)?reset\b/i.test(value))return 0;
  const day=Number(match[1]);
  return Number.isSafeInteger(day)&&day>=1&&day<=100?day:0;
}

export function canonicalTiboDayHeadline(item,title,locale='zh-CN'){
  if(!String(locale).startsWith('zh') ||
      item?.extra?.aiSignal?.primarySource!=='ai-author-thsottiaux' ||
      typeof title!=='string')return title;
  return title.replace(/^Tibo\s*[：:]\s*Day\s*(\d{1,3})\s*[：:，,]\s*(.+)$/iu,
    (_,day,body)=>'Tibo · Day '+day+'：'+body.trim());
}

export function sourceVerifiedTiboDayReset(text) {
  const primary=String(text||'').trim();
  const combinedDay=tiboDayCombinedShipResetNumber(primary);
  const previewDay=tiboDayResetPreviewNumber(primary);
  const day=combinedDay||previewDay;
  if(!day)return null;
  const featureEvidence=Boolean(combinedDay) &&
    /Decisions API is GA/i.test(primary) &&
    /OpenResponses joined the Linux Foundation/i.test(primary) &&
    /Uber is going all-in on codex\s*(?:&|&amp;)\s*work/i.test(primary);
  const titleZh=previewDay
    ? `Tibo · Day ${day}：额度重置`
    : featureEvidence
      ? `Tibo · Day ${day}：额度重置，Decisions API、OpenResponses 等更新`
      : `Tibo · Day ${day}：额度重置及产品更新`;
  const summaryZh=previewDay
    ? `Tibo 的 Day ${day} 原帖表示今天是重置日，是作者的额度重置预告；原帖未提供到账完成、适用套餐或具体额度的证明。`+
      (/Daybreak Blue/i.test(primary)?' Daybreak Blue 的使用提醒是另一项信息，不能以此推算额度重置进度。':'')
    : featureEvidence
      ? `Tibo 在 Day ${day} 原帖表示 Decisions API 已正式可用、OpenResponses 加入 Linux Foundation，并提到性能改进以及 Uber 采用 Codex 与 Work。原帖末尾明确宣告“that’s a reset”，但没有声称重置已完成、每个账户已到账，也没有给出适用套餐或具体额度。`
      : `Tibo 在 Day ${day} 原帖同时宣布产品更新与额度重置。其宣告不证明任何账户已经到账，也未明确适用套餐或具体额度。`;
  const factZh=previewDay
    ? `Tibo Day ${day} 原帖预告今天为重置日，尚未宣告推送完成`
    : `Tibo 的 Day ${day} 原帖明确提及本轮额度重置，同时宣布产品更新，具体到账仍待确认`;
  // Facts must quote a bounded, literal PRIMARY original, not any inferred
  // article, previously published model text or unrelated post.
  const quote=primary.split(/\n+/).find(x=>x.trim())?.slice(0,500)||'';
  return {day,titleZh,summaryZh,factZh,quote,kind:'quota-update',
    phase:previewDay?'preview':'declared'};
}
