import { canonicalTiboDayHeadline } from './aiSocialResetSource.js';

// A checked translation is content, not a machine-translation cache entry.
export const reviewedTranslationFor = (item, locale) =>
  // The public reader may add newer source-verified reset observations after
  // the original editorial locale was prepared. Reapplying that older locale
  // in the browser must not turn "arrivals reported" back into a preview.
  item?.extra?.aiSignal?.primarySource==='ai-author-thsottiaux' &&
  item?.extra?.quotaResetEvidence?.phase==='user-arrivals-observed' &&
  item?.extra?.aiAnalysis?.kind==='quota-update' &&
  typeof item.title==='string' && item.title &&
  typeof item.desc==='string' && item.desc
    ? {title:item.title,desc:item.desc}
    : item?.extra?.editorial?.reviewState === 'original-checked'
    ? item.extra.editorial.locales?.[locale] || null
    : item?.extra?.aiAnalysis?.state==='evidence-grounded' ? item.extra.aiAnalysis.locales?.[locale]||null : null;

// For source-verified informal Day resets, do not freeze an ever-pending
// *personal* balance check into a historical headline. The original post
// and uncertainty remain visible in the summary; newer Days are unrelated.
const clearHistoricalPendingReset=(item,locale,title)=>{
  if(!locale?.startsWith('zh') ||
     item?.extra?.aiSignal?.primarySource!=='ai-author-thsottiaux' ||
     item?.extra?.aiAnalysis?.kind!=='quota-update' ||
     item?.extra?.aiAnalysis?.state!=='evidence-grounded' ||
     !/^Day\s+(\d{1,3})\s*\/\s*Nevermind,\s*we(?:'|’)?re still cooking\.{3}\s*and reset\.\s*Enjoy\.?$/i.test(String(item.originalDesc||'').trim()))
    return title;
  return String(title||'').replace(/原帖提及重置，实际到账仍待确认/g,'提及额度重置');
};
// A bounded, evidence-backed read correction for a *specific* mistranslated
// original. "codex & work" names two products; Work is not the verb "继续工作".
// Keep the published Collector snapshot untouched; do not imply a replay or
// replace human review of the original model output.
const DAY19_POST_ID='2113770573994299544';
const DAY19_ORIGINAL="Day 19/ Small updates. Calls connect much faster for dots, changing reasoning in codex & work mid conversation does not invalidate cache anymore and a we've also updated the codex cli.";
const DAY19_OLD_DESC='Tibo 表示：针对 dots 的 Calls 连接速度显著加快；在 codex 对话中更改 reasoning 或中途继续工作不再导致缓存失效；codex cli 也已更新。';
const DAY19_REVIEWED={
  title:'Tibo · Day 19：Dots 连接提速、Codex 与 Work 缓存改进',
  desc:'Tibo 表示：Dots 的 Calls 连接速度更快；在 Codex 与 Work 的对话中途调整 reasoning（推理设置），不会使缓存失效；Codex CLI 也已更新。',
  fact:'在 Codex 与 Work 的对话中途调整 reasoning，不再使缓存失效。',
};
const correctDay19ProductIdentity=(item,locale,localized)=>{
  const raw=String(item?.originalDesc||item?.desc||'').replaceAll('&amp;','&').trim();
  if(locale!=='zh-CN' || item?.postId!==DAY19_POST_ID ||
     item?.url!=='https://x.com/thsottiaux/status/'+DAY19_POST_ID ||
     item?.extra?.aiSignal?.primarySource!=='ai-author-thsottiaux' ||
     item?.extra?.socialPost?.sourceAccount!=='thsottiaux' ||
     item?.extra?.aiAnalysis?.state!=='evidence-grounded' ||
     raw!==DAY19_ORIGINAL || localized?.desc!==DAY19_OLD_DESC)return null;
  const analysis=item.extra.aiAnalysis;
  return {
    title:DAY19_REVIEWED.title,desc:DAY19_REVIEWED.desc,
    extra:{...item.extra,
      aiAnalysis:{...analysis,
        audience:'Codex、Work、Codex CLI 与 Dots 相关用户',
        facts:Array.isArray(analysis.facts)?analysis.facts.map(f=>
          f.text==='在 codex 对话中更改 reasoning 或中途继续工作不再使缓存失效。'
            ?{...f,text:DAY19_REVIEWED.fact}:f):analysis.facts,
        locales:{...analysis.locales,'zh-CN':{...analysis.locales?.['zh-CN'],...DAY19_REVIEWED}},
      },
      readerCopyCorrection:{kind:'verified-original-product-identity',
        postId:DAY19_POST_ID,sourceUrl:item.url,collectorSnapshotChanged:false},
    },
  };
};
export function applyReviewedTranslation(item, locale) {
  // A verified multi-post event already has a locale-specific state summary;
  // reapplying the root post's translation would replace its current status.
  if(item?.extra?.socialPost?.eventGroup?.kind==='verified-day-reset')return item;
  const localized = reviewedTranslationFor(item, locale);
  if (!localized) return item;
  const corrected = correctDay19ProductIdentity(item,locale,localized);
  const output = corrected || localized;
  const canonicalTitle = output.title
    ? canonicalTiboDayHeadline(item, output.title, locale) : '';
  return {
    ...item,
    ...(canonicalTitle ? { originalTitle: item.originalTitle || item.title, title: clearHistoricalPendingReset(item,locale,canonicalTitle) } : {}),
    ...(output.desc ? { originalDesc: item.originalDesc || item.desc, desc: output.desc } : {}),
    ...(corrected ? {extra:corrected.extra}:{}),
  };
}
