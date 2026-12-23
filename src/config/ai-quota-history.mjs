import {
  formatUtcMonthShort,
  localizeEntryTitle,
  localizeScope,
  normalizeRadarLocale,
} from "./ai-quota-history-i18n.mjs";

const MS_PER_DAY = 86_400_000;

/**
 * Verifiable historical quota reset & policy ledger grounded in public official X / blog URLs.
 * kind:
 *   - "full_reset": global or broad subscriber quota reset (advances auto-clear clock)
 *   - "banked_reset": manually claimable / banked reset card (never advances auto-clear clock)
 *   - "promo_credits": promotional recurring credits or subsidized tier incentives
 *   - "policy": permanent/temporary quota increase or harness efficiency improvement
 */
export const AI_QUOTA_ARCHIVE = Object.freeze({
  claude: [
    {
      id: "2044868953206612154",
      date: "2026-04-16T20:02:04Z",
      kind: "full_reset",
      scope: "全部订阅",
      title: "修复 Opus 4.7 长上下文限流误算并重置 5h/周限额度",
      url: "https://x.com/ClaudeDevs/status/2044868953206612154",
    },
    {
      id: "2047371123185287223",
      date: "2026-04-23T17:44:48Z",
      kind: "full_reset",
      scope: "全部订阅",
      title: "发布 Claude Code 质量回归事后复盘并全员重置用量额度",
      url: "https://x.com/ClaudeDevs/status/2047371123185287223",
    },
    {
      id: "2052064938840228237",
      date: "2026-05-06T16:36:21Z",
      kind: "policy",
      scope: "付费套餐",
      title: "Claude Code 5小时额度翻倍并取消高峰时段限额折减",
      url: "https://x.com/ClaudeDevs/status/2052064938840228237",
    },
    {
      id: "2054639777685934564",
      date: "2026-05-13T19:07:51Z",
      kind: "policy",
      scope: "付费套餐",
      title: "付费版 Claude Code 周限额临时上调 50%",
      url: "https://x.com/ClaudeDevs/status/2054639777685934564",
    },
    {
      id: "2055347539923308703",
      date: "2026-05-15T18:00:14Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "周五例行全员重置 5h 与周限额度",
      url: "https://x.com/ClaudeDevs/status/2055347539923308703",
    },
    {
      id: "2060043211129909732",
      date: "2026-05-28T16:59:09Z",
      kind: "policy",
      scope: "Claude Code",
      title: "Opus 4.8 默认启用 High Effort 并同步提高限额上限",
      url: "https://x.com/ClaudeDevs/status/2060043211129909732",
    },
    {
      id: "2061501787769893055",
      date: "2026-06-01T17:35:01Z",
      kind: "full_reset",
      scope: "Pro / Max",
      title: "修复并行子智能体异常耗额问题并为受影响订阅重置",
      url: "https://x.com/ClaudeDevs/status/2061501787769893055",
    },
    {
      id: "2064464557951852643",
      date: "2026-06-09T21:48:01Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "全员重置 5 小时会话及每周额度上限",
      url: "https://x.com/ClaudeDevs/status/2064464557951852643",
    },
    {
      id: "2065621176735646006",
      date: "2026-06-13T02:24:00Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "全员重置 5 小时与每周额度上限",
      url: "https://x.com/ClaudeDevs/status/2065621176735646006",
    },
    {
      id: "2067802163498352929",
      date: "2026-06-19T02:50:28Z",
      kind: "full_reset",
      scope: "受影响用户",
      title: "修复约 3% Pro/Max 用户周限误显示并定向重置",
      url: "https://x.com/ClaudeDevs/status/2067802163498352929",
    },
    {
      id: "2068122937308426676",
      date: "2026-06-20T00:05:06Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "周限显示异常后续兜底：扩大为全套餐全员重置",
      url: "https://x.com/ClaudeDevs/status/2068122937308426676",
    },
    {
      id: "2072429181565288665",
      date: "2026-07-01T21:16:35Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "Fable 5 修复就绪并全员重置 5h 与周限额度",
      url: "https://x.com/ClaudeDevs/status/2072429181565288665",
    },
    {
      id: "2075279141352706215",
      date: "2026-07-09T18:01:18Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "全员重置 5 小时及每周额度",
      url: "https://x.com/ClaudeDevs/status/2075279141352706215",
    },
    {
      id: "2077603834453770467",
      date: "2026-07-16T03:58:48Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "全员重置 5 小时及每周额度",
      url: "https://x.com/ClaudeDevs/status/2077603834453770467",
    },
    {
      id: "2078511173759324328",
      date: "2026-07-18T16:04:15Z",
      kind: "policy",
      scope: "付费套餐",
      title: "周限额外提升 50% 优惠延长至 8 月 19 日",
      url: "https://x.com/ClaudeDevs/status/2078511173759324328",
    },
    {
      id: "2089798442306711646",
      date: "2026-08-18T19:35:49Z",
      kind: "policy",
      scope: "付费套餐",
      title: "周限提升 50% 再度延长至 8 月 31 日",
      url: "https://x.com/ClaudeDevs/status/2089798442306711646",
    },
    {
      id: "2093742321473065266",
      date: "2026-08-29T16:47:23Z",
      kind: "policy",
      scope: "付费套餐",
      title: "9 月 14 日起标准周限额永久提高 25%",
      url: "https://x.com/ClaudeDevs/status/2093742321473065266",
    },
    {
      id: "2094856679250919746",
      date: "2026-09-01T18:35:27Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "Fable 5.1 发布：同步全员重置 5h 与周限额度",
      url: "https://x.com/ClaudeDevs/status/2094856679250919746",
    },
    {
      id: "2095967323412930677",
      date: "2026-09-04T20:08:45Z",
      kind: "full_reset",
      scope: "Max",
      title: "为 Claude Max 订阅者发放长周末周限重置",
      url: "https://x.com/lydiahallie/status/2095967323412930677",
    },
    {
      id: "2102438800836489554",
      date: "2026-09-22T16:44:06Z",
      kind: "banked_reset",
      scope: "Pro / Max / Team",
      usableUntil: "2026-10-22T23:59:59Z",
      claimPath: "Settings > Usage (clau.de/reset)",
      title: "Opus 5.5 发布：5h 限额 +20% 并赠送 1 张重置卡",
      url: "https://x.com/ClaudeDevs/status/2102438800836489554",
    },
    {
      id: "2119873095129550880",
      date: "2026-11-09T19:21:45Z",
      kind: "banked_reset",
      scope: "付费订阅",
      usableUntil: "2027-03-08T23:59:59Z",
      claimPath: "Settings > Usage (clau.de/reset)",
      title: "Fable 5.2 上线：按付费时长发放 1–3 张 Fable 专属重置卡",
      url: "https://x.com/bcherny/status/2119873095129550880",
    },
    {
      id: "2120275296637321476",
      date: "2026-11-10T21:59:58Z",
      kind: "banked_reset",
      scope: "Pro / Max / Ultra / Team",
      usableUntil: "2026-12-10T22:00:00Z",
      claimPath: "Settings > Usage (clau.de/reset)",
      title: "全模型全额度免费重置卡 1 张（12月10日 14:00 PT 前有效）",
      originalDesc: "We've given all Pro, Max, Ultra, and Team users one free full reset, across all models and limits.",
      url: "https://x.com/ClaudeDevs/status/2120275296637321476",
    },
    {
      id: "claude-duet-promo-2026",
      date: "2026-11-18T17:00:00Z",
      kind: "promo_credits",
      scope: "美国 Pro / Max / Ultra / Team",
      usableUntil: "2026-12-31T23:59:59Z",
      claimPath: "Settings > Usage / Claude Help Center",
      title: "Claude Duet 限时推广补贴：符合条件用户每周 $500，最高 $3,000（至 12/31）",
      url: "https://support.anthropic.com/",
    },
  ],

  openai: [
    {
      id: "2070653282440405046",
      date: "2026-06-26T23:39:48Z",
      kind: "full_reset",
      scope: "Codex 全员",
      title: "Tibo：面向全部 Codex 用户发放免费额度重置",
      url: "https://x.com/thsottiaux/status/2070653282440405046",
    },
    {
      id: "2071740419030053227",
      date: "2026-06-29T23:39:41Z",
      kind: "full_reset",
      scope: "Codex 全员",
      title: "故障排查后再次全员清零 Codex 用量限制",
      url: "https://x.com/thsottiaux/status/2071740419030053227",
    },
    {
      id: "2075330198887940337",
      date: "2026-07-09T21:24:11Z",
      kind: "full_reset",
      scope: "Codex + ChatGPT Work",
      title: "ChatGPT Work 与 Codex 全量额度重置",
      url: "https://x.com/thsottiaux/status/2075330198887940337",
    },
    {
      id: "2076735790567338203",
      date: "2026-07-13T18:29:31Z",
      kind: "banked_reset",
      scope: "7M 活跃用户里程碑",
      claimPath: "Codex Settings > Usage / `/usage`",
      title: "700 万活跃用户里程碑：新增 1 张重置卡",
      url: "https://x.com/thsottiaux/status/2076735790567338203",
    },
    {
      id: "2079609157934886975",
      date: "2026-07-21T16:47:15Z",
      kind: "full_reset",
      scope: "付费用户",
      title: "突破 1000 万活跃用户：为付费用户清零 Codex 与 Work 用量",
      url: "https://x.com/thsottiaux/status/2079609157934886975",
    },
    {
      id: "2083395449814229287",
      date: "2026-08-01T03:32:37Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "效率周纪念：全量重置用量以畅跑 Luna 线程",
      url: "https://x.com/thsottiaux/status/2083395449814229287",
    },
    {
      id: "2087706104814023111",
      date: "2026-08-13T01:01:37Z",
      kind: "full_reset",
      scope: "付费用户",
      title: "1500 万活跃用户庆祝重置",
      url: "https://x.com/thsottiaux/status/2087706104814023111",
    },
    {
      id: "2090766694897619318",
      date: "2026-08-21T11:43:19Z",
      kind: "banked_reset",
      scope: "20M 里程碑",
      claimPath: "Codex Settings > Usage / `/usage`",
      title: "2000 万活跃用户：发放可留存使用的重置卡",
      url: "https://x.com/thsottiaux/status/2090766694897619318",
    },
    {
      id: "2094251180121854309",
      date: "2026-08-31T02:29:25Z",
      kind: "full_reset",
      scope: "付费订阅",
      title: "2500 万活跃用户达成，所有付费订阅清零重算",
      url: "https://x.com/thsottiaux/status/2094251180121854309",
    },
    {
      id: "2096035437299237298",
      date: "2026-09-05T00:39:25Z",
      kind: "banked_reset",
      scope: "Plus / Pro / Business",
      claimPath: "Codex Settings > Usage / `/usage`",
      title: "Astra 提前上线：Plus / Pro / Business 发放重置卡",
      url: "https://x.com/thsottiaux/status/2096035437299237298",
    },
    {
      id: "2098685367058612394",
      date: "2026-09-12T08:09:17Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "周六全员用量清零广播完成",
      url: "https://x.com/thsottiaux/status/2098685367058612394",
    },
    {
      id: "2102463847714247142",
      date: "2026-09-22T18:23:37Z",
      kind: "banked_reset",
      scope: "付费用户",
      claimPath: "Codex Settings > Usage / `/usage`",
      title: "GPT-6 Sol / Luna 发布：附赠重置卡并永久下调 API 价格 50%",
      url: "https://x.com/thsottiaux/status/2102463847714247142",
    },
    {
      id: "openai-devday-20260929",
      date: "2026-09-29T07:00:00Z",
      kind: "banked_reset",
      scope: "Codex 用户",
      claimPath: "Codex Settings > Usage / `/usage`",
      title: "OpenAI DevDay 2026 特别发放 Codex 重置卡",
      url: "https://openai.com/devday/2026/",
    },
    {
      id: "2106131810921136451",
      date: "2026-10-02T21:18:48Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "Codex 全员用量限制重置已推送生效",
      url: "https://x.com/thsottiaux/status/2106131810921136451",
    },
    {
      id: "2107676072871600470",
      date: "2026-10-07T03:35:09Z",
      kind: "full_reset",
      scope: "Codex",
      title: "Codex Day 2：上线四项优化并回应社区投票实施重置",
      url: "https://x.com/thsottiaux/status/2107676072871600470",
    },
    {
      id: "2108040921044639779",
      date: "2026-10-08T03:44:55Z",
      kind: "banked_reset",
      scope: "付费账户",
      claimPath: "Codex Settings > Usage / `/usage`",
      title: "Codex Day 3：付费账户发放重置卡并确认全量到账",
      url: "https://x.com/thsottiaux/status/2108040921044639779",
    },
    {
      id: "2113162277688070445",
      date: "2026-10-22T06:55:22Z",
      kind: "full_reset",
      scope: "Plus / Pro",
      title: "Codex Day 17：Tibo 宣布例行重置并收到多方用户到账确认",
      url: "https://x.com/thsottiaux/status/2113162277688070445",
    },
    {
      id: "2120999993079451919",
      date: "2026-11-12T21:59:39Z",
      kind: "banked_reset",
      scope: "付费账户",
      usableUntil: "2026-12-12T21:59:39Z",
      claimPath: "Codex Settings > Usage / `/usage`",
      title: "Tibo 公布新一轮重置卡发放，提醒在 Usage 页面核对到账",
      url: "https://x.com/thsottiaux/status/2120999993079451919",
    },
    {
      id: "2124922313019953319",
      date: "2026-11-23T17:45:33Z",
      kind: "policy",
      scope: "付费订阅",
      title: "Codex / ChatGPT 用量配额加速提升",
      url: "https://x.com/thsottiaux/status/2124922313019953319",
    },
    {
      id: "2125299248782778588",
      date: "2026-11-24T18:43:21Z",
      kind: "banked_reset",
      scope: "ChatGPT Business",
      usableUntil: "2026-12-24T18:43:21Z",
      claimPath: "Codex Settings > Usage / `/usage`",
      title: "ChatGPT Business 团队版获赠 1 张重置卡及 Fast Mode 免费权益",
      url: "https://x.com/thsottiaux/status/2125299248782778588",
    },
    {
      id: "2125784147889393806",
      date: "2026-11-26T02:50:10Z",
      kind: "banked_reset",
      scope: "Astra / Sol 用户",
      usableUntil: "2026-12-26T02:50:10Z",
      claimPath: "Codex Settings > Usage / `/usage`",
      title: "Tibo：GPT-6.2 Astra/Sol 计费修复并向受影响用户补偿重置卡",
      url: "https://x.com/thsottiaux/status/2125784147889393806",
    },
    {
      id: "2127987172976529572",
      date: "2026-12-02T04:44:00Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "Tibo 确认 Codex 全局重置已推送完成，并预告明日再次重置",
      url: "https://x.com/thsottiaux/status/2127987172976529572",
    },
    {
      id: "2128395632465576043",
      date: "2026-12-03T07:47:17Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "Tibo 确认 Dot 已回传本轮 Codex 全局重置完成",
      url: "https://x.com/thsottiaux/status/2128395632465576043",
    },
    {
      id: "2131494304573215049",
      date: "2026-12-12T05:07:07Z",
      kind: "full_reset",
      scope: "Plus / Pro / Business",
      title: "OpenAI 11 周年 Codex 全局重置落地（社区与订阅探针核验）",
      url: "https://x.com/thsottiaux/status/2131494304573215049",
    },
    {
      id: "2132537083780825269",
      date: "2026-12-14T18:03:00Z",
      kind: "policy",
      scope: "Pro 首批 → Plus / Business 陆续推送",
      title: "Chat 与 Work 合并上线：GPT-6.3 Astra 进入 Chat，Pro 首批推送并陆续覆盖 Plus / Business",
      originalDesc:
        "This week, Chat and Work are coming together. Thank you to everyone who tried this early and sent us feedback. What should we simplify next? This also means that GPT-6.3 Astra is coming to chat! Rolling out to Pro today, and Plus and Business over the next few days.",
      url: "https://x.com/ChatGPT/status/2132537083780825269",
      extraUrls: ["https://x.com/thsottiaux", "https://learn.chatgpt.com/docs/whats-new/chat-and-work"],
    },
    {
      id: "openai-2026-12-18-chat-work-plus-merge",
      date: "2026-12-17T23:39:18Z",
      kind: "full_reset",
      anchorSource: "probe",
      stagedRollout: true,
      scope: "Plus / Pro / Business（分批合并迁移）",
      title: "Chat 与 Work 合并及统一共享额度池扩展至 Plus / Business，迁移账户触发额度重置（已核验）",
      originalDesc:
        "Chat and Work are now merged across Plus, Pro, and Business with one shared usage allowance between ChatGPT (Medium+ reasoning, Work tools, Voice, image generation) and Codex. Instant text replies do not draw from the shared pool; migrated Plus and Business accounts receive a quota reset upon pool merge.",
      url: "https://learn.chatgpt.com/docs/whats-new/chat-and-work",
      extraUrls: ["https://x.com/ChatGPT/status/2132537083780825269", "https://x.com/thsottiaux"],
    },
  ],

  antigravity: [
    {
      id: "2057331857755422922",
      date: "2026-05-21T05:25:12Z",
      kind: "full_reset",
      scope: "付费套餐",
      title: "Mohan：为 Antigravity 付费用户重置 Gemini 额度",
      url: "https://x.com/_mohansolo/status/2057331857755422922",
    },
    {
      id: "2057656550286885284",
      date: "2026-05-22T02:55:25Z",
      kind: "full_reset",
      scope: "付费套餐",
      title: "Mohan：次日追加一轮付费订阅 Gemini 额度重置",
      url: "https://x.com/_mohansolo/status/2057656550286885284",
    },
    {
      id: "2057910616153882949",
      date: "2026-05-22T19:44:59Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：扩大至全套餐重置 Gemini 配额",
      url: "https://x.com/_mohansolo/status/2057910616153882949",
    },
    {
      id: "2058740603563966758",
      date: "2026-05-25T02:43:04Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：全套餐 Gemini 用量额度清零重置",
      url: "https://x.com/_mohansolo/status/2058740603563966758",
    },
    {
      id: "2061960989143441735",
      date: "2026-06-02T23:59:43Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：Antigravity 全用户 Gemini 额度重置",
      url: "https://x.com/_mohansolo/status/2061960989143441735",
    },
    {
      id: "2065159034869830019",
      date: "2026-06-11T19:47:37Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Anshul：宣布为全部 Antigravity 用户重置额度",
      url: "https://x.com/_anshulr/status/2065159034869830019",
    },
    {
      id: "2068054113104069058",
      date: "2026-06-19T19:31:37Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：全套餐 Gemini 配额再次全员重置",
      url: "https://x.com/_mohansolo/status/2068054113104069058",
    },
    {
      id: "2079636156589994347",
      date: "2026-07-21T18:34:32Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：全套餐 Antigravity Gemini 额度重置",
      url: "https://x.com/_mohansolo/status/2079636156589994347",
    },
    {
      id: "2095568203799806235",
      date: "2026-09-03T17:42:48Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：9 月初全套餐额度恢复重置",
      url: "https://x.com/_mohansolo/status/2095568203799806235",
    },
    {
      id: "2100088051934601229",
      date: "2026-09-16T05:03:03Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：9 月中旬全员配额清零重置",
      url: "https://x.com/_mohansolo/status/2100088051934601229",
    },
    {
      id: "2111220356178751860",
      date: "2026-10-16T22:18:52Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：10 月全套餐 Gemini 配额清零",
      url: "https://x.com/_mohansolo/status/2111220356178751860",
    },
    {
      id: "2118855362518675720",
      date: "2026-11-06T23:57:39Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：11 月首轮 Antigravity 全员额度重置",
      url: "https://x.com/_mohansolo/status/2118855362518675720",
    },
    {
      id: "2121380918355234957",
      date: "2026-11-13T23:13:18Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：相隔 7 天再度面向全套餐重置 Gemini 额度",
      url: "https://x.com/_mohansolo/status/2121380918355234957",
    },
    {
      id: "2122836883877347836",
      date: "2026-11-17T23:38:48Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：11 月第 3 轮全员 Gemini 配额清零",
      url: "https://x.com/_mohansolo/status/2122836883877347836",
    },
    {
      id: "2123848516581892181",
      date: "2026-11-20T18:38:40Z",
      kind: "policy",
      scope: "付费套餐",
      title: "Mohan：付费套餐配额与路由优化升级",
      url: "https://x.com/_mohansolo/status/2123848516581892181",
    },
    {
      id: "2124070033534161407",
      date: "2026-11-21T09:18:53Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：全套餐 Gemini 额度周末清零重置",
      url: "https://x.com/_mohansolo/status/2124070033534161407",
    },
    {
      id: "2124960419429458207",
      date: "2026-11-23T20:16:58Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：11 月第 5 轮全用户 Gemini 配额重置",
      url: "https://x.com/_mohansolo/status/2124960419429458207",
    },
    {
      id: "2125337132021780867",
      date: "2026-11-24T21:13:53Z",
      kind: "policy",
      scope: "全部套餐",
      title: "AGY 调度栈升级：Neon 单任务配额消耗降低 12%、速度快 17%",
      url: "https://x.com/_mohansolo/status/2125337132021780867",
    },
    {
      id: "2125641696377712968",
      date: "2026-11-25T17:24:07Z",
      kind: "policy",
      scope: "全部套餐",
      title: "Neon 缓存命中率再升 4.5%（5天内同配额可完成任务量提升近 75%）",
      url: "https://x.com/_mohansolo/status/2125641696377712968",
    },
    {
      id: "2125851902009311306",
      date: "2026-11-26T07:19:24Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：感恩节向所有 Antigravity 用户全员重置 Gemini 额度",
      url: "https://x.com/_mohansolo/status/2125851902009311306",
    },
    {
      id: "antigravity-2026-12-01",
      date: "2026-12-01T06:19:00Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：下线 Gemini 3.8 Flash / Argon 并全员重置 Antigravity Gemini 额度",
      originalDesc:
        "Resetting Gemini quota on AGY for all users 🚀 Some of the models like Gemini 3.8 Flash and Argon are leaving AGY. This allows us to simplify the options we provide in the model selector and consolidate capacity around the models you love like Neon. Keep swarming with Neon 🐝",
      url: "https://x.com/_mohansolo",
    },
    {
      id: "2129336314948681895",
      date: "2026-12-05T22:05:00Z",
      kind: "full_reset",
      scope: "全部套餐",
      title: "Mohan：Antigravity 周活突破 500 万，面向全体用户重置 Gemini 额度",
      originalDesc:
        "Antigravity is growing quickly, just hit 5 million weekly active users 🚀 Resetting Gemini quota for everyone! Once again, thank you all for being users and keep the feedback coming, lots more to come!",
      url: "https://x.com/_mohansolo/status/2129336314948681895",
    },
    {
      id: "google-one-student-bf-2026",
      date: "2026-11-24T16:00:00Z",
      kind: "promo_credits",
      scope: "美区 / 支持地区高校学生",
      usableUntil: "2026-12-31T23:59:59Z",
      claimPath: "one.google.com/ai-student",
      title: "Google One 学生福利：美区高校免费领 1 年 AI Pro（其他支持地区领 AI Plus，12/31 截止；黑五 5 折已于 11/26 结束）",
      url: "https://one.google.com/ai-student",
    },
  ],

  grok: [
    {
      id: "2074915726155211036",
      date: "2026-07-08T17:57:13Z",
      kind: "full_reset",
      scope: "非欧盟用户",
      title: "SpaceXSI：Grok 4.5 发布，清零 Console、Grok Build 与 Cursor 全限制",
      url: "https://x.com/SpaceXSI/status/2074915726155211036",
    },
    {
      id: "2077494535387828644",
      date: "2026-07-15T20:44:29Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "SpaceXSI & Grok：Grok Build 开源并面向全体用户重置用量额度",
      url: "https://x.com/SpaceXSI/status/2077494535387828644",
      extraUrls: ["https://x.com/grok/status/2077528321819320571"],
    },
    {
      id: "2087959772909949375",
      date: "2026-08-13T17:49:36Z",
      kind: "banked_reset",
      scope: "全部用户",
      usableUntil: "2026-09-12T23:59:59Z",
      claimPath: "Grok Settings > Usage (Desktop / Mobile)",
      title: "Grok 4.6 发布重置：发放 Settings 桌面/移动端可手动兑换的 Reset Token",
      url: "https://x.com/grok/status/2087959772909949375",
    },
    {
      id: "2092664183334846840",
      date: "2026-08-26T17:23:15Z",
      kind: "full_reset",
      scope: "SuperGrok / Cursor Pro",
      title: "Grok Bot 向 SuperGrok 与 Cursor Pro 开放并同步重置每周用量",
      url: "https://x.com/bot/status/2092664183334846840",
      extraUrls: ["https://x.com/elonmusk/status/2092691713399931124"],
    },
    {
      id: "2094813795742847123",
      date: "2026-09-01T15:45:03Z",
      kind: "full_reset",
      scope: "全部用户",
      title: "Elon Musk：为全部 @grok 与 @bot 用户再送一次免费 Token 用量重置",
      url: "https://x.com/elonmusk/status/2094813795742847123",
    },
    {
      id: "2096303514230423629",
      date: "2026-09-05T18:24:39Z",
      kind: "full_reset",
      scope: "Grok Bot 用户",
      title: "Grok Bot 全体用户用量限制重置（Elon 同步确认）",
      url: "https://x.com/bot/status/2096303514230423629",
      extraUrls: ["https://x.com/elonmusk/status/2096332306847875580"],
    },
    {
      id: "2106083136002310193",
      date: "2026-10-02T18:05:23Z",
      kind: "full_reset",
      scope: "Grok Bot 用户",
      title: "Grok Bot 面向全体用户重置使用额度",
      url: "https://x.com/bot/status/2106083136002310193",
    },
    {
      id: "2119871982946971659",
      date: "2026-11-09T19:17:20Z",
      kind: "full_reset",
      scope: "Grok Bot 用户",
      title: "Grok Bot 为全体用户重置每周用量上限",
      originalDesc: "We've reset weekly limits for all Grok Bot users.\n\nEnjoy!",
      url: "https://x.com/bot/status/2119871982946971659",
    },
  ],
});

