// Short-lived, publicly source-checked original-post recovery. NOT a collector
// receipt, a synthetic tweet, or a reason to mark a failed feed as healthy.
// The original and follow-up were independently fetched and verified against
// the author's anonymous X SSR, including ID, author and UTC publication time.
// Auto-expires after the same 7-day window as verified collector snapshots.
import {AI_X_ACCOUNTS} from '../config/ai-social.js';
import {sourceVerifiedTiboDayReset} from './aiSocialResetSource.js';

const CHECKED_AT='2026-10-23T05:25:55Z';
const MAX_AGE=7*86400000;
const reviewed=[{
  id:'2113162277688070445',
  at:'2026-10-22T06:55:22Z',
  original:"Day 17/ Bet you thought we forgot, but no, it’s reset day today.\n\nAlso good time to remind you to get Daybreak Blue access, it only takes 15 mins and you don’t want to have to do it in the middle of an incident.",
  followUp:'https://x.com/thsottiaux/status/2113162413008884099',
  followUpText:'Lands tomorrow before 10am PST.',
}];

// Independent self-reported arrival evidence is NOT author-confirmed global
// propagation. It applies solely to a public original already authenticated
// by ID, author, exact wording and the current 7-day observation window.
// Source: user reports on 2026-10-23 01:08–01:15 Beijing (UTC 17:08–17:15).
const ARRIVAL_REPORT={
  originalId:'2113162277688070445',
  firstReportsAt:'2026-10-22T17:09:00Z',
  sourceUrl:'https://linux.do/t/topic/3061273',
  scope:'multiple-individual-Plus-and-Pro-self-reports',
};
export function annotateReviewedTiboResetObservations(items,now=Date.now()){
  if(!Array.isArray(items)||!Number.isFinite(now))return items;
  const observation=Date.parse(ARRIVAL_REPORT.firstReportsAt);
  if(now<observation)return items;
  return items.map(row=>{
    const postId=String(row?.postId||'');
    const author=String(row?.extra?.socialPost?.sourceAccount||'').toLowerCase();
    const publishedAt=Date.parse(row?.publishedAt||'');
    const original=reviewed.find(e=>e.id===postId);
    if(postId!==ARRIVAL_REPORT.originalId||!original||
       row?.extra?.aiSignal?.primarySource!=='ai-author-thsottiaux'||
       author!=='thsottiaux'||row?.extra?.socialPost?.authorRole!=='employee'||
       row.url!=='https://x.com/thsottiaux/status/'+postId||
       row.originalDesc!==original.original||
       !Number.isFinite(publishedAt)||publishedAt!==Date.parse(original.at)||
       publishedAt>now||now-publishedAt>MAX_AGE)return row;
    const evidence={
      phase:'user-arrivals-observed',
      evidenceClass:'independent-self-reports',
      firstReportedAt:ARRIVAL_REPORT.firstReportsAt,
      sources:[{url:ARRIVAL_REPORT.sourceUrl,kind:'community-arrival-reports'}],
      coverage:ARRIVAL_REPORT.scope,
      globalPropagationConfirmed:false,
      accountEligibilityVerified:false,
    };
    const headline='Tibo · Day 17：额度重置，已有用户反馈到账';
    const contextual='额度重置已有用户反馈到账。作者此前预计美西次日上午 10 点前（原文 PST），该时间已过；尚无全体账户完成凭据。';
    return {...row,title:headline,desc:contextual,
      extra:{...row.extra,quotaResetEvidence:evidence}};
  });
}

export function reviewedMissingTiboOriginals(currentItems,now=Date.now()){
  const account=AI_X_ACCOUNTS.find(a=>a.username==='thsottiaux');
  if(!account||!Array.isArray(currentItems)||!Number.isFinite(now))return [];
  // A reviewed original is only a gap-filler inside an already verified
  // current series, not an extra row in arbitrary snapshots or X/Bluesky
  // fixtures. Require the author's actual next numbered source post.
  const successor=currentItems.some(row=>
    row?.extra?.aiSignal?.primarySource===account.source &&
    String(row?.extra?.socialPost?.sourceAccount||'').toLowerCase()==='thsottiaux' &&
    sourceVerifiedTiboDayReset(row.originalDesc)?.day===18);
  if(!successor)return [];
  const already=new Set(currentItems.map(row=>row.id));
  return reviewed.flatMap(e=>{
    const id=account.source+':'+e.id,at=Date.parse(e.at),checked=Date.parse(CHECKED_AT);
    if(already.has(id)||!Number.isFinite(at)||at>now||now-at>MAX_AGE||
       !Number.isFinite(checked)||checked>now||at>checked)return [];
    const url='https://x.com/thsottiaux/status/'+e.id;
    const original={
      id,postId:e.id,url,originalDesc:e.original,desc:e.original,
      title:e.original.replace(/\s+/g,' ').slice(0,260),
      originalTitle:e.original.replace(/\s+/g,' ').slice(0,260),
      publishedAt:e.at,author:account.name+' (@'+account.username+')',
      extra:{
        aiSignal:{primarySource:account.source,primarySourceLabel:account.name+' · X',timestampKind:'published'},
        socialPost:{postId:e.id,sourceAccount:account.username,authorRole:account.role,claimScope:'employee-statement',originalState:'present',originalCheckedAt:CHECKED_AT},
        intake:{channel:'reviewed-x-original-gap',state:'source-checked',observedAt:CHECKED_AT,stale:false},
      }
    };
    const a=sourceVerifiedTiboDayReset(original.originalDesc);
    if(!a||a.kind!=='quota-update'||a.phase!=='preview'||a.day!==17)return [];
    return [{
      ...original,
      extra:{...original.extra,
        editorial:{reviewState:'original-checked',verifiedAt:CHECKED_AT,
          noticeKind:'quota-reset',relatedUrl:e.followUp,
          sourceEvidenceNote:'Original + same-author follow-up checked via public X SSR; no account balance attestation.',
          locales:{'zh-CN':{title:a.titleZh,desc:a.summaryZh+' 同作者后续补充“'+e.followUpText+'”；属于预计时间，不能据此确认到账。'}}},
        aiAnalysis:{state:'evidence-grounded',kind:a.kind,lane:'news',
          model:'reviewed-original-gap-v1',processedAt:CHECKED_AT,day:a.day,
          facts:[{text:a.factZh,quote:a.quote}],audience:'',effectiveTime:'',
          locales:{'zh-CN':{title:a.titleZh,desc:a.summaryZh}}},
        socialRecord:{sourceAccount:account.username,postId:e.id,originalUrl:url,
          publishedAt:e.at,observedAt:CHECKED_AT,authorRole:account.role,
          contentKind:'quota-update',claimScope:'employee-statement',
          evidenceUrls:[url,e.followUp],verificationState:'original-checked'},
      }
    }];
  });
}
