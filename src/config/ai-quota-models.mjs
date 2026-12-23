// Structured 5-locale model pool isolation & subscription tier quota specifications
// for Antigravity, ChatGPT (Codex), Claude, and xAI Grok.

export const AI_QUOTA_VENDOR_ORDER = Object.freeze(["antigravity", "openai", "claude", "grok"]);

export const VENDOR_SLUG_BY_ID = Object.freeze({
  antigravity: "antigravity",
  openai: "chatgpt",
  claude: "claude",
  grok: "grok",
});

export const VENDOR_ID_BY_SLUG = Object.freeze({
  antigravity: "antigravity",
  gemini: "antigravity",
  chatgpt: "openai",
  codex: "openai",
  claude: "claude",
  grok: "grok",
});

export const HQ_TZ_IANA = "America/Los_Angeles";

export const AI_QUOTA_MODEL_POOLS = Object.freeze({
  antigravity: {
    id: "antigravity",
    slug: "antigravity",
    hqTimezone: HQ_TZ_IANA,
    hqLabel: {
      "zh-CN": "Google 湾区",
      "zh-TW": "Google 灣區",
      en: "Google Bay Area",
      ja: "Google ベイエリア",
      ko: "Google 베이 에어리어",
    },
    brandName: "Antigravity",
    usagePath: "Antigravity Settings / Account Quota",
    nudgeUrl:
      "https://x.com/intent/post?text=" +
      encodeURIComponent("@_mohansolo @antigravity Any Gemini quota reset planned soon? 🙏"),
    fiveHourSupported: true,
    tiers: [
      {
        id: "ag-pro",
        hasFiveHour: true,
        weeklyDays: 7,
        label: {
          "zh-CN": "Google AI Pro（5h 滚动 + 7 天周上限）",
          "zh-TW": "Google AI Pro（5h 滾動 + 7 天週上限）",
          en: "Google AI Pro (5h rolling + 7d weekly)",
          ja: "Google AI Pro（5h ローリング + 7日上限）",
          ko: "Google AI Pro (5시간 롤링 + 7일 주간 한도)",
        },
      },
      {
        id: "ag-ultra",
        hasFiveHour: true,
        weeklyDays: 7,
        label: {
          "zh-CN": "Google AI Ultra（5h 滚动 + 高优先级周池）",
          "zh-TW": "Google AI Ultra（5h 滾動 + 高優先週池）",
          en: "Google AI Ultra (5h rolling + priority 7d)",
          ja: "Google AI Ultra（5h ローリング + 優先 7日枠）",
          ko: "Google AI Ultra (5시간 롤링 + 우선 주간 풀)",
        },
      },
      {
        id: "ag-plus",
        hasFiveHour: false,
        weeklyDays: 7,
        label: {
          "zh-CN": "Google AI Plus / Free（按周周期刷新）",
          "zh-TW": "Google AI Plus / Free（按週週期刷新）",
          en: "Google AI Plus / Free (Weekly cycle only)",
          ja: "Google AI Plus / Free（週次更新のみ）",
          ko: "Google AI Plus / Free (주간 갱신 전용)",
        },
      },
    ],
    pools: {
      "zh-CN": [
        {
          name: "Gemini 共享模型池",
          detail: "2026-12 起 Antigravity 已下线 Gemini 3.8 Flash 与 Argon，算力整合至 Gemini 4 Neon / Carbon / Hydrogen 与 Pro / Flash 统一共享配额池。",
          tone: "primary",
        },
        {
          name: "第三方模型独立池",
          detail: "Claude / GPT-OSS 等非 Gemini 模型在 Antigravity 内拥有独立额度桶，不挤占 Gemini 主池。",
          tone: "secondary",
        },
        {
          name: "档位窗口与 RPD",
          detail: "Free / AI Plus 为按周周期刷新；AI Pro / Ultra 为 5h 滚动 + 7d 周双限；AI Studio / Gemini CLI 免费 RPD 于美西 00:00 PT 归零。",
          tone: "note",
        },
      ],
      "zh-TW": [
        {
          name: "Gemini 共享模型池",
          detail: "2026-12 起 Antigravity 已下線 Gemini 3.8 Flash 與 Argon，算力整合至 Gemini 4 Neon / Carbon / Hydrogen 與 Pro / Flash 統一共享配額池。",
          tone: "primary",
        },
        {
          name: "第三方模型獨立池",
          detail: "Claude / GPT-OSS 等非 Gemini 模型在 Antigravity 內擁有獨立額度桶，不佔用 Gemini 主池。",
          tone: "secondary",
        },
        {
          name: "方案視窗與 RPD",
          detail: "Free / AI Plus 採每週刷新；AI Pro / Ultra 為 5h 滾動 + 7d 週雙限；AI Studio / CLI 免費 RPD 於美西 00:00 PT 歸零。",
          tone: "note",
        },
      ],
      en: [
        {
          name: "Shared Gemini Model Pool",
          detail: "Following the Dec 2026 retirement of Gemini 3.8 Flash and Argon, Gemini 4 Neon, Carbon, Hydrogen, Pro & Flash share one consolidated pool.",
          tone: "primary",
        },
        {
          name: "Isolated 3rd-Party Pool",
          detail: "Non-Gemini models (Claude / GPT-OSS in Antigravity) consume a separate bucket and do not drain Gemini quota.",
          tone: "secondary",
        },
        {
          name: "Tier Windows & PT Midnight RPD",
          detail: "Free / AI Plus refresh on a 7d weekly cadence; AI Pro / Ultra use 5h rolling + 7d cap. AI Studio / CLI free RPD resets at 00:00 PT.",
          tone: "note",
        },
      ],
      ja: [
        {
          name: "Gemini 共通モデルプール",
          detail: "2026年12月に Gemini 3.8 Flash と Argon が終了し、Gemini 4 Neon / Carbon / Hydrogen・Pro / Flash が単一の共通プールを共有します。",
          tone: "primary",
        },
        {
          name: "サードパーティ独立プール",
          detail: "Antigravity 内の非 Gemini モデル（Claude / GPT-OSS 等）は別枠で計算され、Gemini 本体を消費しません。",
          tone: "secondary",
        },
        {
          name: "プラン枠と 00:00 PT リセット",
          detail: "Free / AI Plus は週次更新、AI Pro / Ultra は 5h ローリング + 7日上限。AI Studio / CLI 無料 RPD は毎日 00:00 PT にリセット。",
          tone: "note",
        },
      ],
      ko: [
        {
          name: "Gemini 통합 모델 풀",
          detail: "2026년 12월 Gemini 3.8 Flash와 Argon이 종료되어 Gemini 4 Neon / Carbon / Hydrogen·Pro / Flash가 하나의 공통 풀을 공유합니다.",
          tone: "primary",
        },
        {
          name: "서드파티 독립 풀",
          detail: "Antigravity 내 비-Gemini 모델(Claude / GPT-OSS 등)은 별도 버킷을 사용하여 Gemini 풀을 소모하지 않습니다.",
          tone: "secondary",
        },
        {
          name: "요금제 창 및 00:00 PT 초기화",
          detail: "Free / AI Plus는 주간 갱신, AI Pro / Ultra는 5시간 롤링 + 7일 상한이 적용됩니다. AI Studio / CLI 무료 RPD는 매일 00:00 PT 초기화.",
          tone: "note",
        },
      ],
    },
  },
  openai: {
    id: "openai",
    slug: "chatgpt",
    hqTimezone: HQ_TZ_IANA,
    hqLabel: {
      "zh-CN": "OpenAI 旧金山",
      "zh-TW": "OpenAI 舊金山",
      en: "OpenAI San Francisco",
      ja: "OpenAI サンフランシスコ",
      ko: "OpenAI 샌프란시스코",
    },
    brandName: "ChatGPT",
    usagePath: "ChatGPT Settings > Usage / Codex CLI `/usage`",
    nudgeUrl:
      "https://x.com/intent/post?text=" +
      encodeURIComponent("@thsottiaux @OpenAIDevs When is the next Codex reset wave? 🙏"),
    fiveHourSupported: true,
    tiers: [
      {
        id: "chatgpt-plus",
        hasFiveHour: true,
        weeklyDays: 7,
        label: {
          "zh-CN": "ChatGPT Plus ($20 · 5h 突发 + 7 天滚动周池)",
          "zh-TW": "ChatGPT Plus ($20 · 5h 突發 + 7 天滾動週池)",
          en: "ChatGPT Plus ($20 · 5h burst + 7d rolling)",
          ja: "ChatGPT Plus ($20 · 5h 枠 + 7日ローリング)",
          ko: "ChatGPT Plus ($20 · 5시간 + 7일 롤링)",
        },
      },
      {
        id: "chatgpt-pro-200",
        hasFiveHour: false,
        weeklyDays: 7,
        label: {
          "zh-CN": "ChatGPT Pro 100/200/500（无 5h 限制 · 纯 7 天周池）",
          "zh-TW": "ChatGPT Pro 100/200/500（無 5h 限制 · 純 7 天週池）",
          en: "ChatGPT Pro 100/200/500 (No 5h limit · 7d weekly)",
          ja: "ChatGPT Pro 100/200/500（5h 制限なし · 7日週池）",
          ko: "ChatGPT Pro 100/200/500 (5시간 제한 없음 · 7일 주간)",
        },
      },
      {
        id: "chatgpt-business",
        hasFiveHour: true,
        weeklyDays: 7,
        label: {
          "zh-CN": "Business / Team（5h + 7d · 高频重置卡）",
          "zh-TW": "Business / Team（5h + 7d · 高頻重置卡）",
          en: "Business / Team (5h + 7d + frequent reset cards)",
          ja: "Business / Team（5h + 7日 + リセットカード多め）",
          ko: "Business / Team (5시간 + 7일 + 초기화 카드 빈번)",
        },
      },
    ],
    pools: {
      "zh-CN": [
        {
          name: "Chat + Work + Codex 统一共享额度池",
          detail: "2026-12 起 Plus / Pro / Business 已合并 Chat 与 Work，ChatGPT（Medium+ 推理、Work 工具、语音、生图）与 Codex 共用同一份按 Token 计量的共享额度；Instant 文本回复（含联网与附件问答）不消耗共享池。",
          tone: "primary",
        },
        {
          name: "重置卡 vs 全员重置 · Pro 无 5h 限制",
          detail: "全员重置即时刷新用量；重置卡（Banked Reset）留存于 Settings > Usage 或 Codex `/status`（常规 30 天内有效）手动兑换；Pro 100/200/500 无 5h 限制，开发者 API Credits 与订阅池互不相通。",
          tone: "secondary",
        },
        {
          name: "GPT-6.3 Astra 与个人周周期",
          detail: "GPT-6.3 Astra 已随合并进入 Chat 并支持 3× 用量策略，个人 7 天周上限于重置后首条消息起滑动重启。",
          tone: "note",
        },
      ],
      "zh-TW": [
        {
          name: "Chat + Work + Codex 統一共享額度池",
          detail: "2026-12 起 Plus / Pro / Business 已合併 Chat 與 Work，ChatGPT（Medium+ 推理、Work 工具、語音、生圖）與 Codex 共用同一份按 Token 計量的共享額度；Instant 文字回覆（含聯網與附件問答）不消耗共享池。",
          tone: "primary",
        },
        {
          name: "重置卡 vs 全員重置 · Pro 無 5h 限制",
          detail: "全員重置即時刷新用量；Banked Reset 卡留存於 Settings > Usage 或 Codex `/status`（常規 30 天內有效）手動兌換；Pro 100/200/500 無 5h 限制，開發者 API Credits 與訂閱池互不相通。",
          tone: "secondary",
        },
        {
          name: "GPT-6.3 Astra 與個人週週期",
          detail: "GPT-6.3 Astra 已隨合併進入 Chat 並支援 3× 用量策略，個人 7 天週上限自重置後首則訊息起滑動重啟。",
          tone: "note",
        },
      ],
      en: [
        {
          name: "Unified Chat + Work + Codex Shared Pool",
          detail: "Since Dec 2026, Plus, Pro & Business share one token-measured usage pool across ChatGPT (Medium+ reasoning, Work tools, Voice, images) and Codex; Instant text replies (incl. web search & file Q&A) do not draw from it.",
          tone: "primary",
        },
        {
          name: "Banked Cards & Pro No-5h Separation",
          detail: "Global resets clear usage immediately; banked cards stay in Settings > Usage or Codex `/status` (~30d expiry). Pro 100/200/500 have no 5h cap; Platform API credits stay separate from subscriptions.",
          tone: "secondary",
        },
        {
          name: "GPT-6.3 Astra & Sliding 7d Cycle",
          detail: "GPT-6.3 Astra is now live in Chat alongside Codex; individual 7-day cycles start on your first message after a reset.",
          tone: "note",
        },
      ],
      ja: [
        {
          name: "Chat + Work + Codex 統合共有プール",
          detail: "2026年12月より Plus / Pro / Business で Chat と Work が統合され、ChatGPT（Medium+ 推論・Work・音声・画像）と Codex が単一の共有トークン枠を使用します（Instant テキスト返信は消費対象外）。",
          tone: "primary",
        },
        {
          name: "リセットカード・Pro 5h無制限・API分離",
          detail: "全体リセットは即時反映、Banked Reset カードは Settings > Usage や Codex `/status`（約30日間有効）で手動適用。Pro 100/200/500 は 5h 上限なし、API クレジットとは別管理。",
          tone: "secondary",
        },
        {
          name: "GPT-6.3 Astra と週次サイクル",
          detail: "GPT-6.3 Astra が統合に合わせて Chat にも対応。7日間サイクルはリセット後の初回送信から開始します。",
          tone: "note",
        },
      ],
      ko: [
        {
          name: "Chat + Work + Codex 통합 공유 풀",
          detail: "2026년 12월부터 Plus / Pro / Business에서 Chat과 Work가 통합되어 ChatGPT(Medium+ 추론·Work·음성·이미지)와 Codex가 하나의 토큰 기반 공유 한도를 사용합니다(Instant 텍스트 응답은 제외).",
          tone: "primary",
        },
        {
          name: "초기화 카드·Pro 5시간 무제한·API 분리",
          detail: "전체 초기화는 즉시 적용되며 Banked Reset 카드는 Settings > Usage 또는 Codex `/status`(약 30일 유효)에서 수동 적용합니다. Pro 100/200/500은 5시간 제한이 없고 API 크레딧은 별도 관리됩니다.",
          tone: "secondary",
        },
        {
          name: "GPT-6.3 Astra 및 주간 주기",
          detail: "GPT-6.3 Astra가 통합과 함께 Chat에 적용되었으며, 7일 주기는 초기화 이후 첫 메시지부터 다시 시작됩니다.",
          tone: "note",
        },
      ],
    },
  },
  claude: {
    id: "claude",
    slug: "claude",
    hqTimezone: HQ_TZ_IANA,
    hqLabel: {
      "zh-CN": "Anthropic 旧金山",
      "zh-TW": "Anthropic 舊金山",
      en: "Anthropic San Francisco",
      ja: "Anthropic サンフランシスコ",
      ko: "Anthropic 샌프란시스코",
    },
    brandName: "Claude",
    usagePath: "Settings > Usage (`clau.de/reset`)",
    nudgeUrl:
      "https://x.com/intent/post?text=" +
      encodeURIComponent("@ClaudeDevs @bcherny Hoping for a Claude weekly reset card soon 🙏"),
    fiveHourSupported: true,
    tiers: [
      {
        id: "claude-pro",
        hasFiveHour: true,
        weeklyDays: 7,
        label: {
          "zh-CN": "Claude Pro ($20 · 5h 滚动 + 固定周日历周期)",
          "zh-TW": "Claude Pro ($20 · 5h 滾動 + 固定週日曆週期)",
          en: "Claude Pro ($20 · 5h rolling + fixed 7d reset)",
          ja: "Claude Pro ($20 · 5h ローリング + 固定 7日周期)",
          ko: "Claude Pro ($20 · 5시간 롤링 + 고정 주간 주기)",
        },
      },
      {
        id: "claude-max-5x",
        hasFiveHour: true,
        weeklyDays: 7,
        label: {
          "zh-CN": "Claude Max 5x ($100 · 5h 滚动 + 5 倍周限额)",
          "zh-TW": "Claude Max 5x ($100 · 5h 滾動 + 5 倍週限額)",
          en: "Claude Max 5x ($100 · 5h rolling + 5x weekly)",
          ja: "Claude Max 5x ($100 · 5h + 5倍週上限)",
          ko: "Claude Max 5x ($100 · 5시간 + 5배 주간 한도)",
        },
      },
      {
        id: "claude-max-20x",
        hasFiveHour: false,
        weeklyDays: 7,
        label: {
          "zh-CN": "Claude Ultra ($200 · 10× Pro 周池 · 验证后无 5h 限制 + Fable 独立周限)",
          "zh-TW": "Claude Ultra ($200 · 10× Pro 週池 · 驗證後無 5h 限制 + Fable 獨立週限)",
          en: "Claude Ultra ($200 · 10x Pro weekly · no 5h cap + Fable pool)",
          ja: "Claude Ultra ($200 · Pro比10倍週枠・認証後5h制限なし + Fable別枠)",
          ko: "Claude Ultra ($200 · Pro 10배 주간 · 인증 후 5시간 제한 없음 + Fable 별도)",
        },
      },
    ],
    pools: {
      "zh-CN": [
        {
          name: "5 小时滚动窗口 + 固定周刷新锚点",
          detail: "5h 会话窗口自第一条消息起算；每周配额采用固定每周时刻刷新，即便官方发全员重置也不顺延你的固定周重置日。",
          tone: "primary",
        },
        {
          name: "总池与单模型池（Sonnet / Opus / Fable）",
          detail: "Claude Code 同时计算全模型总周限与高阶模型分池上限；全模型重置卡可在 Settings > Usage 或 clau.de/reset 核销。",
          tone: "secondary",
        },
        {
          name: "促销推广额度（Duet Credits）",
          detail: "部分美国地区 Pro / Max / Ultra / Team 用户可触发每周 \$500、最高 \$3,000（至 12 月 31 日）限时补贴额度。",
          tone: "note",
        },
      ],
      "zh-TW": [
        {
          name: "5 小時滾動視窗 + 固定週刷新錨點",
          detail: "5h 會話視窗自第一則訊息起算；每週配額採固定每週時刻刷新，即使官方全員重置也不順延既有週重置日。",
          tone: "primary",
        },
        {
          name: "總池與單模型池（Sonnet / Opus / Fable）",
          detail: "Claude Code 同時計算全模型總週限與高階模型分池上限；重置卡可於 Settings > Usage 或 clau.de/reset 核銷。",
          tone: "secondary",
        },
        {
          name: "促銷推廣額度（Duet Credits）",
          detail: "符合資格之美國區 Pro / Max / Ultra / Team 用戶享有每週 \$500、累計最高 \$3,000（至 12 月 31 日）限時補貼。",
          tone: "note",
        },
      ],
      en: [
        {
          name: "5h Rolling Session + Fixed Weekly Anchor",
          detail: "5h sessions start on your first prompt. Your weekly quota clock stays pinned to its fixed weekday/hour even after global resets.",
          tone: "primary",
        },
        {
          name: "Aggregate + Per-Model Weekly Pools",
          detail: "Claude Code tracks both aggregate weekly usage and per-model buckets (Opus / Sonnet / Fable); cards redeem at clau.de/reset.",
          tone: "secondary",
        },
        {
          name: "Duet Promo Credits",
          detail: "Eligible US Pro / Max / Ultra / Team subscribers receive up to $500/wk ($3,000 cap through Dec 31).",
          tone: "note",
        },
      ],
      ja: [
        {
          name: "5時間ローリング + 固定週次アンカー",
          detail: "5h 枠は初回送信から開始。週次リセット時刻は固定されており、全体リセットが行われても元の曜日・時刻は動きません。",
          tone: "primary",
        },
        {
          name: "総合プール + モデル別週枠",
          detail: "全体の週間上限とモデル別枠（Opus / Sonnet / Fable）を併用。カードは Settings > Usage または clau.de/reset で引換。",
          tone: "secondary",
        },
        {
          name: "Duet プロモーションクレジット",
          detail: "対象の米国 Pro / Max / Ultra / Team 契約者向けに週 \$500・上限 \$3,000（12月31日まで）の特典を付与。",
          tone: "note",
        },
      ],
      ko: [
        {
          name: "5시간 롤링 + 고정 주간 앵커",
          detail: "5시간 창은 첫 메시지부터 계산되며, 주간 초기화 요일·시각은 전체 초기화와 무관하게 고정됩니다.",
          tone: "primary",
        },
        {
          name: "전체 풀 + 모델별 주간 풀",
          detail: "전체 주간 한도와 모델별 풀(Opus / Sonnet / Fable)을 병행합니다. 카드는 clau.de/reset 에서 사용합니다.",
          tone: "secondary",
        },
        {
          name: "Duet 프로모션 크레딧",
          detail: "미국 대상 Pro / Max / Ultra / Team 구독자에게 주 \$500(최대 \$3,000, 12월 31일까지) 프로모션 크레딧이 제공됩니다.",
          tone: "note",
        },
      ],
    },
  },
  grok: {
    id: "grok",
    slug: "grok",
    hqTimezone: HQ_TZ_IANA,
    hqLabel: {
      "zh-CN": "xAI 湾区",
      "zh-TW": "xAI 灣區",
      en: "xAI Bay Area",
      ja: "xAI ベイエリア",
      ko: "xAI 베이 에어리어",
    },
    brandName: "Grok",
    usagePath: "Grok Settings > Usage (Desktop / Mobile)",
    nudgeUrl:
      "https://x.com/intent/post?text=" +
      encodeURIComponent("@grok @bot @elonmusk Hoping for a Grok / Grok Bot quota reset soon 🙏"),
    fiveHourSupported: true,
    tiers: [
      {
        id: "grok-supergrok",
        hasFiveHour: true,
        weeklyDays: 7,
        label: {
          "zh-CN": "SuperGrok（5h 会话窗 + 每周用量重置）",
          "zh-TW": "SuperGrok（5h 會話窗 + 每週用量重置）",
          en: "SuperGrok (5h session + 7d weekly limit)",
          ja: "SuperGrok（5h セッション + 7日週上限）",
          ko: "SuperGrok (5시간 세션 + 7일 주간 한도)",
        },
      },
      {
        id: "grok-bot-cursor",
        hasFiveHour: false,
        weeklyDays: 7,
        label: {
          "zh-CN": "Grok Bot / Cursor Pro（Bot 独立周池）",
          "zh-TW": "Grok Bot / Cursor Pro（Bot 獨立週池）",
          en: "Grok Bot / Cursor Pro (Isolated Bot 7d pool)",
          ja: "Grok Bot / Cursor Pro（Bot 独立週次プール）",
          ko: "Grok Bot / Cursor Pro (Bot 독립 주간 풀)",
        },
      },
      {
        id: "grok-free",
        hasFiveHour: true,
        weeklyDays: 2,
        label: {
          "zh-CN": "Grok 免费层（短周期滚动冷却）",
          "zh-TW": "Grok 免費層（短週期滾動冷卻）",
          en: "Grok Free Tier (Short rolling cooldown)",
          ja: "Grok 無料プラン（短期ローリング回復）",
          ko: "Grok 무료 플랜 (단기 롤링 쿨다운)",
        },
      },
    ],
    pools: {
      "zh-CN": [
        {
          name: "The X Subscription 共享周度额度池",
          detail: "2026 年底统一订阅下，付费席位的每周额度池由 Grok、Cursor 与 Grok Bot 第一方用量共享；达到周上限后可通过预付 Additional Usage 额度继续使用。",
          tone: "primary",
        },
        {
          name: "Reset Token 重置卡与免费层隔离",
          detail: "Free 对话/语音按未公开周期独立计数；官方发放的 Reset Token 重置卡需前往桌面端或 App 的 Settings > Usage 手动启用（常见约 30 天内有效）。",
          tone: "secondary",
        },
        {
          name: "信源与状态透明声明",
          detail: "status.x.ai 当前启用 Cloudflare 质询拦截且本站绝不绕过；Grok 雷达由 @grok / @bot / @elonmusk / @SpaceXSI 与 linux.do #grok 双路实测支撑。",
          tone: "note",
        },
      ],
      "zh-TW": [
        {
          name: "The X Subscription 共享週度額度池",
          detail: "2026 年底統一訂閱下，付費席位的每週額度池由 Grok、Cursor 與 Grok Bot 第一方用量共享；達週上限後可透過預付 Additional Usage 額度續用。",
          tone: "primary",
        },
        {
          name: "Reset Token 重置卡與免費層隔離",
          detail: "Free 對話/語音按未公開週期獨立計算；官方發放之 Reset Token 重置卡需至桌面或 App 的 Settings > Usage 手動啟用（常見約 30 天內有效）。",
          tone: "secondary",
        },
        {
          name: "信源與狀態透明聲明",
          detail: "status.x.ai 目前啟用 Cloudflare 驗證且本站絕不繞過；Grok 雷達由 @grok / @bot / @elonmusk / @SpaceXSI 與 linux.do #grok 雙路支撐。",
          tone: "note",
        },
      ],
      en: [
        {
          name: "The X Subscription Shared Weekly Pool",
          detail: "Each paid seat shares one weekly pool across eligible first-party Grok, Cursor, and Grok Bot usage; prepaid Additional Usage credits continue work past the weekly cap.",
          tone: "primary",
        },
        {
          name: "Reset Tokens & Free Tier Separation",
          detail: "Free Chat/Voice runs on a separate undisclosed schedule. Promotional reset tokens stay banked in Grok desktop/mobile Settings > Usage until activated.",
          tone: "secondary",
        },
        {
          name: "Source Transparency Notice",
          detail: "status.x.ai enforces a Cloudflare challenge (never bypassed here); Grok tracking pairs official X posts with linux.do #grok corroboration.",
          tone: "note",
        },
      ],
      ja: [
        {
          name: "The X Subscription 共通週次プール",
          detail: "有料シートは Grok・Cursor・Grok Bot の対象ファーストパーティ利用で週次プールを共有します。週上限後は前払いの Additional Usage クレジットで継続可能です。",
          tone: "primary",
        },
        {
          name: "Reset Token と無料枠の分離",
          detail: "無料チャット／音声は非公開サイクルで別管理。配布されたリセットトークンは Settings > Usage から手動適用できます。",
          tone: "secondary",
        },
        {
          name: "ステータス取得方針の明示",
          detail: "status.x.ai の Cloudflare 保護はバイパスせず、公式 X（@grok / @bot / @elonmusk / @SpaceXSI）と linux.do #grok のみで監視します。",
          tone: "note",
        },
      ],
      ko: [
        {
          name: "The X Subscription 통합 주간 풀",
          detail: "유료 좌석은 Grok·Cursor·Grok Bot 퍼스트파티 사용량에서 주간 풀을 공유하며, 한도 도달 시 선불 Additional Usage 크레딧으로 이어서 사용할 수 있습니다.",
          tone: "primary",
        },
        {
          name: "Reset Token 및 무료 플랜 분리",
          detail: "무료 채팅·음성은 비공개 주기로 별도 관리됩니다. 배포된 리셋 토큰은 데스크톱/모바일 Settings > Usage에서 직접 활성화할 수 있습니다.",
          tone: "secondary",
        },
        {
          name: "상태 수집 투명성 고지",
          detail: "status.x.ai의 Cloudflare 보안 차단은 우회하지 않으며 공식 X 계정과 linux.do #grok 커뮤니티 신호를 교차 검증합니다.",
          tone: "note",
        },
      ],
    },
  },
});