const round1 = (num) => Math.round(num * 10) / 10;
const clamp = (num, min, max) => Math.max(min, Math.min(max, num));

const parseTs = (value) => {
  const raw = String(value || "").trim();
  if (!raw) return 0;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
};

const extractStatusId = (item) => {
  const urlMatch = String(item?.url || "").match(/\/status\/(\d+)/);
  if (urlMatch) return urlMatch[1];
  const rawId = String(item?.id || "");
  const colonIdx = rawId.lastIndexOf(":");
  return colonIdx >= 0 ? rawId.slice(colonIdx + 1) : rawId;
};

function classifyLiveResetKind(live, existing) {
  if (live?.kind === "policy") return "policy";
  const text = `${live?.title || ""} ${live?.desc || ""} ${live?.originalDesc || ""}`;
  if (/promo|duet|\$500\/wk|\$3,000|限时补贴|推广额度/i.test(text)) return "promo_credits";
  if (/banked|reset\s+token|预存|重置券|重置卡/i.test(text)) return "banked_reset";
  return existing?.kind || "full_reset";
}

/**
 * Merge live official items + community corroborations with verified multi-month ledger,
 * strictly separating full_reset from banked_reset and promo_credits, and localizing fields.
 */
export function mergeVendorArchiveEvents(
  vendorId,
  liveOfficialItems = [],
  communityClues = [],
  locale = "zh-CN",
  options = {},
) {
  const loc = normalizeRadarLocale(locale);
  const cutoffTs = Number.isFinite(options?.now) ? options.now + 5 * 60000 : null;
  const communitySummary = options?.communitySummary || null;
  const ledger = Array.isArray(AI_QUOTA_ARCHIVE[vendorId]) ? AI_QUOTA_ARCHIVE[vendorId] : [];
  const mergedMap = new Map();

  for (const row of ledger) {
    const rowTs = parseTs(row.date);
    if (cutoffTs && rowTs > cutoffTs) continue;
    const key = row.id || row.url;
    mergedMap.set(key, {
      id: row.id,
      vendor: vendorId,
      date: row.date,
      kind: row.kind,
      scope: localizeScope(row.scope || "", loc),
      usableUntil: row.usableUntil || "",
      claimPath: row.claimPath || "",
      advancesGlobalClock: row.kind === "full_reset",
      ...(row.anchorSource ? { anchorSource: row.anchorSource } : {}),
      ...(row.stagedRollout ? { stagedRollout: true } : {}),
      title: localizeEntryTitle(row.id, row.title, loc),
      ...(row.originalDesc ? { originalDesc: row.originalDesc } : {}),
      url: row.url,
      extraUrls: Array.isArray(row.extraUrls) ? row.extraUrls : [],
      sourceType: "official-archive",
    });
  }

  for (const live of Array.isArray(liveOfficialItems) ? liveOfficialItems : []) {
    if (
      live?.statusKind === "expected" ||
      live?.statusKind === "preview" ||
      live?.statusKind === "partial-rollout"
    ) {
      continue;
    }
    const ts = parseTs(live?.publishedAt);
    if (!ts) continue;
    const statusKey = extractStatusId(live) || live.url || live.id;
    const existing = mergedMap.get(statusKey);
    const kind = classifyLiveResetKind(live, existing);
    const rawScope = existing?.scope || (vendorId === "antigravity" ? "Antigravity" : "订阅用户");
    mergedMap.set(statusKey, {
      id: statusKey,
      vendor: vendorId,
      date: new Date(ts).toISOString(),
      kind,
      scope: localizeScope(rawScope, loc),
      usableUntil: existing?.usableUntil || "",
      claimPath: existing?.claimPath || (kind === "banked_reset" ? "Settings > Usage" : ""),
      advancesGlobalClock: kind === "full_reset",
      title: live.title || existing?.title || "",
      ...(live.originalDesc || existing?.originalDesc
        ? { originalDesc: live.originalDesc || existing.originalDesc }
        : {}),
      url: live.url || existing?.url || "",
      extraUrls: existing?.extraUrls || [],
      sourceType: "official-live",
    });
  }

  const existingPrimaryTsList = [...mergedMap.values()]
    .filter((e) => e.kind === "full_reset" || e.kind === "banked_reset")
    .map((e) => parseTs(e.date))
    .filter(Boolean);
  const existingResetDays = new Set(
    existingPrimaryTsList.map((ts) => new Date(ts).toISOString().slice(0, 10)),
  );
  const communityDefaultTitle = {
    "zh-CN": "社区多用户确认发生额度重置",
    "zh-TW": "社群多用戶確認發生額度重置",
    en: "Community members confirmed a quota reset wave",
    ja: "コミュニティで複数ユーザーがクォータリセットを報告",
    ko: "커뮤니티 다수 사용자가 할당량 초기화를 확인함",
  }[loc];
  const cluesByDay = new Map();
  for (const clue of Array.isArray(communityClues) ? communityClues : []) {
    if (clue?.signalKind !== "reset-confirmed") continue;
    const ts = parseTs(clue.publishedAt);
    if (!ts || (cutoffTs && ts > cutoffTs)) continue;
    const dayKey = new Date(ts).toISOString().slice(0, 10);
    if (!cluesByDay.has(dayKey)) cluesByDay.set(dayKey, []);
    cluesByDay.get(dayKey).push({ clue, ts });
  }
  const summaryCorroboratedDay =
    communitySummary?.state === "community-corroborated" && communitySummary?.latestResetAt
      ? new Date(parseTs(communitySummary.latestResetAt) || 0).toISOString().slice(0, 10)
      : "";
  const previewConfirmedMs = parseTs(options?.previewConfirmedAt);
  const partialRolloutSinceMs = parseTs(options?.partialRolloutSince);
  const partialRolloutScope = String(options?.partialRolloutScope || "").trim();
  for (const [dayKey, entries] of cluesByDay.entries()) {
    entries.sort((a, b) => b.ts - a.ts);
    const rep = entries[0];
    // Anchor the reset clock to the earliest confirmed signal in the same wave
    // so late community posts hours later never drift the elapsed reset timer forward.
    const anchorTs = entries[entries.length - 1].ts;
    const authors = new Set(
      entries
        .map(({ clue }) => String(clue.authorKey || clue.author || clue.id || "").trim().toLowerCase())
        .filter(Boolean),
    );
    const hasTelemetricProbe = entries.some(({ clue }) => clue?.telemetricallyVerified === true);
    const isPartialRolloutWave =
      !hasTelemetricProbe &&
      partialRolloutSinceMs > 0 &&
      rep.ts >= partialRolloutSinceMs - 18 * 3600_000 &&
      anchorTs - partialRolloutSinceMs <= 72 * 3600_000;
    const corroborated =
      hasTelemetricProbe ||
      authors.size >= 2 ||
      (previewConfirmedMs > 0 &&
        rep.ts > previewConfirmedMs &&
        rep.ts - previewConfirmedMs <= 24 * 3600_000) ||
      (dayKey === summaryCorroboratedDay &&
        ((communitySummary?.uniqueResetAuthors12h || 0) >= 2 || (communitySummary?.resetCount12h || 0) >= 2));
    const nearExistingPrimary = existingPrimaryTsList.some(
      (pts) => Math.abs(pts - anchorTs) < 6 * 3600_000,
    );
    if (existingResetDays.has(dayKey) && (!corroborated || nearExistingPrimary)) continue;
    const hasBankedProbe = entries.some(
      ({ clue }) => clue?.telemetricallyVerified === true && clue?.resetKind === "banked_reset",
    );
    mergedMap.set(`community-${dayKey}`, {
      id: rep.clue.id || `community-${dayKey}`,
      vendor: vendorId,
      date: new Date(anchorTs).toISOString(),
      kind: hasBankedProbe ? "banked_reset" : "community_reset",
      scope:
        isPartialRolloutWave && partialRolloutScope
          ? localizeScope(partialRolloutScope, loc)
          : rep.clue.feedLabel || localizeScope("linux.do 社区实测", loc),
      usableUntil: "",
      claimPath: hasBankedProbe ? "Settings > Usage" : "",
      corroborated,
      corroboratingAuthors: authors.size,
      advancesGlobalClock: corroborated && !isPartialRolloutWave,
      ...(hasTelemetricProbe ? { telemetricallyVerified: true, anchorSource: "probe" } : {}),
      ...(rep.clue.feedId ? { feedId: rep.clue.feedId } : {}),
      ...(isPartialRolloutWave ? { partialRollout: true } : {}),
      title: rep.clue.title || communityDefaultTitle,
      url: rep.clue.url || "",
      extraUrls: [],
      sourceType: "community",
    });
    existingResetDays.add(dayKey);
  }

  const chronological = [...mergedMap.values()]
    .filter((item) => parseTs(item.date) > 0)
    .sort((a, b) => parseTs(a.date) - parseTs(b.date));

  let prevResetTs = 0;
  for (const entry of chronological) {
    const ts = parseTs(entry.date);
    if (entry.kind === "full_reset" || entry.kind === "banked_reset" || entry.kind === "community_reset") {
      entry.gapDaysFromPrev = prevResetTs ? round1((ts - prevResetTs) / MS_PER_DAY) : null;
      prevResetTs = ts;
    } else {
      entry.gapDaysFromPrev = null;
    }
  }

  return chronological.sort((a, b) => parseTs(b.date) - parseTs(a.date));
}

