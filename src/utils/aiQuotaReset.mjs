// Source-grounded, product-agnostic signal for timely quota-reset notices.
// An employee's public claim is not proof that a specific account has reset.
import {AI_X_ACCOUNTS,socialQuotaVendor} from '../config/ai-social.js';
import {aiPrimarySource} from './aiEvidence.mjs';
import {aiTime, aiTimes} from './aiTime.js';
import {hasScheduledResetPreviewText,implicitAiResetCandidate,tiboResetCompletionKind,tiboDayResetPreviewNumber,sourceVerifiedVendorQuotaReset} from './aiSocialSeries.js';
import {sourceVerifiedTiboDayReset} from './aiSocialResetSource.js';

const DAY=24*3600000;
const CLOCK_SKEW_MS=5*60000;
const QUOTA_ACCOUNTS=new Set(AI_X_ACCOUNTS.map(a=>a.source));
export function aiQuotaVendor(item) {
  const evidenceVendor=String(item?.extra?.quotaResetEvidence?.vendor||'').toLowerCase();
  if(['openai','antigravity','claude','grok'].includes(evidenceVendor))return evidenceVendor;
  return socialQuotaVendor(item)||'';
}
export function aiQuotaResetOccurredToday(item, now = Date.now()) {
  const probeNow = now + CLOCK_SKEW_MS;
  const times = aiTimes(item, probeNow);
  const ts =
    times.published ??
    times.sourceTime ??
    times.observed ??
    times.updated ??
    aiTime(item?.date ?? item?.extra?.socialPost?.eventGroup?.latestAt, probeNow);
  if (ts === null) return false;
  const a = new Date(ts);
  const b = new Date(now);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
export function aiQuotaResetTitleClasses(item, now = Date.now()) {
  if (!aiQuotaResetNotice(item) || !aiQuotaResetOccurredToday(item, now)) return {};
  const vendor = aiQuotaVendor(item);
  return {
    'is-quota-reset': true,
    ...(vendor ? { [`is-vendor-${vendor}`]: true } : {}),
  };
}
export function aiQuotaResetNotice(item) {
  if(item?.extra?.editorial?.reviewState==='original-checked' && item.extra.editorial.noticeKind==='quota-reset')return true;
  const source=aiPrimarySource(item),social=item?.extra?.socialPost,analysis=item?.extra?.aiAnalysis;
  if(!QUOTA_ACCOUNTS.has(source) || analysis?.state!=='evidence-grounded' ||
     !Array.isArray(analysis.facts) || !analysis.facts.length)return false;
  if(source==='ai-author-thsottiaux'){
    if(social?.sourceAccount!=='thsottiaux' || social?.authorRole!=='employee')return false;
    // The collector also admits future usage-plan commentary through the broad
    // candidate gate. Only an evidence-grounded *quota update* earns the badge.
    return analysis.kind==='quota-update' && (implicitAiResetCandidate(item,{username:'thsottiaux'}) ||
      hasScheduledResetPreviewText(item.originalDesc) ||
      sourceVerifiedTiboDayReset(item.originalDesc)?.phase==='declared' ||
      /\b(?:banked\s+reset|quota\s+reset)\b/i.test(String(item.originalDesc||'')));
  }
  const account=AI_X_ACCOUNTS.find(a=>a.source===source);
  if(!account || String(social?.sourceAccount||'').toLowerCase()!==account.username.toLowerCase() ||
     social?.authorRole!==account.role)return false;
  if(analysis.kind!=='quota-update')return false;
  return Boolean(sourceVerifiedVendorQuotaReset(item.originalDesc,account) ||
    hasScheduledResetPreviewText(item.originalDesc) ||
    analysis.facts.some(f=>typeof f.quote==='string' && f.quote.length>=6 && String(item.originalDesc||'').includes(f.quote)));
}

export function aiQuotaResetFreshForBoard(item,now=Date.now()) {
  if(!aiQuotaResetNotice(item))return true;
  const published=aiTimes(item,now).published;
  return published!==null && now>=published && now-published<=DAY;
}

// Shared UI status for previews, ETAs and author-claimed completions.
// Never infer a deadline or a particular user's account balance.
export function aiQuotaResetStatus(item) {
  if(!aiQuotaResetNotice(item))return '';
  const group=item.extra?.socialPost?.eventGroup;
  if(group?.status==='completed')
    return group.completionKind==='declared-done'?'confirmed':'success';
  // Evidence of several users receiving their reset is stronger than a
  // stale preview, but weaker than proof of complete global propagation.
  // Do not promote another Day's claim or an unauthenticated source.
  const evidence=item.extra?.quotaResetEvidence;
  if(evidence?.phase==='user-arrivals-observed' &&
     evidence.evidenceClass==='independent-self-reports' &&
     evidence.globalPropagationConfirmed===false &&
     evidence.accountEligibilityVerified===false &&
     ((item.postId==='2113162277688070445' &&
       item.url==='https://x.com/thsottiaux/status/2113162277688070445' &&
       evidence.sources?.some(s=>s.url==='https://linux.do/t/topic/3061273')) ||
      (aiQuotaVendor(item)!=='openai' && evidence.sources?.some(s=>/^https:\/\/linux\.do\/t\/topic\/\d+/.test(String(s?.url||''))))))
    return 'observed';
  const text=String(item.originalDesc||'').trim();
  const completed=tiboResetCompletionKind(text,item.extra?.socialPost?.quoted);
  if(completed)return completed==='declared-done'?'confirmed':'success';
  if(tiboDayResetPreviewNumber(text))return 'preview';
  if(hasScheduledResetPreviewText(text)||
     /^Landing within the next 2 hours/i.test(text)||
     /^Global reset (?:landing )?by EOD/i.test(text))return 'expected';
  return 'declared';
}
