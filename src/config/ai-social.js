// Shared platform/person identities. Employee commentary is not an institutional promise.
export const AI_X_ACCOUNTS = Object.freeze([
  {username:'thsottiaux',name:'Tibo',source:'ai-author-thsottiaux',role:'employee',vendor:'openai',organization:'OpenAI',context:'Codex & ChatGPT at OpenAI'},
  {username:'OpenAIDevs',name:'OpenAI Developers',source:'openai-devs-x',role:'official',vendor:'openai',organization:'OpenAI',context:'OpenAI developer products'},
  {username:'OpenAI',name:'OpenAI',source:'openai-x',role:'official',vendor:'openai',organization:'OpenAI',context:'OpenAI'},
  {username:'_mohansolo',name:'Mohan',source:'google-author-mohansolo',role:'employee',vendor:'antigravity',organization:'Google',context:'Antigravity & Gemini at Google'},
  {username:'antigravity',name:'Antigravity',source:'antigravity-x',role:'official',vendor:'antigravity',organization:'Google',context:'Google Antigravity'},
  {username:'AnthropicAI',name:'Anthropic',source:'anthropic-x',role:'official',vendor:'claude',organization:'Anthropic',context:'Anthropic'},
  {username:'claudeai',name:'Claude',source:'claudeai-x',role:'official',vendor:'claude',organization:'Anthropic',context:'Claude & Claude Code'},
  {username:'bcherny',name:'Boris Cherny',source:'claude-author-bcherny',role:'employee',vendor:'claude',organization:'Anthropic',context:'Claude Code at Anthropic'},
  {username:'trq212',name:'Thariq',source:'claude-author-trq212',role:'employee',vendor:'claude',organization:'Anthropic',context:'Claude Code at Anthropic'},
  {username:'ClaudeDevs',name:'Claude Devs',source:'claude-devs-x',role:'official',vendor:'claude',organization:'Anthropic',context:'Claude developer platform & quota updates'},
  {username:'grok',name:'Grok',source:'xai-grok-x',role:'official',vendor:'grok',organization:'xAI',context:'Grok by xAI'},
  {username:'bot',name:'Grok Bot',source:'xai-grokbot-x',role:'official',vendor:'grok',organization:'xAI',context:'Grok Bot & coding quota'},
  {username:'elonmusk',name:'Elon Musk',source:'xai-elonmusk-x',role:'employee',vendor:'grok',organization:'xAI',context:'xAI & Grok announcements'},
  {username:'SpaceXSI',name:'SpaceXSI',source:'xai-spacexsi-x',role:'official',vendor:'grok',organization:'xAI',context:'SpaceX Super Intelligence / xAI'},
  {username:'MiniMax__AI',name:'MiniMax',source:'minimax-x',role:'official',vendor:'minimax',organization:'MiniMax',context:'MiniMax official model & product announcements'},
  {username:'Kimi_Moonshot',name:'Kimi',source:'kimi-x',role:'official',vendor:'kimi',organization:'Moonshot AI',context:'Moonshot AI & Kimi official releases'},
  {username:'Alibaba_Qwen',name:'Qwen',source:'qwen-x',role:'official',vendor:'qwen',organization:'Alibaba Qwen',context:'Alibaba Qwen official model releases'},
  {username:'deepseek_ai',name:'DeepSeek',source:'deepseek-x',role:'official',vendor:'deepseek',organization:'DeepSeek',context:'DeepSeek official model releases'},
]);
export const AI_X_OPTIONS = Object.freeze([{value:'all',label:'全部动态'},...AI_X_ACCOUNTS.map(a=>({value:a.username.toLowerCase(),label:a.name}))]);
// Domain handles and fixed DIDs prevent a renamed/reassigned handle changing identity.
export const AI_BLUESKY_ACCOUNTS = Object.freeze([
  {platform:'bluesky',username:'simonwillison.net',did:'did:plc:kft6lu4trxowqmter2b6vg6z',name:'Simon Willison',source:'simon-bluesky',role:'author',identity:'https://simonwillison.net/',context:'Independent AI researcher; LLM and Datasette'},
  {platform:'bluesky',username:'eugeneyan.com',did:'did:plc:ilhs5ksfpze2l5rqgig4ycl6',name:'Eugene Yan',source:'eugene-bluesky',role:'author',identity:'https://eugeneyan.com/',context:'AI engineering and applied machine learning'},
]);
export const AI_BLUESKY_OPTIONS = Object.freeze([{value:'all',label:'全部动态'},...AI_BLUESKY_ACCOUNTS.map(a=>({value:a.username,label:a.name}))]);
export const AI_SOCIAL_ACCOUNTS = Object.freeze([...AI_X_ACCOUNTS,...AI_BLUESKY_ACCOUNTS]);
export const socialPlatform = account => account.platform==='bluesky'?'Bluesky':'X';
export const socialChannel = account => account.platform==='bluesky'?'public-bluesky-api':'public-x-profile';
export const socialAccountFor = item => AI_SOCIAL_ACCOUNTS.find(a=>a.source===item.extra?.aiSignal?.primarySource);
export const socialQuotaVendor = input => {
  const source=typeof input==='string'?input:input?.source||input?.extra?.aiSignal?.primarySource||'';
  const username=typeof input==='string'?'':String(input?.username||input?.extra?.socialPost?.sourceAccount||'').toLowerCase();
  const matched=AI_X_ACCOUNTS.find(a=>a.source===source||(username&&a.username.toLowerCase()===username));
  return matched?.vendor||'';
};
export function socialPostUrl(account,postId){return account.platform==='bluesky'?`https://bsky.app/profile/${account.username}/post/${postId}`:`https://x.com/${account.username}/status/${postId}`;}