/**
 * Compute empirical cadence & strictly separated global-reset clock vs manual banked cards & promos.
 */
export function computeVendorCadence(vendorId, mergedEvents = [], now = Date.now(), locale = "zh-CN") {
  const loc = normalizeRadarLocale(locale);
  const sortedAsc = [...mergedEvents]
    .filter((e) => {
      const ts = parseTs(e.date);
      return ts > 0 && ts <= now + 5 * 60000;
    })
    .sort((a, b) => parseTs(a.date) - parseTs(b.date));
  const resets = sortedAsc.filter(
    (e) => e.kind === "full_reset" || e.kind === "banked_reset" || e.kind === "community_reset",
  );
  const fullResets = resets.filter((e) => e.kind === "full_reset");
  const bankedResets = resets.filter((e) => e.kind === "banked_reset");
  const promoCredits = sortedAsc.filter((e) => e.kind === "promo_credits");
  const policies = sortedAsc.filter((e) => e.kind === "policy");

  // Cadence intervals treat global full resets, official banked reset cards, and corroborated community waves
  const primaryResets = resets.filter(
    (e) =>
      e.kind === "full_reset" ||
      e.kind === "banked_reset" ||
      (e.kind === "community_reset" && e.corroborated && e.advancesGlobalClock !== false),
  );
  const intervalBase = primaryResets.length >= 4 ? primaryResets : resets;
  const gaps = [];
  for (let i = 1; i < intervalBase.length; i += 1) {
    const gap = (parseTs(intervalBase[i].date) - parseTs(intervalBase[i - 1].date)) / MS_PER_DAY;
    if (Number.isFinite(gap) && gap >= 0.2) gaps.push(gap);
  }

  const avgGapDays = gaps.length ? round1(gaps.reduce((sum, g) => sum + g, 0) / gaps.length) : null;
  const sortedGaps = [...gaps].sort((a, b) => a - b);
  const medianGapDays = sortedGaps.length
    ? round1(
        sortedGaps.length % 2 === 1
          ? sortedGaps[(sortedGaps.length - 1) / 2]
          : (sortedGaps[sortedGaps.length / 2 - 1] + sortedGaps[sortedGaps.length / 2]) / 2,
      )
    : null;
  const longestDroughtDays = gaps.length ? round1(Math.max(...gaps)) : null;
  const shortestGapDays = gaps.length ? round1(Math.min(...gaps)) : null;

  // Primary reset clock advances on official full_reset, banked_reset, and corroborated community waves (>=6h newer)
  const officialResets = resets.filter((e) => e.kind === "full_reset" || e.kind === "banked_reset");
  const corroboratedCommunity = resets.filter(
    (e) =>
      e.kind === "community_reset" &&
      e.advancesGlobalClock !== false &&
      (e.corroborated === true || e.advancesGlobalClock === true),
  );
  const latestFullReset = fullResets[fullResets.length - 1] || null;
  const latestPrimaryReset = officialResets[officialResets.length - 1] || null;
  const latestCorroborated = corroboratedCommunity[corroboratedCommunity.length - 1] || null;
  const latestPrimaryTs = latestPrimaryReset ? parseTs(latestPrimaryReset.date) : 0;
  const latestCorroboratedTs = latestCorroborated ? parseTs(latestCorroborated.date) : 0;
  const latestAnyReset = resets[resets.length - 1] || null;
  const latestClockEvent =
    latestCorroborated && (!latestPrimaryTs || latestCorroboratedTs - latestPrimaryTs >= 6 * 3600_000)
      ? latestCorroborated
      : latestPrimaryReset || latestAnyReset;
  const lastClockTs = latestClockEvent ? parseTs(latestClockEvent.date) : 0;
  const daysSinceLastReset = lastClockTs ? round1(Math.max(0, (now - lastClockTs) / MS_PER_DAY)) : null;

  const latestBanked = bankedResets[bankedResets.length - 1] || null;

  const spanMonths =
    resets.length >= 2
      ? Math.max(1, (Math.max(now, parseTs(latestAnyReset?.date)) - parseTs(resets[0].date)) / (MS_PER_DAY * 30.4))
      : 1;
  const monthlyPace = resets.length ? round1(resets.length / spanMonths) : 0;

  const resetsLast30d = resets.filter((e) => now - parseTs(e.date) <= 30 * MS_PER_DAY).length;
  const resetsLast90d = resets.filter((e) => now - parseTs(e.date) <= 90 * MS_PER_DAY).length;

  const activeBankedGrants = [...bankedResets]
    .reverse()
    .filter((e) => parseTs(e.usableUntil) > now)
    .map((grant) => ({
      id: grant.id,
      title: grant.title,
      scope: grant.scope,
      claimPath: grant.claimPath || "Settings > Usage",
      usableUntil: grant.usableUntil,
      remainingDays: Math.max(0, Math.ceil((parseTs(grant.usableUntil) - now) / MS_PER_DAY)),
      url: grant.url,
    }));
  const activeBankedGrant = activeBankedGrants[0] || null;

  const activePromoCredits = [...promoCredits]
    .reverse()
    .filter((e) => !e.usableUntil || parseTs(e.usableUntil) > now)
    .map((promo) => ({
      id: promo.id,
      title: promo.title,
      scope: promo.scope,
      claimPath: promo.claimPath || "Settings > Usage",
      usableUntil: promo.usableUntil || "",
      remainingDays: promo.usableUntil
        ? Math.max(0, Math.ceil((parseTs(promo.usableUntil) - now) / MS_PER_DAY))
        : null,
      url: promo.url,
    }));

  // Peak UTC landing hours computed across official reset waves
  const hourBuckets = new Map();
  for (const event of fullResets.length ? fullResets : resets) {
    const ts = parseTs(event.date);
    if (!ts) continue;
    const h = new Date(ts).getUTCHours();
    hourBuckets.set(h, (hourBuckets.get(h) || 0) + 1);
  }
  const peakHoursUtc = [...hourBuckets.entries()]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, 3)
    .map(([hour, count]) => ({ hour, count }));

  // Build 7-month histogram ending at current month
  const monthlyMap = new Map();
  const baseDate = new Date(now);
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth() - offset, 1));
    const utcMonth = d.getUTCMonth() + 1;
    const key = `${d.getUTCFullYear()}-${String(utcMonth).padStart(2, "0")}`;
    monthlyMap.set(key, {
      month: key,
      utcMonth,
      label: formatUtcMonthShort(utcMonth, loc),
      resets: 0,
      policies: 0,
    });
  }
  for (const event of sortedAsc) {
    const key = String(event.date || "").slice(0, 7);
    const bucket = monthlyMap.get(key);
    if (!bucket) continue;
    if (event.kind === "policy") bucket.policies += 1;
    else bucket.resets += 1;
  }

  const lastResetSource = latestClockEvent
    ? latestClockEvent.anchorSource ||
      (latestClockEvent.telemetricallyVerified ||
      String(latestClockEvent.id || "").startsWith("sub2api-") ||
      latestClockEvent.feedId === "sub2api-probe"
        ? "probe"
        : latestClockEvent.kind === "community_reset" || latestClockEvent.sourceType === "community"
          ? "community"
          : "official")
    : "";
  const lastResetStaged = Boolean(latestClockEvent?.stagedRollout || latestClockEvent?.partialRollout);

  return {
    vendor: vendorId,
    totalResets: resets.length,
    fullResets: fullResets.length,
    bankedResets: bankedResets.length,
    promoCreditsCount: promoCredits.length,
    policyChanges: policies.length,
    gapSamples: gaps.length,
    resetsLast30d,
    resetsLast90d,
    monthlyPace,
    avgGapDays,
    medianGapDays,
    longestDroughtDays,
    shortestGapDays,
    daysSinceLastReset,
    lastResetAt: latestClockEvent?.date || "",
    lastGlobalOnlyResetAt: latestFullReset?.date || "",
    lastResetType: latestClockEvent?.kind || "",
    lastResetSource,
    lastResetStaged,
    lastResetIncludesCard: latestClockEvent?.kind === "banked_reset",
    lastResetTitle: latestClockEvent?.title || "",
    lastBankedAt: latestBanked?.date || "",
    lastBankedTitle: latestBanked?.title || "",
    activeBankedGrant,
    activeBankedGrants,
    activePromoCredits,
    peakHoursUtc,
    monthlyCounts: [...monthlyMap.values()],
  };
}

