// Bounded semantic counterexamples shared by processing and snapshot readers.
// Exact citations do not by themselves prove scope, frequency or terminology.
export function socialAnalysisQualityError(analysis, item) {
  const primary = String(item?.originalDesc || '');
  const quoted = item?.extra?.socialPost?.quoted;
  const material = [primary, quoted?.text].filter(Boolean).join('\n');
  const text = [analysis?.titleZh, analysis?.summaryZh, analysis?.audience,
    ...(analysis?.facts || []).map(fact => fact.text)].filter(Boolean).join('\n');
  if (/俳句|奏鸣曲|作品\s*\d|寓言\s*\d|带回退的最大/.test(text)
    || /\bbanked\s+reset\b/i.test(material) && /银行(?:额度)?重置/.test(text)
    || /\bcomposer\s+predictions?\b/i.test(material) && /作曲(?:家)?预测/.test(text)) {
    return 'analysis_terms_invalid';
  }
  const periods = [
    [/日活(?:跃)?(?:用户)?\s*(?:达|为|突破|\d)|每日活跃用户|\bDAU\b/i, /\bdaily\s+active\s+users?\b|\bDAU\b|日活|每日活跃用户/i],
    [/周活(?:跃)?(?:用户)?\s*(?:达|为|突破|\d)|每周活跃用户|\bWAU\b/i, /\bweekly\s+active\s+users?\b|\bWAU\b|周活|每周活跃用户/i],
    [/月活(?:跃)?(?:用户)?\s*(?:达|为|突破|\d)|每月活跃用户|\bMAU\b/i, /\bmonthly\s+active\s+users?\b|\bMAU\b|月活|每月活跃用户/i],
  ];
  for (const [claim, evidence] of periods) {
    if (claim.test(text) && !evidence.test(material)) return 'analysis_statistics_period_invalid';
    for (const fact of analysis?.facts || []) {
      if (claim.test(fact.text || '') && !evidence.test(fact.quote || '')) return 'analysis_statistics_period_invalid';
    }
  }
  if (analysis?.kind === 'quota-update' && /\breset\b|重置/i.test(primary)) {
    // Only a same-author completion may inherit the quoted announcement's scope.
    const ownQuote = Boolean(quoted?.username) && quoted.username.toLowerCase() === item?.extra?.socialPost?.sourceAccount?.toLowerCase();
    const confirmed = /\ball propagated\b|\b(?:reset|it)\s+(?:is\s+)?(?:done|landed)\b|\bconfirmed\b/i.test(primary);
    const scope = primary + (ownQuote && confirmed ? '\n' + quoted.text : '');
    const explicitAudience = /\b(?:ChatGPT|Codex|Work|Pro|Plus|Ultra|Gemini|Antigravity|Google\s*One|Claude(?:\s*Code)?|Max|paid|free|accounts?|users?|subscribers?|plans?)\b|付费|免费|账户|用户|套餐/i.test(scope);
    if (!explicitAudience && String(analysis.audience || '').trim()) return 'analysis_audience_scope_invalid';
    for (const product of ['ChatGPT', 'Codex', 'Gemini', 'Antigravity', 'Claude']) {
      if (new RegExp('\\b' + product + '\\b', 'i').test(text)
        && !new RegExp('\\b' + product + '\\b', 'i').test(scope)) return 'analysis_audience_scope_invalid';
    }
    if (/免费|\bfree\b/i.test(analysis.audience || '') && !/免费|\bfree\b/i.test(scope)) return 'analysis_audience_scope_invalid';
    if (/付费|\bpaid\b/i.test(analysis.audience || '') && !/付费|\bpaid\b/i.test(scope)) return 'analysis_audience_scope_invalid';
    for (const plan of ['Pro', 'Plus', 'Team', 'Enterprise']) {
      if (new RegExp('\\b' + plan + '\\b', 'i').test(analysis.audience || '')
        && !new RegExp('\\b' + plan + '\\b', 'i').test(scope)) return 'analysis_audience_scope_invalid';
    }
  }
  return '';
}