export function getLocalizedModelPools(locale = "zh-CN", vendorId = "") {
  const loc = ["zh-CN", "zh-TW", "en", "ja", "ko"].includes(locale) ? locale : "zh-CN";
  const ids = vendorId && AI_QUOTA_MODEL_POOLS[vendorId] ? [vendorId] : AI_QUOTA_VENDOR_ORDER;
  return ids.map((id) => {
    const raw = AI_QUOTA_MODEL_POOLS[id];
    return {
      id: raw.id,
      slug: raw.slug,
      brandName: raw.brandName,
      hqTimezone: raw.hqTimezone,
      hqLabel: raw.hqLabel[loc] || raw.hqLabel["zh-CN"],
      usagePath: raw.usagePath,
      nudgeUrl: raw.nudgeUrl,
      fiveHourSupported: raw.fiveHourSupported,
      tiers: raw.tiers.map((t) => ({
        id: t.id,
        hasFiveHour: t.hasFiveHour,
        weeklyDays: t.weeklyDays,
        label: t.label[loc] || t.label["zh-CN"],
      })),
      pools: raw.pools[loc] || raw.pools["zh-CN"],
    };
  });
}

/**
 * Verified current subscription promotions / student programs / Black Friday facts across 4 vendors.
 * Strictly sourced from official announcements & official billing pages (no affiliate coupon rumor spam).
 */