function localizedFactorCopy(loc, params) {
  const { isTodayActive, waitDays, avgDays, relationCode, incidentsCount, bankedDays, bankedPath, promoCount, anomaly24h } = params;
  const rel = {
    over: {
      "zh-CN": "已超出历史均隔，进入高频留意区",
      "zh-TW": "已超出歷史均隔，進入高頻留意區",
      en: "past historical mean gap — heightened watch zone",
      ja: "過去の平均間隔を超過し高確率監視ゾーン入り",
      ko: "과거 평균 간격을 초과하여 고확률 관찰 구간 진입",
    }[loc],
    near: {
      "zh-CN": "接近历史平均间隔",
      "zh-TW": "接近歷史平均間隔",
      en: "approaching historical mean gap",
      ja: "過去の平均間隔に接近中",
      ko: "과거 평균 간격에 근접 중",
    }[loc],
    early: {
      "zh-CN": "尚处历史正常间隔内",
      "zh-TW": "尚處歷史正常間隔內",
      en: "within normal historical cadence window",
      ja: "通常の過去間隔ウィンドウ内",
      ko: "정상 과거 주기 범위 내",
    }[loc],
  }[relationCode];

  return {
    today: isTodayActive
      ? {
          "zh-CN": "今日已有实测或官方公告触发本轮重置",
          "zh-TW": "今日已有實測或官方公告觸發本輪重置",
          en: "Live official or community-verified reset landed today",
          ja: "本日すでに公式発表またはコミュニティ検証済みリセットを確認",
          ko: "오늘 공식 발표 또는 커뮤니티 검증 초기화가 확인됨",
        }[loc]
      : "",
    drought:
      waitDays !== null && avgDays
        ? {
            "zh-CN": `距上次全员重置已等待 ${waitDays} 天（历史均隔 ${avgDays} 天 · ${rel}）`,
            "zh-TW": `距上次全員重置已等待 ${waitDays} 天（歷史均隔 ${avgDays} 天 · ${rel}）`,
            en: `${waitDays}d since last global reset (avg ${avgDays}d · ${rel})`,
            ja: `前回の全体リセットから ${waitDays}日経過（平均 ${avgDays}日・${rel}）`,
            ko: `직전 전체 초기화 후 ${waitDays}일 경과 (평균 ${avgDays}일 · ${rel})`,
          }[loc]
        : "",
    incident:
      incidentsCount > 0
        ? {
            "zh-CN": `近 72h 存在 ${incidentsCount} 起官网限流/异常事件，故障修复后常见补偿重置`,
            "zh-TW": `近 72h 存在 ${incidentsCount} 起官網限流/異常事件，修復後常見補償重置`,
            en: `${incidentsCount} quota/latency Statuspage incident(s) in past 72h — post-fix resets are historically more likely`,
            ja: `過去72時間に ${incidentsCount}件のステータス異常あり（復旧後の補償リセット前例あり）`,
            ko: `최근 72시간 상태 이상 ${incidentsCount}건 감지 (복구 후 보상 초기화 사례 빈번)`,
          }[loc]
        : {
            "zh-CN": "近 72h 官方状态页无大型计费异常（或未开放公开 Status API），暂缺故障催化",
            "zh-TW": "近 72h 官方狀態頁無大型異常（或未開放公開 Status API），暫缺故障催化",
            en: "No major billing incident in past 72h public telemetry",
            ja: "直近72時間に大規模な障害・課金インシデントなし",
            ko: "최근 72시간 공개 장애/과금 이상 이력 없음",
          }[loc],
    banked:
      bankedDays !== null
        ? {
            "zh-CN": `存在有效手动重置卡（还剩 ${bankedDays} 天 · ${bankedPath}）`,
            "zh-TW": `存在有效手動重置卡（還剩 ${bankedDays} 天 · ${bankedPath}）`,
            en: `Active reset card available (${bankedDays}d left · ${bankedPath})`,
            ja: `有効なリセットカードあり（残り ${bankedDays}日・${bankedPath}）`,
            ko: `유효한 초기화 카드 있음 (남은 ${bankedDays}일 · ${bankedPath})`,
          }[loc]
        : promoCount > 0
          ? {
              "zh-CN": "当前存在有效限时补贴 / 促销额度权益，请留意适用地区与档位",
              "zh-TW": "目前存在有效限時補貼 / 促銷額度權益，請留意適用地區與方案",
              en: "Active promotional credits running — verify plan & region eligibility",
              ja: "有効なプロモクレジット特典が進行中（対象プラン要確認）",
              ko: "진행 중인 프로모션 크레딧 혜택 있음 (대상 요금제 확인)",
            }[loc]
          : "",
    community:
      anomaly24h > 0
        ? {
            "zh-CN": `linux.do 近 24h 捕获 ${anomaly24h} 条消耗异常吐槽`,
            "zh-TW": `linux.do 近 24h 捕獲 ${anomaly24h} 則消耗異常討論`,
            en: `${anomaly24h} fast-drain report(s) seen on linux.do in past 24h`,
            ja: `linux.do で直近24時間に ${anomaly24h}件の異常消費報告を検知`,
            ko: `최근 24시간 linux.do 에서 급격한 소모 제보 ${anomaly24h}건 포착`,
          }[loc]
        : {
            "zh-CN": "官方 X 与 linux.do 社区双路持续轮询监测中",
            "zh-TW": "官方 X 與 linux.do 社群雙路持續輪詢監測中",
            en: "Monitoring official X handles + linux.do discussions continuously",
            ja: "公式 X と linux.do コミュニティを常時クロス監視中",
            ko: "공식 X 및 linux.do 커뮤니티를 상시 교차 모니터링 중",
          }[loc],
    methodology: {
      "zh-CN": "说明：概率区间基于历史全局重置间距样本、当前等待比、Status 事件与社区热度的经验风险模型计算，不代表官方排期。",
      "zh-TW": "說明：機率區間依歷史全域重置間距樣本、當前等待比與狀態事件計算，僅供經驗參考，非官方排程。",
      en: "Disclaimer: Empirical probability ranges use historical global-reset intervals, elapsed wait ratio, status incidents & community signals — not an official schedule.",
      ja: "注記：確率レンジは過去の全体リセット間隔・経過日数・障害情報から算出した統計的参考値であり、公式スケジュールではありません。",
      ko: "안내: 확률 구간은 과거 전체 초기화 간격·경과 대기 비율·상태 이상 및 커뮤니티 신호 기반 경험적 통계이며 공식 일정이 아닙니다.",
    }[loc],
  };
}

