// 5-locale localization catalog for verified quota reset archive entries,
// scopes, outlook factors, and heatmap/calendar month formatting.

export const SUPPORTED_RADAR_LOCALES = Object.freeze(["zh-CN", "zh-TW", "en", "ja", "ko"]);

export const normalizeRadarLocale = (locale) =>
  SUPPORTED_RADAR_LOCALES.includes(locale) ? locale : "zh-CN";

const SCOPE_TRANSLATIONS = Object.freeze({
  "全部订阅": { "zh-TW": "全部訂閱", en: "All Subscribers", ja: "全契約プラン", ko: "전체 구독자" },
  "全部用户": { "zh-TW": "全部用戶", en: "All Users", ja: "全ユーザー", ko: "전체 사용자" },
  "全部套餐": { "zh-TW": "全部方案", en: "All Tiers", ja: "全プラン", ko: "전체 요금제" },
  "付费套餐": { "zh-TW": "付費方案", en: "Paid Tiers", ja: "有料プラン", ko: "유료 요금제" },
  "付费用户": { "zh-TW": "付費用戶", en: "Paid Users", ja: "有料ユーザー", ko: "유료 사용자" },
  "付费订阅": { "zh-TW": "付費訂閱", en: "Paid Subscriptions", ja: "有料サブスク", ko: "유료 구독" },
  "付费账户": { "zh-TW": "付費帳戶", en: "Paid Accounts", ja: "有料アカウント", ko: "유료 계정" },
  "受影响用户": { "zh-TW": "受影響用戶", en: "Affected Users", ja: "影響ユーザー", ko: "영향받은 사용자" },
  "订阅用户": { "zh-TW": "訂閱用戶", en: "Subscribers", ja: "契約ユーザー", ko: "구독 사용자" },
  "Codex 全员": { "zh-TW": "Codex 全員", en: "All Codex Users", ja: "Codex 全ユーザー", ko: "Codex 전체" },
  "Codex 用户": { "zh-TW": "Codex 用戶", en: "Codex Users", ja: "Codex ユーザー", ko: "Codex 사용자" },
  "Grok Bot 用户": { "zh-TW": "Grok Bot 用戶", en: "Grok Bot Users", ja: "Grok Bot ユーザー", ko: "Grok Bot 사용자" },
  "7M 活跃用户里程碑": { "zh-TW": "7M 活躍用戶里程碑", en: "7M Active Milestone", ja: "700万人達成記念", ko: "7M 활성 사용자 기념" },
  "20M 里程碑": { "zh-TW": "20M 里程碑", en: "20M Milestone", ja: "2000万人記念", ko: "20M 달성 기념" },
  "Astra / Sol 用户": { "zh-TW": "Astra / Sol 用戶", en: "Astra / Sol Users", ja: "Astra / Sol ユーザー", ko: "Astra / Sol 사용자" },
  "Pro 首批（Plus/Business 陆续推送）": {
    "zh-TW": "Pro 首批（Plus/Business 陸續推送）",
    en: "Pro first (Plus/Business next)",
    ja: "Pro 先行（Plus/Business 順次）",
    ko: "Pro 우선 (Plus/Business 순차)"
  },
  "linux.do 社区实测": { "zh-TW": "linux.do 社群實測", en: "linux.do Community", ja: "linux.do コミュニティ", ko: "linux.do 커뮤니티 실측" },
  "美国 Pro / Max / Ultra / Team": {
    "zh-TW": "美國 Pro / Max / Ultra / Team",
    en: "US Pro / Max / Ultra / Team",
    ja: "米国 Pro / Max / Ultra / Team",
    ko: "미국 Pro / Max / Ultra / Team",
  },
  "SuperGrok / Cursor Pro": {
    "zh-TW": "SuperGrok / Cursor Pro",
    en: "SuperGrok / Cursor Pro",
    ja: "SuperGrok / Cursor Pro",
    ko: "SuperGrok / Cursor Pro",
  },
  "非欧盟用户": {
    "zh-TW": "非歐盟用戶（首發）",
    en: "All Users (EU later)",
    ja: "全ユーザー（EU除く先行）",
    ko: "전체 사용자 (EU 순차)",
  },
});