export const AI_QUOTA_PROMO_GUIDE = Object.freeze({
  antigravity: {
    hasActivePromo: true,
    url: "https://one.google.com/ai-student",
    secondaryUrl: "https://one.google.com/",
    badge: {
      "zh-CN": "🎁 学生免1年 (12/31止)",
      "zh-TW": "🎁 學生免1年 (12/31止)",
      en: "🎁 1yr Student Offer (ends 12/31)",
      ja: "🎁 学生1年無料 (12/31迄)",
      ko: "🎁 학생 1년 무료 (12/31 마감)",
    },
    title: {
      "zh-CN": "Google One：高校学生免费领 1 年 AI Pro / AI Plus（12/31 截止 · 黑五 5 折已结束）",
      "zh-TW": "Google One：高校學生免費領 1 年 AI Pro / AI Plus（12/31 截止 · 黑五 5 折已結束）",
      en: "Google One: Free 1-Yr Student AI Pro / AI Plus (Ends Dec 31 · BF 50% Off Ended)",
      ja: "Google One：学生向け 1年無料 AI Pro / AI Plus（12/31迄・BF50%割引終了）",
      ko: "Google One: 대학생 1년 무료 AI Pro / AI Plus (12/31 마감 · BF 50% 종료)",
    },
    detail: {
      "zh-CN":
        "1) 美区年满 18 岁高校学生经 SheerID 验证可免费领 1 年 Google AI Pro（其余 140+ 国家/地区学生领 1 年 AI Plus），活动截止 2026-12-31；2) 2026 年 Google One 黑五首年 5 折早鸟促销已于 11-26 结束。",
      "zh-TW":
        "1) 美區年滿 18 歲大學生經 SheerID 驗證免費領 1 年 Google AI Pro（其餘 140+ 國家/地區學生領 AI Plus），截止 2026-12-31；2) 2026 Google One 黑五首年 5 折早鳥促銷已於 11-26 結束。",
      en: "1) Verified US college students (18+) via SheerID get 1 year of Google AI Pro free (AI Plus in 140+ other countries) through Dec 31, 2026; 2) Google One's 50% off Black Friday Early Access offer ended on Nov 26, 2026.",
      ja: "1) 米国の大学生は SheerID 認証で Google AI Pro が 1年間無料（他 140+ カ国は AI Plus 1年無料、2026-12-31 締切）；2) Google One ブラックフライデー初年度 50% オフ早期割引は 11-26 に終了しました。",
      ko: "1) 미국 대학생은 SheerID 인증 시 Google AI Pro 1년 무료(140+개국 AI Plus 1년 무료, 2026-12-31 마감); 2) Google One 블랙프라이데이 첫해 50% 얼리 액세스 할인은 11-26 종료되었습니다.",
    },
  },
  openai: {
    hasActivePromo: false,
    url: "https://chatgpt.com/pricing",
    secondaryUrl: "https://openai.com/chatgpt/education/",
    badge: {
      "zh-CN": "ℹ️ 无公开折扣 · Edu/企业试用",
      "zh-TW": "ℹ️ 無公開折扣 · Edu/企業試用",
      en: "ℹ️ No Public Code · Edu / Biz Trial",
      ja: "ℹ️ 公開割引なし · Edu/法人試用",
      ko: "ℹ️ 공용 할인 없음 · Edu/기업 체험",
    },
    title: {
      "zh-CN": "ChatGPT / Codex：无公开个人促销码 · 高校 Edu 与企业版试用进行中",
      "zh-TW": "ChatGPT / Codex：無公開個人促銷碼 · 高校 Edu 與企業版試用進行中",
      en: "ChatGPT / Codex: No Public Personal Promo · Campus Edu & Enterprise Trial Active",
      ja: "ChatGPT / Codex：個人向け割引コードなし・大学 Edu と法人試用を実施中",
      ko: "ChatGPT / Codex: 개인 공용 할인 없음 · 대학 Edu 및 기업 체험 운영",
    },
    detail: {
      "zh-CN":
        "OpenAI 官方不对 ChatGPT Plus/Pro/Codex 提供黑五或公开个人折扣码（美区学生 4 个月免费 Plus 已于 10-31 截止）；目前保留合作高校 ChatGPT Edu SSO、美区退伍军人 1 年期 Plus 认证，以及持续至 2027-01-13 的 ChatGPT Enterprise 免费试用。",
      "zh-TW":
        "OpenAI 官方不對 ChatGPT Plus/Pro/Codex 提供黑五或公開個人優惠碼（美區學生 4 個月免費活動已於 10-31 截止）；目前保留合作大學 ChatGPT Edu SSO、美區退伍軍人方案及至 2027-01-13 截止的 Enterprise 免費試用。",
      en: "OpenAI offers no public promo codes for Plus/Pro/Codex (the US student 4-month Plus promo closed Oct 31, 2026). Ongoing programs include campus ChatGPT Edu SSO, the US Veterans 1-year Plus offer, and a ChatGPT Enterprise free trial open through Jan 13, 2027.",
      ja: "OpenAI は Plus/Pro/Codex の個人向け公開割引コードを提供していません（米国学生4ヶ月無料は 10-31 終了）。現在は提携大学の ChatGPT Edu、米国退役軍人向け 1年プラン、および 2027-01-13 までの Enterprise 無料試用が継続中です。",
      ko: "OpenAI는 Plus/Pro/Codex 개인용 할인 코드를 제공하지 않습니다(미국 학생 4개월 무료는 10-31 종료). 협약 대학 ChatGPT Edu SSO, 미국 참전용사 1년 프로그램 및 2027-01-13까지 Enterprise 무료 체험이 운영 중입니다.",
    },
  },
  claude: {
    hasActivePromo: true,
    url: "https://support.anthropic.com/",
    secondaryUrl: "https://claude.ai/pricing",
    badge: {
      "zh-CN": "🎁 Duet $3k · 年付/预付最高省30%",
      "zh-TW": "🎁 Duet $3k · 年付/預付最高省30%",
      en: "🎁 Duet $3k · Up to 30% Prepaid/Annual",
      ja: "🎁 Duet $3k · 年払/前払最大30%割",
      ko: "🎁 Duet $3k · 연간/선불 최대 30%↓",
    },
    title: {
      "zh-CN": "Claude：Duet 补贴至 12/31 · Pro 年付 $17/月 · 用量预付包最高 7 折",
      "zh-TW": "Claude：Duet 補貼至 12/31 · Pro 年付 $17/月 · 用量預付包最高 7 折",
      en: "Claude: Duet $500/wk Credits (Dec 31) · Annual Pro $17/mo · Prepaid Usage Bundles",
      ja: "Claude：Duet 週$500（12/31迄）・Pro年払$17/月・前払クレジット最大30%割引",
      ko: "Claude: Duet 주 $500(12/31까지) · Pro 연$17/월 · 선불 크레딧 번들 최대 30%↓",
    },
    detail: {
      "zh-CN":
        "Anthropic 无个人公开折扣码与个人 .edu 折扣；进行中权益包括：1) Pro 年付 $200/年（折合 $17/月）、Team 年付 $20/月；2) Usage 设置页预付 Extra Usage 额度包享 10%–30% 折扣（注意 12/07 起新购预付额度 12 个月到期）；3) 受邀美区 Max 创作者 Duet 补贴每周最高 $500（上限 $3,000，至 2026-12-31）及 7 天 Guest Pass；4) 合作高校 Claude for Education。",
      "zh-TW":
        "Anthropic 無個人公開優惠碼與個人 .edu 折扣；進行中權益包括：1) Pro 年付 $200/年（約 $17/月）；2) Usage 設定頁預付 Extra Usage 額度包享 10%–30% 折扣（12/07 起新購預付額度 12 個月到期）；3) 受邀美區 Max 創作者 Duet 補貼每週最高 $500（上限 $3,000，至 2026-12-31）與 7 天 Guest Pass；4) 合作大學 Claude for Education。",
      en: "No public coupons or individual .edu discounts. Active options: 1) Annual Pro at $17/mo ($200/yr) and Team at $20/mo; 2) Prepaid Extra Usage bundles in Settings > Usage (10%–30% off; credits purchased on/after Dec 7 expire in 12 months); 3) Invited US Duet creator credits up to $500/wk ($3,000 cap through Dec 31, 2026) and 7-day Guest Passes; 4) Partner Claude for Education.",
      ja: "公開クーポン・個人 .edu 割引は非実施。実施中の特典：1) Pro 年払 $17/月（$200/年）；2) Usage 設定の前払い追加枠バンドル 10%–30% 割引（12/07以降購入分は有効期限12ヶ月）；3) 米国対象 Duet 補助（週上限$500・最大$3,000、12/31迄）と7日間 Guest Pass；4) 提携大学 Claude for Education。",
      ko: "공용 쿠폰 및 개인 .edu 할인은 없습니다. 활성 혜택: 1) Pro 연간 $17/월($200/년); 2) Usage 설정 내 선불 추가 크레딧 번들 10%–30% 할인(12/07 이후 구매분 12개월 만료); 3) 미국 초청 Duet 크레딧(주 $500·최대 $3,000, 12/31까지) 및 7일 게스트 패스; 4) 협약 대학 Claude for Education.",
    },
  },
  grok: {
    hasActivePromo: false,
    url: "https://grok.com/plans",
    secondaryUrl: "https://x.com/i/premium_sign_up",
    badge: {
      "zh-CN": "ℹ️ 年付省约2月 · 看账单页",
      "zh-TW": "ℹ️ 年付省約2月 · 看帳單頁",
      en: "ℹ️ Annual ~2 Mo Off · Check Billing",
      ja: "ℹ️ 年払約2ヶ月分得 · 請求画面",
      ko: "ℹ️ 연간 약 2개월↓ · 결제화면",
    },
    title: {
      "zh-CN": "Grok：无公开个人促销码 · 年付方案等效省约 2 个月（~16.7%）",
      "zh-TW": "Grok：無公開個人促銷碼 · 年付方案等效省約 2 個月（~16.7%）",
      en: "Grok: No Public Promo Code · Annual Billing Saves ~2 Months (~16.7%)",
      ja: "Grok：公開クーポンなし · 年払いで約2ヶ月分相当（~16.7%）割引",
      ko: "Grok: 공용 할인 코드 없음 · 연간 결제 시 약 2개월분(~16.7%) 절약",
    },
    detail: {
      "zh-CN":
        "xAI 与统一 X 订阅方案不对外部发放个人促销码（早前黑五及 .edu 限免均已结束）；目前在 grok.com/plans 选择年付可享约 10 个月价格用 12 个月（Plus $80/年、Premium $300/年、Super $1,000/年、Ultra $2,000/年），旧版 SuperGrok 以账户账单页保留政策为准。",
      "zh-TW":
        "xAI 與統一 X 訂閱方案不對外發放個人折扣碼（早前黑五及 .edu 限免均已結束）；目前於 grok.com/plans 選擇年付可享約 10 個月價格用 12 個月（Plus $80/年、Premium $300/年、Super $1,000/年、Ultra $2,000/年），舊版 SuperGrok 以帳號帳單頁為準。",
      en: "xAI / unified X plans do not issue public personal promo codes (prior Black Friday and .edu offers have ended). Annual billing on grok.com/plans prices 12 months at ~10 months (Plus $80/yr, Premium $300/yr, Super $1,000/yr, Ultra $2,000/yr); legacy standalone SuperGrok terms follow account billing.",
      ja: "xAI / 統合 X プランでは個人向け公開クーポンを提供していません（ブラックフライデー及び .edu 特典は終了済み）。grok.com/plans の年払い選択で約2ヶ月分相当の割引（Plus $80/年・Premium $300/年・Super $1,000/年・Ultra $2,000/年）が適用されます。",
      ko: "xAI / 통합 X 요금제는 개인 공용 할인 코드를 제공하지 않습니다(블랙프라이데이 및 .edu 프로모션 종료). grok.com/plans 연간 결제 선택 시 약 2개월분 할인이 적용되며(Plus $80/년·Premium $300/년·Super $1,000/년·Ultra $2,000/년) 기존 SuperGrok 계정은 결제 화면 정책을 따릅니다.",
    },
  },
});

export function getLocalizedPromoGuide(locale = "zh-CN", vendorId = "") {
  const loc = ["zh-CN", "zh-TW", "en", "ja", "ko"].includes(locale) ? locale : "zh-CN";
  const ids = vendorId && AI_QUOTA_PROMO_GUIDE[vendorId] ? [vendorId] : AI_QUOTA_VENDOR_ORDER;
  return ids.map((id) => {
    const raw = AI_QUOTA_PROMO_GUIDE[id];
    return {
      vendor: id,
      hasActivePromo: raw.hasActivePromo,
      url: raw.url,
      secondaryUrl: raw.secondaryUrl,
      badge: raw.badge[loc] || raw.badge["zh-CN"],
      title: raw.title[loc] || raw.title["zh-CN"],
      detail: raw.detail[loc] || raw.detail["zh-CN"],
    };
  });
}