/**
 * Transparent empirical 24h/48h hazard probability + localized rationale factors.
 */
export function computeResetOutlook(
  vendorId,
  cadence,
  { community = {}, incidents = [], overallStatus = "quiet", now = Date.now(), locale = "zh-CN" } = {},
) {
  const loc = normalizeRadarLocale(locale);
  const isPreviewActive = overallStatus === "expected" || overallStatus === "preview";
  const isTodayActive =
    overallStatus === "declared" ||
    overallStatus === "observed" ||
    isPreviewActive ||
    (cadence.daysSinceLastReset !== null && cadence.daysSinceLastReset < 1);

  const baselineDays = Math.max(2, Number(cadence.medianGapDays || cadence.avgGapDays || 8));
  const waitDays = Number(cadence.daysSinceLastReset ?? baselineDays * 0.4);
  const ratio = waitDays / baselineDays;

  const recentIncidentsCount = (Array.isArray(incidents) ? incidents : []).filter((inc) => {
    const ts = parseTs(inc?.updatedAt || inc?.createdAt);
    return ts && now - ts <= 72 * 3600_000 && (inc?.quotaRelated || inc?.impact === "major" || inc?.impact === "critical");
  }).length;

  const communityHeat = Math.min(25, (Number(community?.resetCount24h || 0) * 12) + (Number(community?.anomalyCount24h || 0) * 8));
  const droughtScore = Math.min(48, Math.round(ratio * 32));
  const incidentScore = Math.min(25, recentIncidentsCount * 12 + (overallStatus === "incident-active" ? 10 : 0));
  const rawScore = isTodayActive ? 92 : Math.min(86, Math.max(18, droughtScore + incidentScore + communityHeat + 8));

  const level = isTodayActive
    ? "active"
    : rawScore >= 68
      ? "elevated"
      : rawScore >= 46
        ? "warming"
        : "calm";

  // Calibrated empirical hazard probability over next 24h and 48h
  const dailyHazardRate = 1 / Math.max(2.5, baselineDays);
  const waitMultiplier = clamp(0.45 + ratio * 0.72, 0.45, 2.25);
  const signalBoost = Math.min(0.24, incidentScore * 0.008 + communityHeat * 0.006);
  const base24h = isTodayActive
    ? 88
    : clamp(Math.round((1 - Math.exp(-dailyHazardRate * waitMultiplier)) * 100 + signalBoost * 100), 6, 78);
  const base48h = isTodayActive
    ? 96
    : clamp(Math.round((1 - Math.exp(-2 * dailyHazardRate * (waitMultiplier * 1.04))) * 100 + signalBoost * 115), base24h + 6, 91);

  const halfWidth = cadence.gapSamples >= 10 ? 11 : cadence.gapSamples >= 6 ? 14 : 17;
  const prob24hRange = [clamp(base24h - Math.round(halfWidth * 0.75), 3, 92), clamp(base24h + halfWidth, 10, 96)];
  const prob48hRange = [clamp(base48h - Math.round(halfWidth * 0.8), 6, 95), clamp(base48h + halfWidth + 2, 16, 99)];

  const relationCode = ratio >= 1.15 ? "over" : ratio >= 0.8 ? "near" : "early";
  const copy = localizedFactorCopy(loc, {
    isTodayActive,
    waitDays: cadence.daysSinceLastReset,
    avgDays: cadence.avgGapDays,
    relationCode,
    incidentsCount: recentIncidentsCount,
    bankedDays: cadence.activeBankedGrant ? cadence.activeBankedGrant.remainingDays : null,
    bankedPath: cadence.activeBankedGrant?.claimPath || "Settings > Usage",
    promoCount: Array.isArray(cadence.activePromoCredits) ? cadence.activePromoCredits.length : 0,
    anomaly24h: Number(community?.anomalyCount24h || 0),
  });

  const factors = [];
  if (copy.today) factors.push({ key: "today", text: copy.today, tone: "positive" });
  else if (copy.drought) factors.push({ key: "drought", text: copy.drought, tone: ratio >= 1.1 ? "warn" : "neutral" });
  factors.push({ key: "incident", text: copy.incident, tone: recentIncidentsCount > 0 ? "warn" : "neutral" });
  if (copy.banked) {
    factors.push({ key: "banked", text: copy.banked, tone: "positive" });
  } else {
    factors.push({ key: "community", text: copy.community, tone: Number(community?.anomalyCount24h || 0) > 0 ? "warn" : "neutral" });
  }

  return {
    vendor: vendorId,
    score: rawScore,
    level,
    isTodayActive,
    ratioToAverage: round1(ratio),
    prob24h: base24h,
    prob24hRange,
    prob48h: base48h,
    prob48hRange,
    peakHoursUtc: cadence.peakHoursUtc || [],
    methodology: copy.methodology,
    factors,
  };
}