export const ENTRY_I18N = Object.freeze({
  // Claude
  "2044868953206612154": {
    "zh-TW": "修復 Opus 4.7 長上下文限流誤算並重置 5h/週限額度",
    en: "Fixed Opus 4.7 long-context rate miscalculation & reset 5h/weekly quotas",
    ja: "Opus 4.7 長文脈のレート誤計算を修正し 5h/週上限をリセット",
    ko: "Opus 4.7 긴 컨텍스트 요율 오류 수정 및 5시간/주간 한도 초기화",
  },
  "2047371123185287223": {
    "zh-TW": "發布 Claude Code 品質回歸事後檢討並全員重置用量額度",
    en: "Published Claude Code quality postmortem with global usage reset",
    ja: "Claude Code 品質問題の事後報告を公開し全ユーザーの使用枠をリセット",
    ko: "Claude Code 품질 회고 공개 및 전체 사용자 할당량 초기화",
  },
  "2052064938840228237": {
    "zh-TW": "Claude Code 5小時額度翻倍並取消高峰時段限額折減",
    en: "Doubled Claude Code 5h limits and removed peak-hour throttling",
    ja: "Claude Code の 5時間枠を2倍化しピーク帯の制限緩和を撤廃",
    ko: "Claude Code 5시간 한도 2배 확대 및 피크 타임 감액 해제",
  },
  "2054639777685934564": {
    "zh-TW": "付費版 Claude Code 週限額臨時上調 50%",
    en: "Temporarily boosted paid Claude Code weekly limits by +50%",
    ja: "有料版 Claude Code の週次上限を一時的に +50% 引き上げ",
    ko: "유료 Claude Code 주간 한도 50% 임시 상향",
  },
  "2055347539923308703": {
    "zh-TW": "週五例行全員重置 5h 與週限額度",
    en: "Global Friday reset across 5h and weekly limits",
    ja: "金曜定期の全ユーザー 5h・週次制限リセット",
    ko: "금요일 정기 전체 사용자 5시간 및 주간 한도 초기화",
  },
  "2060043211129909732": {
    "zh-TW": "Opus 4.8 預設啟用 High Effort 並同步提高限額上限",
    en: "Enabled High Effort by default on Opus 4.8 and raised usage caps",
    ja: "Opus 4.8 で High Effort を標準有効化し制限上限を引き上げ",
    ko: "Opus 4.8 High Effort 기본 적용 및 한도 상향",
  },
  "2061501787769893055": {
    "zh-TW": "修復平行子智能體異常耗額問題並為受影響訂閱重置",
    en: "Fixed subagent over-counting bug and reset affected Pro/Max users",
    ja: "並列サブエージェントの過剰消費を修正し対象プランをリセット",
    ko: "서브에이전트 과다 소모 버그 수정 및 영향 구독 초기화",
  },
  "2064464557951852643": {
    "zh-TW": "全員重置 5 小時工作階段與每週額度上限",
    en: "Reset 5h session and weekly usage limits for all users",
    ja: "全ユーザーの 5時間セッションおよび週間上限をリセット",
    ko: "전체 사용자 5시간 세션 및 주간 사용량 한도 초기화",
  },
  "2065621176735646006": {
    "zh-TW": "全員重置 5 小時與每週額度上限",
    en: "Global reset of 5h session and weekly quotas",
    ja: "5時間および週間使用上限の全ユーザー一斉リセット",
    ko: "전체 사용자 5시간 및 주간 할당량 초기화",
  },
  "2067802163498352929": {
    "zh-TW": "修復約 3% Pro/Max 用戶週限誤顯示並定向重置",
    en: "Fixed weekly limit bug for ~3% Pro/Max users with targeted reset",
    ja: "約3%の Pro/Max ユーザーの週枠表示バグを修正し個別リセット",
    ko: "약 3% Pro/Max 사용자 주간 한도 표시 오류 수정 및 부분 초기화",
  },
  "2068122937308426676": {
    "zh-TW": "週限顯示異常後續兜底：擴大為全方案全員重置",
    en: "Expanded fix follow-up to a full quota reset across all plans",
    ja: "週間制限問題の続報対応として全プラン全ユーザーにリセット拡大",
    ko: "주간 한도 이상 후속 조치: 전체 요금제 전면 초기화 확대",
  },
  "2072429181565288665": {
    "zh-TW": "Fable 5 修復就緒並全員重置 5h 與週限額度",
    en: "Fable 5 hotfix deployed with global 5h & weekly limit reset",
    ja: "Fable 5 の修正完了に伴い全ユーザーの 5h・週間枠をリセット",
    ko: "Fable 5 수정 배포 및 전체 5시간·주간 한도 초기화",
  },
  "2075279141352706215": {
    "zh-TW": "全員重置 5 小時及每週額度",
    en: "Global reset for 5h and weekly limits",
    ja: "全ユーザーの 5時間・週間枠を一斉リセット",
    ko: "전체 사용자 5시간 및 주간 한도 초기화",
  },
  "2077603834453770467": {
    "zh-TW": "全員重置 5 小時及每週額度",
    en: "Global reset for 5h and weekly usage limits",
    ja: "全ユーザーの 5時間・週間使用制限をリセット",
    ko: "전체 사용자 5시간 및 주간 사용량 한도 초기화",
  },
  "2078511173759324328": {
    "zh-TW": "週限額外提升 50% 優惠延長至 8 月 19 日",
    en: "Extended +50% weekly quota boost through Aug 19",
    ja: "週間上限 +50% ブースト施策を 8月19日 まで延長",
    ko: "주간 한도 50% 추가 혜택 8월 19일까지 연장",
  },
  "2089798442306711646": {
    "zh-TW": "週限提升 50% 再度延長至 8 月 31 日",
    en: "Extended +50% weekly limit boost again through Aug 31",
    ja: "週間上限 +50% ブーストを 8月31日 まで再延長",
    ko: "주간 한도 50% 상향 8월 31일까지 재연장",
  },
  "2093742321473065266": {
    "zh-TW": "9 月 14 日起標準週限額永久提高 25%",
    en: "Permanent +25% weekly usage limit increase effective Sep 14",
    ja: "9月14日より標準週間上限を恒久的に +25% 引き上げ",
    ko: "9월 14일부터 기본 주간 한도 25% 영구 상향",
  },
  "2094856679250919746": {
    "zh-TW": "Fable 5.1 發布：同步全員重置 5h 與週限額度",
    en: "Fable 5.1 launch: global 5h & weekly limit reset",
    ja: "Fable 5.1 リリースに伴い全ユーザーの 5h・週間枠をリセット",
    ko: "Fable 5.1 출시 기념 전체 5시간·주간 한도 초기화",
  },
  "2095967323412930677": {
    "zh-TW": "為 Claude Max 訂閱者發放長週末週限重置",
    en: "Long-weekend weekly limit reset for Claude Max subscribers",
    ja: "Claude Max 契約者向けの連休週間上限リセットを実施",
    ko: "Claude Max 구독자 대상 연휴 주간 한도 초기화",
  },
  "2102438800836489554": {
    "zh-TW": "Opus 5.5 發布：5h 限額 +20% 並贈送 1 張重置卡",
    en: "Opus 5.5 launch: +20% 5h limits & 1 reset card",
    ja: "Opus 5.5 公開：5h 枠 +20% およびリセットカード 1枚付与",
    ko: "Opus 5.5 출시: 5시간 한도 +20% 및 초기화 카드 1장 지급",
  },
  "2119873095129550880": {
    "zh-TW": "Fable 5.2 上線：依付費時長發放 1–3 張 Fable 專屬重置卡",
    en: "Fable 5.2 launch: granted 1–3 Fable reset cards by tenure",
    ja: "Fable 5.2 公開：契約期間に応じ 1–3枚の Fable リセットカードを付与",
    ko: "Fable 5.2 출시: 구독 기간별 Fable 전용 초기화 카드 1~3장 지급",
  },
  "2120275296637321476": {
    "zh-TW": "全模型全額度免費重置卡 1 張（12月10日 14:00 PT 前有效）",
    en: "Free full-model reset card (redeem before Dec 10, 2:00 PM PT)",
    ja: "全モデル対象の無料リセットカード 1枚付与（12月10日 14:00 PT まで有効）",
    ko: "전 모델 무료 초기화 카드 1장 지급 (12월 10일 14:00 PT 전 사용)",
  },
  "claude-duet-promo-2026": {
    "zh-TW": "Claude Duet 限時補貼：美區 Pro/Max/Ultra/Team 每週 $500（最高 $3,000 至 12/31）",
    en: "Claude Duet Promo Credits: $500/wk up to $3,000 through Dec 31 (eligible US plans)",
    ja: "Claude Duet プロモクレジット：米国対象プランへ週 $500（最大 $3,000・12/31まで）",
    ko: "Claude Duet 프로모션 크레딧: 미국 대상 플랜 주 $500 (최대 $3,000, 12/31까지)",
  },

  // OpenAI / ChatGPT
  "2070653282440405046": {
    "zh-TW": "Tibo：面向全體 Codex 用戶發放免費額度重置",
    en: "Tibo: free quota reset rolled out for all Codex users",
    ja: "Tibo：全 Codex ユーザー向けに無料枠リセットを実施",
    ko: "Tibo: 전체 Codex 사용자 대상 무료 할당량 초기화 진행",
  },
  "2071740419030053227": {
    "zh-TW": "故障排查後再次全員清零 Codex 用量限制",
    en: "Post-incident global Codex usage limit reset",
    ja: "障害調査後に再度 Codex 使用制限を全ユーザー一斉リセット",
    ko: "장애 점검 후 전체 Codex 사용량 한도 재초기화",
  },
  "2075330198887940337": {
    "zh-TW": "ChatGPT Work 與 Codex 全量額度重置",
    en: "Full usage reset across ChatGPT Work and Codex",
    ja: "ChatGPT Work および Codex の全体使用枠をリセット",
    ko: "ChatGPT Work 및 Codex 전체 할당량 초기화",
  },
  "2076735790567338203": {
    "zh-TW": "700 萬活躍用戶里程碑：新增 1 張重置卡",
    en: "7M active user milestone: 1 reset card granted",
    ja: "アクティブ 700万人達成記念：リセットカード 1枚付与",
    ko: "활성 사용자 700만 달성 기념: 초기화 카드 1장 지급",
  },
  "2079609157934886975": {
    "zh-TW": "突破 1000 萬活躍用戶：為付費用戶清零 Codex 與 Work 用量",
    en: "10M active user milestone reset for paid Codex & Work tiers",
    ja: "1000万人突破記念：有料ユーザー向けに Codex と Work の使用量をリセット",
    ko: "1,000만 달성 기념: 유료 사용자 Codex·Work 사용량 초기화",
  },
  "2083395449814229287": {
    "zh-TW": "效率週紀念：全量重置用量以暢跑 Luna 執行緒",
    en: "Efficiency Week global reset for Luna threads",
    ja: "Efficiency Week 記念：Luna スレッド向けに全体使用枠をリセット",
    ko: "효율성 주간 기념: Luna 스레드용 전체 사용량 초기화",
  },
  "2087706104814023111": {
    "zh-TW": "1500 萬活躍用戶慶祝重置",
    en: "15M active users celebratory global quota reset",
    ja: "アクティブ 1500万人突破記念の全ユーザーリセット",
    ko: "활성 사용자 1,500만 돌파 기념 전체 초기화",
  },
  "2090766694897619318": {
    "zh-TW": "2000 萬活躍用戶：發放可留存使用的重置卡",
    en: "20M milestone: reset card issued for later redemption",
    ja: "2000万人記念：任意タイミングで使えるリセットカードを配布",
    ko: "2,000만 돌파 기념: 보관 후 사용 가능한 초기화 카드 지급",
  },
  "2094251180121854309": {
    "zh-TW": "2500 萬活躍用戶達成，所有付費訂閱清零重算",
    en: "25M active user reset across all paid subscriptions",
    ja: "2500万人達成に伴い全有料プランの枠をリセット",
    ko: "2,500만 달성 기념 전체 유료 구독 사용량 초기화",
  },
  "2096035437299237298": {
    "zh-TW": "Astra 提前上線：Plus / Pro / Business 發放重置卡",
    en: "Early Astra rollout: reset card issued to Plus / Pro / Business",
    ja: "Astra 先行提供に伴い Plus / Pro / Business へリセットカードを付与",
    ko: "Astra 조기 출시 기념: Plus / Pro / Business 초기화 카드 지급",
  },
  "2098685367058612394": {
    "zh-TW": "週六全員用量清零廣播完成",
    en: "Saturday global quota reset broadcast complete",
    ja: "土曜日の全ユーザー使用量リセット配信が完了",
    ko: "토요일 전체 사용자 사용량 초기화 배포 완료",
  },
  "2102463847714247142": {
    "zh-TW": "GPT-6 Sol / Luna 發布：附贈重置卡並永久下調 API 價格 50%",
    en: "GPT-6 Sol/Luna release: reset card + permanent 50% API cut",
    ja: "GPT-6 Sol/Luna 公開：リセットカード付与＆API 価格 50% 恒久値下げ",
    ko: "GPT-6 Sol/Luna 출시: 초기화 카드 + API 가격 50% 영구 인하",
  },
  "openai-devday-20260929": {
    "zh-TW": "OpenAI DevDay 2026 特別發放 Codex 重置卡",
    en: "OpenAI DevDay 2026 special Codex reset card",
    ja: "OpenAI DevDay 2026 記念 Codex リセットカード配布",
    ko: "OpenAI DevDay 2026 기념 Codex 초기화 카드 지급",
  },
  "2106131810921136451": {
    "zh-TW": "Codex 全員用量限制重置已推送生效",
    en: "Global Codex usage limits reset live across users",
    ja: "全ユーザー向け Codex 使用制限リセットが反映完了",
    ko: "Codex 전체 사용량 한도 초기화 적용 완료",
  },
  "2107676072871600470": {
    "zh-TW": "Codex Day 2：上線四項優化並回應社群投票實施重置",
    en: "Codex Day 2: four improvements + poll-triggered global reset",
    ja: "Codex Day 2：4つの改善リリース＆コミュニティ投票による全体リセット",
    ko: "Codex Day 2: 4가지 개선 배포 및 커뮤니티 투표 기반 전체 초기화",
  },
  "2108040921044639779": {
    "zh-TW": "Codex Day 3：付費帳戶發放重置卡並確認全量到帳",
    en: "Codex Day 3: reset card granted and confirmed for paid accounts",
    ja: "Codex Day 3：有料アカウント向けにリセットカード付与＆配布完了",
    ko: "Codex Day 3: 유료 계정 초기화 카드 지급 및 적용 확인",
  },
  "2113162277688070445": {
    "zh-TW": "Codex Day 17：Tibo 宣布例行重置並收到多方用戶到帳確認",
    en: "Codex Day 17: announced reset corroborated by multi-user arrivals",
    ja: "Codex Day 17：Tibo によるリセット発表と複数ユーザー着弾報告",
    ko: "Codex Day 17: Tibo 초기화 공지 및 다수 사용자 반영 확인",
  },
  "2120999993079451919": {
    "zh-TW": "Tibo 公布新一輪重置卡發放，提醒在 Usage 頁面核對到帳",
    en: "New reset card drop announced — check desktop/CLI Usage page",
    ja: "新たなリセットカード付与を発表（Usage 画面で確認可能）",
    ko: "신규 초기화 카드 지급 공지 (Usage 페이지 확인 안내)",
  },
  "2124922313019953319": {
    "zh-TW": "Codex / ChatGPT 用量配額加速提升",
    en: "Codex / ChatGPT accelerated usage quota capacity upgrade",
    ja: "Codex / ChatGPT の利用枠拡張・高速化アップデート",
    ko: "Codex / ChatGPT 사용량 할당량 가속 상향",
  },
  "2125299248782778588": {
    "zh-TW": "ChatGPT Business 團隊版獲贈 1 張重置卡及 Fast Mode 免費權益",
    en: "ChatGPT Business gifted 1 reset card + complimentary Fast Mode",
    ja: "ChatGPT Business へリセットカード 1枚＋Fast Mode 無料特典を付与",
    ko: "ChatGPT Business 팀 플랜 초기화 카드 1장 + Fast Mode 무료 지원",
  },
  "2125784147889393806": {
    "zh-TW": "Tibo：GPT-6.2 Astra/Sol 計費修復並向受影響用戶補償重置卡",
    en: "Tibo: GPT-6.2 Astra/Sol billing bug fixed + reset card issued",
    ja: "Tibo：GPT-6.2 Astra/Sol の計測不具合修正と補償リセットカード付与",
    ko: "Tibo: GPT-6.2 Astra/Sol 과금 오류 수정 및 보상 초기화 카드 지급",
  },
  "2127987172976529572": {
    "zh-TW": "Tibo 確認 Codex 全域重置已推送完成，並預告明日再次重置",
    en: "Tibo confirms Codex global reset done and previews another reset tomorrow",
    ja: "Tibo、Codex 全体リセット完了を確認し明日の再リセットも予告",
    ko: "Tibo, Codex 전체 초기화 완료 확인 및 내일 재초기화 예고",
  },
  "2128395632465576043": {
    "zh-TW": "Tibo 確認 Dot 已回傳本輪 Codex 全域重置完成",
    en: "Tibo confirms Dot signaled the latest Codex global reset is done",
    ja: "Tibo、Dot による今期 Codex 全体リセット完了シグナルを確認",
    ko: "Tibo, Dot 신호로 이번 Codex 전체 초기화 완료 확인",
  },
  "2131494304573215049": {
    "zh-TW": "OpenAI 11 週年 Codex 全域重置落地（社群與訂閱探針核驗）",
    en: "OpenAI 11th birthday global Codex reset landed (community & probe verified)",
    ja: "OpenAI 11周年記念 Codex 全体リセット完了（コミュニティ＆プローブ検証済み）",
    ko: "OpenAI 11주년 Codex 전체 초기화 완료 (커뮤니티·프로브 검증)",
  },
  "2132537083780825269": {
    "zh-TW": "Chat 與 Work 合併上線：GPT-6.3 Astra 進入 Chat，Pro 首批推送並陸續覆蓋 Plus / Business",
    en: "Chat & Work merge live: GPT-6.3 Astra comes to Chat, rolling out to Pro first then Plus & Business",
    ja: "Chat と Work 統合開始：GPT-6.3 Astra が Chat に対応、Pro から Plus / Business へ順次展開",
    ko: "Chat·Work 통합 출시: GPT-6.3 Astra Chat 지원, Pro 우선 배포 후 Plus / Business 순차 확대",
  },
  "openai-2026-12-18-chat-work-plus-merge": {
    "zh-TW": "Chat 與 Work 合併及統一共享額度池擴展至 Plus / Business，遷移帳戶觸發額度重置（已核驗）",
    en: "Chat & Work unified shared quota pool rolled out to Plus / Business, triggering migration quota resets",
    ja: "Chat と Work の統合共有クォータが Plus / Business へ拡大、移行アカウントでリセット発生（検証済み）",
    ko: "Chat·Work 통합 공유 할당량이 Plus / Business까지 확대되며 마이그레이션 계정 초기화 적용(검증 완료)",
  },

  // Antigravity
  "2057331857755422922": {
    "zh-TW": "Mohan：為 Antigravity 付費用戶重置 Gemini 額度",
    en: "Mohan: reset Gemini quota for paid Antigravity subscribers",
    ja: "Mohan：有料 Antigravity 契約者の Gemini 枠をリセット",
    ko: "Mohan: Antigravity 유료 구독자 Gemini 할당량 초기화",
  },
  "2057656550286885284": {
    "zh-TW": "Mohan：次日追加一輪付費訂閱 Gemini 額度重置",
    en: "Mohan: follow-up Gemini quota reset for paid subscribers",
    ja: "Mohan：翌日も有料プラン向けに Gemini 枠を追加リセット",
    ko: "Mohan: 익일 유료 구독자 대상 Gemini 할당량 추가 초기화",
  },
  "2057910616153882949": {
    "zh-TW": "Mohan：擴大至全方案重置 Gemini 配額",
    en: "Mohan: expanded Gemini quota reset across all Antigravity plans",
    ja: "Mohan：Antigravity 全プランへ Gemini 枠リセットを拡大",
    ko: "Mohan: 전체 Antigravity 요금제로 Gemini 할당량 초기화 확대",
  },
  "2058740603563966758": {
    "zh-TW": "Mohan：全方案 Gemini 用量額度清零重置",
    en: "Mohan: all-plan Gemini usage quota reset",
    ja: "Mohan：全プラン対象 Gemini 使用量リセット実施",
    ko: "Mohan: 전체 요금제 Gemini 사용량 할당량 초기화",
  },
  "2061960989143441735": {
    "zh-TW": "Mohan：Antigravity 全用戶 Gemini 額度重置",
    en: "Mohan: Gemini quota reset for all Antigravity users",
    ja: "Mohan：全 Antigravity ユーザーの Gemini 枠をリセット",
    ko: "Mohan: 전체 Antigravity 사용자 Gemini 할당량 초기화",
  },
  "2065159034869830019": {
    "zh-TW": "Anshul：宣布為全部 Antigravity 用戶重置額度",
    en: "Anshul: quota reset announced for all Antigravity users",
    ja: "Anshul：全 Antigravity ユーザー向けの枠リセットを発表",
    ko: "Anshul: 전체 Antigravity 사용자 할당량 초기화 발표",
  },
  "2068054113104069058": {
    "zh-TW": "Mohan：全方案 Gemini 配額再次全員重置",
    en: "Mohan: another global Gemini quota reset across all tiers",
    ja: "Mohan：全プラン対象 Gemini クォータの一斉再リセット",
    ko: "Mohan: 전체 요금제 Gemini 할당량 일괄 재초기화",
  },
  "2079636156589994347": {
    "zh-TW": "Mohan：全方案 Antigravity Gemini 額度重置",
    en: "Mohan: global Antigravity Gemini quota reset across plans",
    ja: "Mohan：Antigravity 全プランの Gemini クォータをリセット",
    ko: "Mohan: Antigravity 전체 요금제 Gemini 할당량 초기화",
  },
  "2095568203799806235": {
    "zh-TW": "Mohan：9 月初全方案額度恢復重置",
    en: "Mohan: early-September global quota refresh",
    ja: "Mohan：9月初旬の全プラン向けクォータ刷新",
    ko: "Mohan: 9월 초 전체 요금제 할당량 초기화",
  },
  "2100088051934601229": {
    "zh-TW": "Mohan：9 月中旬全員配額清零重置",
    en: "Mohan: mid-September full quota reset for all users",
    ja: "Mohan：9月中旬の全ユーザー向けクォータ一斉リセット",
    ko: "Mohan: 9월 중순 전체 사용자 할당량 전면 초기화",
  },
  "2111220356178751860": {
    "zh-TW": "Mohan：10 月全方案 Gemini 配額清零",
    en: "Mohan: October full-tier Gemini quota reset",
    ja: "Mohan：10月の全プラン対象 Gemini クォータリセット",
    ko: "Mohan: 10월 전체 요금제 Gemini 할당량 초기화",
  },
  "2118855362518675720": {
    "zh-TW": "Mohan：11 月首輪 Antigravity 全員額度重置",
    en: "Mohan: first November global Antigravity quota reset",
    ja: "Mohan：11月第1弾 Antigravity 全員クォータリセット",
    ko: "Mohan: 11월 첫 번째 Antigravity 전체 할당량 초기화",
  },
  "2121380918355234957": {
    "zh-TW": "Mohan：相隔 7 天再度面向全方案重置 Gemini 額度",
    en: "Mohan: Gemini quota reset again after 7-day cadence",
    ja: "Mohan：7日ぶりに全プランの Gemini クォータを再リセット",
    ko: "Mohan: 7일 만에 전 요금제 Gemini 할당량 재초기화",
  },
  "2122836883877347836": {
    "zh-TW": "Mohan：11 月第 3 輪全員 Gemini 配額清零",
    en: "Mohan: 3rd November global Gemini quota reset",
    ja: "Mohan：11月第3回 全員対象 Gemini クォータリセット",
    ko: "Mohan: 11월 3차 전체 사용자 Gemini 할당량 초기화",
  },
  "2123848516581892181": {
    "zh-TW": "Mohan：付費方案配額與路由最佳化升級",
    en: "Mohan: paid-tier quota & routing efficiency upgrades",
    ja: "Mohan：有料プランの枠配分とルーティング最適化",
    ko: "Mohan: 유료 요금제 할당량 및 라우팅 효율 개선",
  },
  "2124070033534161407": {
    "zh-TW": "Mohan：全方案 Gemini 額度週末清零重置",
    en: "Mohan: weekend global Gemini quota reset across all plans",
    ja: "Mohan：週末の全プラン対象 Gemini 枠一斉リセット",
    ko: "Mohan: 주말 전체 요금제 Gemini 할당량 일괄 초기화",
  },
  "2124960419429458207": {
    "zh-TW": "Mohan：11 月第 5 輪全用戶 Gemini 配額重置",
    en: "Mohan: 5th November full-tier Gemini quota reset",
    ja: "Mohan：11月第5回 全ユーザー Gemini クォータリセット",
    ko: "Mohan: 11월 5차 전체 사용자 Gemini 할당량 초기화",
  },
  "2125337132021780867": {
    "zh-TW": "AGY 調度棧升級：Neon 單任務配額消耗降低 12%、速度快 17%",
    en: "AGY stack update: Neon uses 12% less quota & runs 17% faster",
    ja: "AGY 基盤更新：Neon の消費枠 12% 削減・速度 17% 向上",
    ko: "AGY 스택 업그레이드: Neon 할당량 소모 12% 감소·속도 17% 향상",
  },
  "2125641696377712968": {
    "zh-TW": "Neon 快取命中率再升 4.5%（5天內同配額可完成任務量提升近 75%）",
    en: "Neon cache hit rate +4.5% (~75% more tasks per quota in 5 days)",
    ja: "Neon キャッシュヒット率さらに +4.5%（同枠処理量が 5日で約75%増）",
    ko: "Neon 캐시 적중률 4.5% 추가 상승 (동일 할당량 처리량 약 75% 증가)",
  },
  "2125851902009311306": {
    "zh-TW": "Mohan：感恩節向所有 Antigravity 用戶全員重置 Gemini 額度",
    en: "Mohan: Thanksgiving global Gemini quota reset for all Antigravity users",
    ja: "Mohan：感謝祭に合わせ全 Antigravity ユーザーの Gemini 枠をリセット",
    ko: "Mohan: 추수감사절 기념 전체 Antigravity 사용자 Gemini 할당량 초기화",
  },
  "antigravity-2026-12-01": {
    "zh-TW": "Mohan：下線 Gemini 3.8 Flash / Argon 並全員重置 Antigravity Gemini 額度",
    en: "Mohan: retiring Gemini 3.8 Flash & Argon with a global Antigravity Gemini quota reset",
    ja: "Mohan：Gemini 3.8 Flash / Argon 提供終了に伴い全 Antigravity ユーザーの Gemini 枠をリセット",
    ko: "Mohan: Gemini 3.8 Flash·Argon 종료 및 전체 Antigravity 사용자 Gemini 할당량 초기화",
  },
  "2129336314948681895": {
    "zh-TW": "Mohan：Antigravity 週活突破 500 萬，面向全體用戶重置 Gemini 額度",
    en: "Mohan: Antigravity hits 5M weekly active users — global Gemini quota reset for everyone",
    ja: "Mohan：Antigravity 週間アクティブ 500 万人突破、全ユーザーの Gemini クォータをリセット",
    ko: "Mohan: Antigravity 주간 활성 500만 돌파 기념 전체 사용자 Gemini 할당량 초기화",
  },
  "google-one-student-bf-2026": {
    "zh-TW": "Google One 學生福利：美區高校免費領 1 年 AI Pro（其他支援地區領 AI Plus，12/31 截止；黑五 5 折已於 11/26 結束）",
    en: "Google One Student Offer: Free 1-Yr AI Pro (US) / AI Plus (140+ countries, ends Dec 31; Black Friday 50% off ended Nov 26)",
    ja: "Google One 学生特典：米国で AI Pro 1年無料（他地域 AI Plus・12/31迄；ブラックフライデー50%割引は11/26終了）",
    ko: "Google One 학생 혜택: 미국 AI Pro 1년 무료(글로벌 AI Plus, 12/31 마감; 블랙프라이데이 50% 할인은 11/26 종료)",
  },

  // xAI Grok
  "2074915726155211036": {
    "zh-TW": "SpaceXSI：Grok 4.5 發布，清零 Console、Grok Build 與 Cursor 全限制",
    en: "SpaceXSI: Grok 4.5 launch — reset all limits across console, Grok Build & Cursor",
    ja: "SpaceXSI：Grok 4.5 公開に伴い全制限をリセット（Console / Grok Build / Cursor）",
    ko: "SpaceXSI: Grok 4.5 출시 기념 Console·Grok Build·Cursor 전체 한도 초기화",
  },
  "2077494535387828644": {
    "zh-TW": "SpaceXSI & Grok：Grok Build 開源並面向全體用戶重置用量額度",
    en: "SpaceXSI & Grok: Open-sourced Grok Build and reset usage limits for all users",
    ja: "SpaceXSI & Grok：Grok Build オープンソース化に伴い全ユーザーの利用枠をリセット",
    ko: "SpaceXSI & Grok: Grok Build 오픈소스 공개 및 전체 사용자 한도 초기화",
  },
  "2087959772909949375": {
    "zh-TW": "Grok 4.6 發布重置：發放 Settings 桌面/行動端可手動兌換的 Reset Token",
    en: "Grok 4.6 launch: granted reset token in desktop/mobile Settings > Usage",
    ja: "Grok 4.6 公開：デスクトップ／モバイル設定画面で使える Reset Token を配布",
    ko: "Grok 4.6 출시: 데스크톱/모바일 설정에서 사용하는 Reset Token 지급",
  },
  "2092664183334846840": {
    "zh-TW": "Grok Bot 向 SuperGrok 與 Cursor Pro 開放並同步重置每週用量",
    en: "Grok Bot opened to SuperGrok & Cursor Pro + weekly usage limits reset",
    ja: "Grok Bot を SuperGrok・Cursor Pro に開放し週間制限をリセット",
    ko: "Grok Bot을 SuperGrok·Cursor Pro에 개방하고 주간 한도 초기화",
  },
  "2094813795742847123": {
    "zh-TW": "Elon Musk：為全部 @grok 與 @bot 用戶再送一次免費 Token 用量重置",
    en: "Elon Musk: another free token usage reset for all @grok & @bot users",
    ja: "Elon Musk：@grok・@bot 全ユーザーへ無料トークンリセットを再実施",
    ko: "Elon Musk: 모든 @grok 및 @bot 사용자에게 무료 토큰 사용량 초기화 추가 제공",
  },
  "2096303514230423629": {
    "zh-TW": "Grok Bot 全體用戶用量限制重置（Elon 同步確認）",
    en: "Usage limits reset for all Grok Bot users (confirmed by @elonmusk)",
    ja: "全 Grok Bot ユーザーの使用上限をリセット（@elonmusk も確認）",
    ko: "전체 Grok Bot 사용자 사용량 한도 초기화 (@elonmusk 확인)",
  },
  "2106083136002310193": {
    "zh-TW": "Grok Bot 面向全體用戶重置使用額度",
    en: "Usage limits reset for all Grok Bot users",
    ja: "全 Grok Bot ユーザーの使用制限をリセット",
    ko: "전체 Grok Bot 사용자 사용량 한도 초기화",
  },
  "2119871982946971659": {
    "zh-TW": "Grok Bot 為全體用戶重置每週用量上限",
    en: "Weekly usage limits reset for all Grok Bot users",
    ja: "全 Grok Bot ユーザーの週間使用上限をリセット",
    ko: "전체 Grok Bot 사용자 주간 한도 초기화",
  },
});

export function localizeScope(rawScope, locale = "zh-CN") {
  const loc = normalizeRadarLocale(locale);
  const s = String(rawScope || "").trim();
  if (!s || loc === "zh-CN") return s;
  return SCOPE_TRANSLATIONS[s]?.[loc] || s;
}

export function localizeEntryTitle(id, rawTitle, locale = "zh-CN") {
  const loc = normalizeRadarLocale(locale);
  const title = String(rawTitle || "").trim();
  if (!title || loc === "zh-CN") return title;
  return ENTRY_I18N[String(id || "")]?.[loc] || title;
}

export function formatUtcMonthShort(utcMonth, locale = "zh-CN") {
  const loc = normalizeRadarLocale(locale);
  const m = Math.max(1, Math.min(12, Number(utcMonth) || 1));
  if (loc === "en") {
    return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1];
  }
  if (loc === "ko") return `${m}월`;
  return `${m}月`;
}
