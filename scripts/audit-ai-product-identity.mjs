import assert from 'node:assert/strict';
import {canonicalProductHuntName} from '../src/utils/aiProductIdentity.mjs';
import {restoreRankingEntityTitles} from '../src/utils/rankingEntityTitles.mjs';
const ph=(title,originalTitle,url,confirmation)=>({title,...(originalTitle?{originalTitle}:{}),url,extra:{aiSignal:{primarySource:'producthunt-ai',confirmations:[{source:'producthunt-ai',title:confirmation||originalTitle||title,url}]}}});
const examples=[
  ['河西云','Hexis Cloud','https://www.producthunt.com/products/bevel-software','Hexis Cloud'],
  ['歧管MCP','Manifold MCP','https://www.producthunt.com/products/manifold-mcp','Manifold MCP'],
  ['熊联2.0','Bearconnect 2.0','https://www.producthunt.com/products/early-access-bearconnect-io','Bearconnect 2.0'],
];
for(const [translated,original,url,source] of examples)assert.equal(canonicalProductHuntName(ph(translated,original,url,source)),original,
  'product names must be taken from verified first-party title, not machine translation');
const item=ph('Incorrect invented name','Hexis Cloud','https://www.producthunt.com/products/bevel-software','Hexis Cloud');
assert.equal(canonicalProductHuntName(item),'Hexis Cloud','source-backed title takes precedence over altered snapshot title');
assert.equal(canonicalProductHuntName({...item,extra:{aiSignal:{primarySource:'hackernews-ai',confirmations:item.extra.aiSignal.confirmations}}}),'',
  'a different source must not inherit Product Hunt name protection');
assert.equal(canonicalProductHuntName({...item,url:'https://example.com/products/bevel-software'}),'',
  'lookalike domains must not claim Product Hunt authority');
assert.equal(canonicalProductHuntName({...item,url:'http://www.producthunt.com/products/bevel-software'}),'',
  'first-party identity requires https');
assert.equal(canonicalProductHuntName({...item,extra:{aiSignal:{primarySource:'producthunt-ai',confirmations:[{source:'producthunt-ai',title:'Faux',url:'https://www.producthunt.com/products/other'}]}}}),'Hexis Cloud',
  'a mismatched URL cannot supply the product name');
assert.equal(canonicalProductHuntName(ph('正确中文名',null,'https://www.producthunt.com/products/chinese-product','正确中文名')),'正确中文名',
  'source-native Chinese product names must remain unchanged');
const rankingCases = [
  { title: '河西云', originalTitle: 'Hexis Cloud', url: 'https://www.producthunt.com/products/bevel-software' },
  { title: '歧管MCP', originalTitle: 'Manifold MCP', url: 'https://www.producthunt.com/products/manifold-mcp' },
  { title: '熊联2.0', originalTitle: 'Bearconnect 2.0', url: 'https://www.producthunt.com/products/early-access-bearconnect-io' },
  { title: '真实中文产品名', originalTitle: '真实中文产品名', url: 'https://www.producthunt.com/products/chinese-product' },
  { title: '不应恢复', originalTitle: 'Fake English', url: 'https://www.producthunt.com.evil.example/products/fake' },
  { title: '不应恢复', originalTitle: 'Fake English', url: 'http://www.producthunt.com/products/fake' },
  { title: '未获证据', url: 'https://www.producthunt.com/products/no-original' },
];
const restored = restoreRankingEntityTitles({ data: rankingCases }, 'producthunt-ai').data;
assert.deepEqual(restored.slice(0, 4).map(item => item.title),
  ['Hexis Cloud', 'Manifold MCP', 'Bearconnect 2.0', '真实中文产品名']);
assert.ok(restored.slice(0, 4).every(item => item.noAutoTranslate === true));
assert.deepEqual(restored.slice(4).map(item => item.title),
  ['不应恢复', '不应恢复', '未获证据'], 'untrusted domains or missing original cannot claim product identity');
assert.deepEqual(
  restoreRankingEntityTitles({ data: [rankingCases[1]] }, 'hackernews-ai').data[0].title,
  '歧管MCP',
  'non-Product Hunt rankings must keep their existing translation behavior',
);
// Exercise the actual Vercel catch-all entry: helper-only tests must not mask a missing route integration.
const priorBase = process.env.INTERNAL_API_BASE_URL;
const priorToken = process.env.INTERNAL_PROXY_TOKEN;
const priorFetch = globalThis.fetch;
try {
  process.env.INTERNAL_API_BASE_URL = 'https://fixture.example.invalid';
  process.env.INTERNAL_PROXY_TOKEN = 'fixture-only-not-a-secret';
  let fetchCount = 0;
  globalThis.fetch = async (url) => {
    fetchCount += 1;
    assert.match(String(url), /^https:\/\/fixture\.example\.invalid\/producthunt-ai\?/);
    return new Response(JSON.stringify({
      code: 200,
      name: 'producthunt-ai',
      total: rankingCases.length,
      data: rankingCases.map((item) => ({ ...item, desc: '测试描述不应被改变' })),
    }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const { default: handleApi } = await import('../api/[...path].js');
  const req = {
    method: 'GET',
    url: '/api/producthunt-ai?locale=zh-CN',
    query: { path: 'producthunt-ai', locale: 'zh-CN' },
    headers: {},
  };
  const res = {
    statusCode: 200,
    headers: {},
    status(value) { this.statusCode = value; return this; },
    setHeader(name, value) { this.headers[String(name).toLowerCase()] = value; return this; },
    send(value) { this.body = value; return this; },
    json(value) { this.body = JSON.stringify(value); return this; },
  };
  await handleApi(req, res);
  assert.equal(res.statusCode, 200, 'the real proxy handler should succeed');
  assert.equal(fetchCount, 1, 'the proxy must make exactly one upstream request');
  const result = JSON.parse(res.body);
  assert.deepEqual(result.data.map((item) => item.title), restored.map((item) => item.title));
  assert.ok(result.data.every((item) => item.desc === '测试描述不应被改变'));
  assert.equal(result.total, rankingCases.length);
} finally {
  globalThis.fetch = priorFetch;
  if (priorBase === undefined) delete process.env.INTERNAL_API_BASE_URL;
  else process.env.INTERNAL_API_BASE_URL = priorBase;
  if (priorToken === undefined) delete process.env.INTERNAL_PROXY_TOKEN;
  else process.env.INTERNAL_PROXY_TOKEN = priorToken;
}
console.log('AI_PRODUCT_IDENTITY_OK: source identity, API handler, 3 real names, malicious URL and cross-source guards');