/**
 * Build a Monday-aligned N-week UTC heatmap combining all vendors cleanly,
 * supporting localized month labels and distinct event kind buckets.
 */
export function buildCombinedHeatmap(
  vendorEventsMap = {},
  weeks = 32,
  now = Date.now(),
  locale = "zh-CN",
) {
  const loc = normalizeRadarLocale(locale);
  const endUtc = new Date(Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate()));
  const todayKey = endUtc.toISOString().slice(0, 10);
  // 0 = Monday ... 6 = Sunday
  const todayDow = (endUtc.getUTCDay() + 6) % 7;
  const startUtc = new Date(endUtc.getTime() - (todayDow + (weeks - 1) * 7) * MS_PER_DAY);

  const byDay = new Map();
  for (const [vendorId, list] of Object.entries(vendorEventsMap)) {
    for (const item of Array.isArray(list) ? list : []) {
      const dayKey = String(item?.date || "").slice(0, 10);
      if (!dayKey) continue;
      if (!byDay.has(dayKey)) byDay.set(dayKey, []);
      byDay.get(dayKey).push({ ...item, vendor: vendorId });
    }
  }

  const days = [];
  const totalCells = weeks * 7;
  for (let i = 0; i < totalCells; i += 1) {
    const d = new Date(startUtc.getTime() + i * MS_PER_DAY);
    const key = d.toISOString().slice(0, 10);
    const isFuture = d.getTime() > endUtc.getTime();
    const events = isFuture
      ? []
      : (byDay.get(key) || []).sort((a, b) => parseTs(b.date) - parseTs(a.date));
    const resetEvents = events.filter((e) => e.kind !== "policy" && e.kind !== "promo_credits");
    const hasPromo = events.some((e) => e.kind === "promo_credits");
    const hasPolicy = events.some((e) => e.kind === "policy");
    const intensity =
      resetEvents.length >= 2
        ? "multi"
        : resetEvents.length === 1
          ? resetEvents[0].kind
          : hasPromo
            ? "promo_credits"
            : hasPolicy
              ? "policy"
              : "none";
    days.push({
      date: key,
      utcMonth: d.getUTCMonth() + 1,
      utcDay: d.getUTCDate(),
      weekday: i % 7,
      isToday: key === todayKey,
      isFuture,
      intensity,
      events,
    });
  }

  let lastLabeledMonth = 0;
  for (let w = 0; w < weeks; w += 1) {
    const col = days.slice(w * 7, w * 7 + 7);
    const firstOfMonth = col.find((c) => !c.isFuture && c.utcDay === 1);
    let colLabel = "";
    if (firstOfMonth && firstOfMonth.utcMonth !== lastLabeledMonth) {
      colLabel = formatUtcMonthShort(firstOfMonth.utcMonth, loc);
      lastLabeledMonth = firstOfMonth.utcMonth;
    } else if (w === 0) {
      const soonNewMonth = days.slice(7, 21).some((c) => !c.isFuture && c.utcDay === 1);
      const firstMonth = col[0].utcMonth;
      if (!soonNewMonth) {
        colLabel = formatUtcMonthShort(firstMonth, loc);
        lastLabeledMonth = firstMonth;
      }
    }
    for (const c of col) {
      c.monthLabel = colLabel;
    }
  }

  return {
    weeks,
    todayKey,
    days,
  };
}
