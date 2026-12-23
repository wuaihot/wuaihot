// Search discovery is a bounded navigation index, independent of ranking fetches.
export const SOURCE_SEARCH_ALIASES = Object.freeze({
  hkex: ['香港交易所', '港交所', 'hkex', '港股', '香港股市'],
  sse: ['上海证券交易所', '上交所', 'sse', 'a股', '沪市'],
  szse: ['深圳证券交易所', '深交所', 'szse', '深市'],
  twse: ['台湾证券交易所', '台交所', 'twse', '台股'],
  nyse: ['纽约证券交易所', '纽交所', 'nyse', '美股'],
  nasdaq: ['纳斯达克', 'nasdaq', '美股'],
  nse: ['印度国家证券交易所', 'nse', 'nifty', '印度股市'],
  asx: ['澳大利亚证券交易所', '澳交所', 'asx', '澳洲股市'],
  bilibili: ['哔哩哔哩', 'b站', 'bilibili', 'bili'],
  xiaohongshu: ['小红书', 'xhs', 'rednote'],
  douyin: ['抖音', 'douyin', '短视频'],
  weibo: ['微博', '新浪微博', 'weibo'],
  zhihu: ['知乎', 'zhihu'],
  smzdm: ['什么值得买', '张大妈', 'smzdm'],
  cls: ['财联社', '财联社电报', 'cls'],
  wallstreetcn: ['华尔街见闻', '华尔街见闻快讯', 'wscn'],
  'eastmoney-flash': ['东方财富', '东方财富快讯', '东财'],
  tonghuashun: ['同花顺', '同花顺快讯', '10jqka'],
  jin10: ['金十', '金十数据', '金十快讯', 'jin10'],
  'yicai-flash': ['第一财经', '第一财经快讯', '一财'],
  'sina-finance-flash': ['新浪财经', '新浪财经7x24'],
  ithome: ['it之家', 'ithome', '软媒'],
  sspai: ['少数派', 'sspai'],
  juejin: ['稀土掘金', '掘金', 'juejin'],
  v2ex: ['v2ex', 'v站'],
  github: ['github', 'github趋势', '开源'],
  'github-ai-trending': ['github', 'github ai', '开源ai'],
  hackernews: ['hacker news', 'hn', '黑客新闻'],
  'hackernews-ai': ['hacker news', 'hn', '黑客新闻'],
  ngabbs: ['nga', 'ngabbs', '艾泽拉斯国家地理'],
  '52pojie': ['吾爱破解', '52破解'],
  lol: ['lol', '英雄联盟', 'league of legends'],
  'qq-news': ['腾讯新闻', 'qq新闻', '企鹅新闻'],
  'netease-news': ['网易新闻', '163新闻'],
  'sina-news': ['新浪新闻'],
  'openai-news': ['openai', 'chatgpt', 'gpt'],
  'openai-research': ['openai', 'research'],
  'anthropic-news': ['anthropic', 'claude'],
  huggingface: ['huggingface', 'hugging face', 'hf', '抱脸'],
});

export const getSourceSearchAliases = (sourceName = '') =>
  SOURCE_SEARCH_ALIASES[String(sourceName || '').trim()] || [];

export const normalizeSearchText = value => String(value || '').normalize('NFKC').toLocaleLowerCase().trim();

const containsNonLatinChars = value => /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(value);

const isFuzzySubsequenceMatch = (token, candidate) => {
  if (!token || !candidate || token.length < 2) return false;
  let ti = 0;
  let firstMatch = -1;
  let lastMatch = -1;
  for (let ci = 0; ci < candidate.length && ti < token.length; ci += 1) {
    if (candidate[ci] === token[ti]) {
      if (firstMatch < 0) firstMatch = ci;
      lastMatch = ci;
      ti += 1;
    }
  }
  if (ti < token.length) return false;
  return lastMatch - firstMatch <= token.length * 3 + 2;
};

const isCjkBigramMajorityMatch = (token, candidate) => {
  if (!containsNonLatinChars(token) || token.length < 3 || candidate.length < 2) return false;
  const bigrams = [];
  for (let i = 0; i < token.length - 1; i += 1) {
    bigrams.push(token.slice(i, i + 2));
  }
  if (!bigrams.length) return false;
  let hits = 0;
  for (const bg of bigrams) {
    if (candidate.includes(bg)) hits += 1;
  }
  return hits / bigrams.length >= 0.5;
};

