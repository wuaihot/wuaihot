import { normalizeLocale } from "@/utils/locale";

export const AGGREGATED_TOPICS = {
  "finance-pulse": {
    id: "finance-pulse",
    path: "/topic/finance-pulse",
    routeNames: ["finance-pulse-topic", "finance-pulse-topic-locale"],
    clusterKey: "finance",
    category: "finance",
    labels: {
      "zh-CN": "财经快讯聚合",
      en: "Markets & Finance Pulse",
      "zh-TW": "財經快訊聚合",
      ja: "金融・市場パルス",
      ko: "금융·시장 펄스",
    },
    meta: {
      "zh-CN": {
        title: "全球财经快讯与市场聚合榜",
        description: "实时聚合财联社、金十、华尔街见闻、全球股指、Polymarket 与美联储/SEC 等 15 个核心财经信源，一站追踪 7×24 市场异动与宏观政策。",
        feedTitle: "全网财经实时聚合流",
        empty: "当前筛选条件下暂无财经快讯",
      },
      en: {
        title: "Global Markets & Finance Pulse",
        description: "Live cross-source board aggregating 24/7 financial wires, global indices, Polymarket, and Federal Reserve / ECB / SEC regulatory feeds.",
        feedTitle: "Live Finance Stream",
        empty: "No finance updates match the current filters",
      },
      "zh-TW": {
        title: "全球財經快訊與市場聚合榜",
        description: "即時聚合財聯社、金十、華爾街見聞、全球股指、Polymarket 與聯準會/SEC 等 15 個核心財經信源，一站追蹤 7×24 市場異動與宏觀政策。",
        feedTitle: "全網財經即時聚合流",
        empty: "目前篩選條件下暫無財經快訊",
      },
      ja: {
        title: "世界金融・市場リアルタイム統合ボード",
        description: "24時間金融速報、世界株価指数、Polymarket、FRB・ECB・SECなどの主要ソースを横断集約。",
        feedTitle: "金融リアルタイムストリーム",
        empty: "該当する金融ニュースはありません",
      },
      ko: {
        title: "글로벌 금융·시장 실시간 통합 보드",
        description: "24시간 금융 속보, 글로벌 주가지수, Polymarket 및 연준·ECB·SEC 등 핵심 금융 소스를 실시간 통합 추적합니다.",
        feedTitle: "금융 실시간 스트림",
        empty: "조건에 맞는 금융 소식이 없습니다",
      },
    },
    lanes: [
      {
        key: "wire",
        labels: { "zh-CN": "7×24 实时电报", en: "24/7 Financial Wire", "zh-TW": "7×24 即時電報", ja: "24時間速報", ko: "24시간 속보" },
        subtitles: { "zh-CN": "财联社 · 金十 · 华尔街见闻 · 东方财富", en: "CLS · Jin10 · WallstreetCN · Eastmoney", "zh-TW": "財聯社 · 金十 · 華爾街見聞 · 東方財富", ja: "CLS · Jin10 · WallstreetCN", ko: "CLS · Jin10 · WallstreetCN" },
        sources: ["cls", "jin10", "wallstreetcn", "eastmoney-flash", "sina-finance-flash", "yicai-flash"],
      },
      {
        key: "markets",
        labels: { "zh-CN": "股指与预测市场", en: "Indices & Prediction Markets", "zh-TW": "股指與預測市場", ja: "株価指数・予測市場", ko: "주가지수·예측시장" },
        subtitles: { "zh-CN": "全球股指 · Polymarket · 雪球 · MarketWatch", en: "Global Indices · Polymarket · Xueqiu · MarketWatch", "zh-TW": "全球股指 · Polymarket · 雪球 · MarketWatch", ja: "世界指数 · Polymarket · MarketWatch", ko: "글로벌 지수 · Polymarket · MarketWatch" },
        sources: ["global-indexes", "polymarket", "xueqiu", "marketwatch", "gelonghui"],
      },
      {
        key: "macro",
        labels: { "zh-CN": "央行与监管动态", en: "Central Banks & Regulators", "zh-TW": "央行與監管動態", ja: "中央銀行・規制", ko: "중앙은행·규제" },
        subtitles: { "zh-CN": "美联储 · 欧洲央行 · SEC · 金融时报", en: "Fed · ECB · SEC · Financial Times", "zh-TW": "聯準會 · 歐洲央行 · SEC · 金融時報", ja: "FRB · ECB · SEC · FT", ko: "연준 · ECB · SEC · FT" },
        sources: ["federal-reserve", "ecb-news", "sec-news", "ft-world"],
      },
    ],
  },
  "dev-radar": {
    id: "dev-radar",
    path: "/topic/dev-radar",
    routeNames: ["dev-radar-topic", "dev-radar-topic-locale"],
    clusterKey: "tech",
    category: "tech",
    labels: {
      "zh-CN": "开源与开发者雷达",
      en: "Developer & OSS Radar",
      "zh-TW": "開源與開發者雷達",
      ja: "開発者・OSSレーダー",
      ko: "개발자·OSS 레이더",
    },
    meta: {
      "zh-CN": {
        title: "开发者与开源趋势聚合榜",
        description: "实时聚合 GitHub 趋势、Hacker News、Product Hunt、V2EX、掘金、Lobsters、Qiita/Zenn 等 15 个开发者高频信源，快速捕捉开源爆款与工程讨论。",
        feedTitle: "全网开发者实时热议",
        empty: "当前筛选条件下暂无开发者动态",
      },
      en: {
        title: "Developer & Open-Source Radar",
        description: "Cross-platform engineering board combining GitHub Trending, Hacker News, Product Hunt, Lobsters, DEV Community, V2EX, Qiita, Zenn, and official dev blogs.",
        feedTitle: "Live Engineering Stream",
        empty: "No developer items match the current filters",
      },
      "zh-TW": {
        title: "開發者與開源趨勢聚合榜",
        description: "即時聚合 GitHub 趨勢、Hacker News、Product Hunt、V2EX、掘金、Lobsters、Qiita/Zenn 等 15 個開發者高頻信源，快速捕捉開源爆款與工程討論。",
        feedTitle: "全網開發者即時熱議",
        empty: "目前篩選條件下暫無開發者動態",
      },
      ja: {
        title: "開発者・オープンソーストレンド統合ボード",
        description: "GitHub Trending、Hacker News、Product Hunt、Qiita、Zenn、Lobstersなど15の開発者向けソースを横断集約。",
        feedTitle: "開発者リアルタイムストリーム",
        empty: "該当する開発者トピックはありません",
      },
      ko: {
        title: "개발자·오픈소스 트렌드 통합 보드",
        description: "GitHub Trending, Hacker News, Product Hunt, GeekNews, Lobsters 등 15개 개발자 핵심 소스를 한곳에 모았습니다.",
        feedTitle: "개발자 실시간 스트림",
        empty: "조건에 맞는 개발자 소식이 없습니다",
      },
    },
    lanes: [
      {
        key: "oss",
        labels: { "zh-CN": "开源趋势与新品", en: "Open Source & Launches", "zh-TW": "開源趨勢與新品", ja: "OSS・新製品", ko: "오픈소스·신제품" },
        subtitles: { "zh-CN": "GitHub 趋势 · HelloGitHub · Product Hunt", en: "GitHub Trending · HelloGitHub · Product Hunt", "zh-TW": "GitHub 趨勢 · HelloGitHub · Product Hunt", ja: "GitHub · HelloGitHub · Product Hunt", ko: "GitHub · HelloGitHub · Product Hunt" },
        sources: ["github", "hellogithub", "producthunt", "github-blog"],
      },
      {
        key: "community",
        labels: { "zh-CN": "极客社区热议", en: "Engineering Communities", "zh-TW": "極客社群熱議", ja: "エンジニアコミュニティ", ko: "개발자 커뮤니티" },
        subtitles: { "zh-CN": "Hacker News · V2EX · 掘金 · Lobsters · LinuxDo", en: "Hacker News · V2EX · Juejin · Lobsters · DEV", "zh-TW": "Hacker News · V2EX · 掘金 · Lobsters · LinuxDo", ja: "HN · Lobsters · DEV · V2EX", ko: "HN · Lobsters · DEV · V2EX" },
        sources: ["hackernews", "v2ex", "juejin", "lobsters", "devto", "linuxdo"],
      },
      {
        key: "blogs",
        labels: { "zh-CN": "亚洲技术与官方博客", en: "Asia Dev & Official Blogs", "zh-TW": "亞洲技術與官方部落格", ja: "アジア技術・公式ブログ", ko: "아시아 기술·공식 블로그" },
        subtitles: { "zh-CN": "Qiita · Zenn · GeekNews · InfoQ · Stack Overflow", en: "Qiita · Zenn · GeekNews · InfoQ · Docker", "zh-TW": "Qiita · Zenn · GeekNews · InfoQ · Docker", ja: "Qiita · Zenn · GeekNews · InfoQ", ko: "GeekNews · Qiita · Zenn · InfoQ" },
        sources: ["qiita-trend", "zenn-trend", "geeknews-kr", "infoq", "stackoverflow-blog", "docker-blog"],
      },
    ],
  },
  "security-radar": {
    id: "security-radar",
    path: "/topic/security-radar",
    routeNames: ["security-radar-topic", "security-radar-topic-locale"],
    clusterKey: "tech",
    category: "tech",
    labels: {
      "zh-CN": "安全与漏洞情报",
      en: "Security & CVE Radar",
      "zh-TW": "安全與漏洞情報",
      ja: "セキュリティ・脆弱性",
      ko: "보안·취약점 레이더",
    },
    meta: {
      "zh-CN": {
        title: "网络安全与漏洞情报聚合榜",
        description: "聚合 The Hacker News、Krebs on Security、Google/Microsoft 安全博客、Cisco Talos、SANS ISC 与硬核科技媒体，一站掌握全球安全预警与攻防动态。",
        feedTitle: "全球安全与科技情报流",
        empty: "当前筛选条件下暂无安全情报",
      },
      en: {
        title: "Cybersecurity & Vulnerability Radar",
        description: "Unified security intelligence board tracking The Hacker News, Krebs on Security, Google & Microsoft Security, Cisco Talos, SANS ISC, and deep-tech reporting.",
        feedTitle: "Live Security Intelligence",
        empty: "No security advisories match the current filters",
      },
      "zh-TW": {
        title: "網路安全與漏洞情報聚合榜",
        description: "聚合 The Hacker News、Krebs on Security、Google/Microsoft 安全部落格、Cisco Talos、SANS ISC 與硬核科技媒體，一站掌握全球安全預警。",
        feedTitle: "全球安全與科技情報流",
        empty: "目前篩選條件下暫無安全情報",
      },
      ja: {
        title: "サイバーセキュリティ・脆弱性統合ボード",
        description: "The Hacker News、Krebs、Google/Microsoftセキュリティ、Cisco Talos、SANS ISCなどの脅威情報を集約。",
        feedTitle: "セキュリティ速報ストリーム",
        empty: "該当するセキュリティ情報はありません",
      },
      ko: {
        title: "사이버 보안·취약점 인텔리전스 보드",
        description: "The Hacker News, Krebs, Google/Microsoft 보안 블로그, Cisco Talos, SANS ISC 위협 정보를 실시간 통합합니다.",
        feedTitle: "보안 인텔리전스 스트림",
        empty: "조건에 맞는 보안 소식이 없습니다",
      },
    },
    lanes: [
      {
        key: "threat",
        labels: { "zh-CN": "威胁情报与头条", en: "Threat News & Analysis", "zh-TW": "威脅情報與頭條", ja: "脅威インテリジェンス", ko: "위협 인텔리전스" },
        subtitles: { "zh-CN": "The Hacker News · Krebs · Google Security", en: "The Hacker News · Krebs · Google Security", "zh-TW": "The Hacker News · Krebs · Google Security", ja: "THN · Krebs · Google Security", ko: "THN · Krebs · Google Security" },
        sources: ["thehackernews", "krebsonsecurity", "google-security"],
      },
      {
        key: "advisory",
        labels: { "zh-CN": "厂商预警与应急响应", en: "Vendor & CERT Advisories", "zh-TW": "廠商預警與應急響應", ja: "ベンダー・CERT勧告", ko: "벤더·CERT 권고" },
        subtitles: { "zh-CN": "Microsoft Security · Cisco Talos · SANS ISC", en: "Microsoft Security · Cisco Talos · SANS ISC", "zh-TW": "Microsoft Security · Cisco Talos · SANS ISC", ja: "Microsoft · Cisco Talos · SANS ISC", ko: "Microsoft · Cisco Talos · SANS ISC" },
        sources: ["microsoft-security", "cisco-talos", "sans-isc"],
      },
      {
        key: "deeptech",
        labels: { "zh-CN": "硬核科技与基础设施", en: "Deep Tech & Infrastructure", "zh-TW": "硬核科技與基礎設施", ja: "ディープテック", ko: "딥테크·인프라" },
        subtitles: { "zh-CN": "Ars Technica · WIRED · TechCrunch · The Verge", en: "Ars Technica · WIRED · TechCrunch · The Verge", "zh-TW": "Ars Technica · WIRED · TechCrunch · The Verge", ja: "Ars Technica · WIRED · TechCrunch", ko: "Ars Technica · WIRED · TechCrunch" },
        sources: ["arstechnica", "wired", "techcrunch", "theverge"],
      },
    ],
  },
  "global-news": {
    id: "global-news",
    path: "/topic/global-news",
    routeNames: ["global-news-topic", "global-news-topic-locale"],
    clusterKey: "news",
    category: "news",
    labels: {
      "zh-CN": "全球主流头条",
      en: "Global Headlines",
      "zh-TW": "全球主流頭條",
      ja: "世界の主要ニュース",
      ko: "글로벌 주요 헤드라인",
    },
    meta: {
      "zh-CN": {
        title: "全球主流媒体头条聚合榜",
        description: "横向聚合纽约时报、BBC、卫报、NHK、半岛电视台、NPR、德国之声与澎湃/腾讯/网易等 15 家海内外主流媒体，一屏对照全球叙事。",
        feedTitle: "海内外主流媒体实时头条",
        empty: "当前筛选条件下暂无新闻头条",
      },
      en: {
        title: "Global Headlines Aggregator",
        description: "Compare breaking coverage side by side across NYTimes, BBC World, The Guardian, NHK, Al Jazeera, NPR, DW, Yonhap, and major Chinese newsrooms.",
        feedTitle: "Live Global Headlines",
        empty: "No headlines match the current filters",
      },
      "zh-TW": {
        title: "全球主流媒體頭條聚合榜",
        description: "橫向聚合紐約時報、BBC、衛報、NHK、半島電視台、NPR、德國之聲與海內外主流媒體，一屏對照全球要聞。",
        feedTitle: "海內外主流媒體即時頭條",
        empty: "目前篩選條件下暫無新聞頭條",
      },
      ja: {
        title: "世界の主要メディア統合ヘッドライン",
        description: "NYTimes、BBC、Guardian、NHK、Al Jazeera、NPR、DWなど世界15の主要報道機関の速報を横断チェック。",
        feedTitle: "世界の最新ヘッドライン",
        empty: "該当するニュースはありません",
      },
      ko: {
        title: "글로벌 주요 언론 헤드라인 통합 보드",
        description: "NYTimes, BBC, Guardian, NHK, 알자지라, 연합뉴스 등 국내외 15개 주요 언론의 속보를 한눈에 비교합니다.",
        feedTitle: "글로벌 실시간 헤드라인",
        empty: "조건에 맞는 뉴스가 없습니다",
      },
    },
    lanes: [
      {
        key: "west",
        labels: { "zh-CN": "欧美主流媒体", en: "US & Europe Desk", "zh-TW": "歐美主流媒體", ja: "欧米主要メディア", ko: "미국·유럽 언론" },
        subtitles: { "zh-CN": "纽约时报 · BBC · 卫报 · NPR · 德国之声", en: "NYTimes · BBC · Guardian · NPR · DW", "zh-TW": "紐約時報 · BBC · 衛報 · NPR · 德國之聲", ja: "NYT · BBC · Guardian · NPR · DW", ko: "NYT · BBC · Guardian · NPR · DW" },
        sources: ["nytimes", "bbc-world", "guardian-world", "npr-news", "dw-news"],
      },
      {
        key: "apac",
        labels: { "zh-CN": "亚太与国际视野", en: "Asia-Pacific & World", "zh-TW": "亞太與國際視野", ja: "アジア太平洋・国際", ko: "아시아태평양·국제" },
        subtitles: { "zh-CN": "NHK · 半岛电视台 · 韩联社 · Japan Times", en: "NHK · Al Jazeera · Yonhap · ABC AU", "zh-TW": "NHK · 半島電視台 · 韓聯社 · Japan Times", ja: "NHK · Al Jazeera · 聯合ニュース · JT", ko: "연합뉴스 · NHK · 알자지라 · ABC" },
        sources: ["nhk-news", "aljazeera", "yonhap", "japan-times", "abc-au-news"],
      },
      {
        key: "cn",
        labels: { "zh-CN": "中文深度与热点", en: "Chinese Headlines", "zh-TW": "中文深度與熱點", ja: "中国語主要ニュース", ko: "중화권 주요 뉴스" },
        subtitles: { "zh-CN": "澎湃新闻 · 腾讯新闻 · 网易新闻 · 今日头条", en: "The Paper · QQ News · NetEase · Toutiao", "zh-TW": "澎湃新聞 · 騰訊新聞 · 網易新聞 · 今日頭條", ja: "澎湃 · 騰訊 · 網易 · 今日頭條", ko: "펑파이 · 텐센트 · 넷이즈 · 터우탸오" },
        sources: ["thepaper", "qq-news", "netease-news", "toutiao", "zhihu-daily"],
      },
    ],
  },
};

export const AGGREGATED_TOPIC_LIST = Object.values(AGGREGATED_TOPICS);
export const AGGREGATED_TOPIC_IDS = Object.keys(AGGREGATED_TOPICS);
export const AGGREGATED_TOPIC_ROUTE_NAMES = AGGREGATED_TOPIC_LIST.flatMap((t) => t.routeNames);

export const getAggregatedTopicConfig = (id) => AGGREGATED_TOPICS[id] || null;

export const getAggregatedTopicMeta = (id, locale = "zh-CN") => {
  const config = getAggregatedTopicConfig(id);
  if (!config) return null;
  const loc = normalizeLocale(locale);
  return config.meta?.[loc] || config.meta?.["zh-CN"] || null;
};