const CJK_CHAR_RE = /[\u3400-\u9fff]/g;

const isCjkFuzzyMatch = (token, candidate) => {
  if (!containsNonLatinChars(token) || token.length < 3 || candidate.length < 2) return false;
  if (isFuzzySubsequenceMatch(token, candidate)) return true;
  if (candidate.length >= 2 && isFuzzySubsequenceMatch(candidate, token)) return true;
  if (isCjkBigramMajorityMatch(token, candidate)) return true;
  const tokenChars = [...new Set(token.match(CJK_CHAR_RE) || [])];
  const candChars = new Set(candidate.match(CJK_CHAR_RE) || []);
  if (tokenChars.length < 3 || candChars.size < 2) return false;
  const overlap = tokenChars.filter(ch => candChars.has(ch)).length;
  const shorter = Math.min(tokenChars.length, candChars.size);
  return overlap >= 3 && overlap / shorter >= 0.75;
};

export const matchNavigationEntries = (entries, query, limit = 24) => {
 const normalized = normalizeSearchText(query);
 const tokens = normalized.split(/\s+/).filter(Boolean);
 if (!tokens.length) return [];
 return entries.map((entry,index)=>{
  const label=normalizeSearchText(entry.label), detail=normalizeSearchText(entry.detail), name=normalizeSearchText(entry.name);
  const rawAliases = Array.isArray(entry.aliases) ? entry.aliases : entry.aliases ? [entry.aliases] : [];
  const aliases = rawAliases.map(normalizeSearchText).filter(Boolean);
  const score=tokens.reduce((total,token)=>{
   if(total<0)return -1;
   if(label===token)return total+100;
   const shortLatin=/^[a-z]{1,2}$/.test(token);
   if(aliases.some(alias => alias===token))return total+85;
   if(label.includes(token))return total+40;
   const aliasHit = aliases.some(alias =>
     shortLatin ? alias.split(/[^a-z0-9]+/).includes(token) : alias.includes(token)
   );
   if(aliasHit)return total+32;
   if(detail.includes(token))return total+10;
   const nameMatch=shortLatin ? name.split(/[^a-z0-9]+/).includes(token) : name.includes(token);
   if(nameMatch)return total+5;
   const targets = [label, ...aliases].filter(Boolean);
   if (containsNonLatinChars(token)) {
     if (targets.some(target => isCjkFuzzyMatch(token, target))) {
       return total + 6;
     }
   } else if (token.length >= 5) {
     if (targets.some(target => isFuzzySubsequenceMatch(token, target))) {
       return total + 6;
     }
   }
   return -1;
  },0);
  return {entry,index,score:score<0?-1:score+(label===normalized?200:0)+(aliases.includes(normalized)?120:0)};
 }).filter(item=>item.score>=0).sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,limit).map(item=>item.entry);
};
export const contextSearchLocation = (route, value) => {
 const query = { ...route.query };
 const text = String(value || '').trim();
 if (text) query.q = text; else delete query.q;
 delete query.page;
 return { path:route.path, query, hash:route.hash };
};
export const searchLocation = (locale, params = {}) => {
 const base = locale && locale !== 'zh-CN' ? `/${locale}/search` : '/search';
 const query = {};
 const q = String(params.q || '').trim();
 if (q) query.q = q;
 if (params.scope && params.scope !== 'all') query.scope = params.scope;
 if (params.range && params.range !== '7d') query.range = params.range;
 if (params.sort && params.sort !== 'relevance') query.sort = params.sort;
 if (params.category) query.category = params.category;
 if (params.source) query.source = params.source;
 return { path: base, query };
};
export const highlightSegments = (text, query) => {
 const raw = String(text || '');
 const tokens = [...new Set(normalizeSearchText(query).split(/\s+/).filter((t) => t.length >= 1))].slice(0, 6);
 if (!raw || !tokens.length) return [{ text: raw, match: false }];
 const escaped = tokens
  .sort((a, b) => b.length - a.length)
  .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
 const regex = new RegExp(`(${escaped.join('|')})`, 'giu');
 const parts = raw.split(regex);
 const tokenSet = new Set(tokens.map((t) => normalizeSearchText(t)));
 return parts
  .filter((part) => part.length > 0)
  .map((part) => ({
   text: part,
   match: tokenSet.has(normalizeSearchText(part)),
  }));
};
