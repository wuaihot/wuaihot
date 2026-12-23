export const DEFAULT_LOCALE = "zh-CN";

export const SUPPORTED_LOCALES = [
  {
    code: "zh-CN",
    routePrefix: "",
    routeParam: "zh-cn",
    htmlLang: "zh-CN",
    translateJs: "chinese_simplified",
    flag: "/flags/cn.svg",
    label: "简体中文",
    shortLabel: "简中",
  },
  {
    code: "en",
    routePrefix: "/en",
    routeParam: "en",
    htmlLang: "en",
    translateJs: "english",
    flag: "/flags/us.svg",
    label: "English",
    shortLabel: "EN",
  },
  {
    code: "zh-TW",
    routePrefix: "/zh-tw",
    routeParam: "zh-tw",
    htmlLang: "zh-TW",
    translateJs: "chinese_traditional",
    flag: "/flags/tw.svg",
    label: "繁體中文",
    shortLabel: "繁中",
  },
  {
    code: "ja",
    routePrefix: "/ja",
    routeParam: "ja",
    htmlLang: "ja",
    translateJs: "japanese",
    flag: "/flags/jp.svg",
    label: "日本語",
    shortLabel: "JP",
  },
  {
    code: "ko",
    routePrefix: "/ko",
    routeParam: "ko",
    htmlLang: "ko",
    translateJs: "korean",
    flag: "/flags/kr.svg",
    label: "한국어",
    shortLabel: "KR",
  },
];

export const BUILTIN_CATEGORIES = [
  {
    id: "general",
    name: "综合",
    slug: "general",
    navOrder: 0,
    navigation: false,
    role: "aggregate-view",
    labels: {
      "zh-CN": "综合",
      en: "General",
      "zh-TW": "綜合",
      ja: "総合",
      ko: "종합",
    },
  },
  {
    id: "news",
    name: "新闻",
    slug: "news",
    navOrder: 10,
    labels: {
      "zh-CN": "新闻",
      en: "News",
      "zh-TW": "新聞",
      ja: "ニュース",
      ko: "뉴스",
    },
  },
  {
    id: "news-domestic",
    name: "国内资讯",
    slug: "domestic-news",
    parentId: "news",
    labels: {
      "zh-CN": "国内资讯",
      en: "Domestic",
      "zh-TW": "國內資訊",
      ja: "国内ニュース",
      ko: "국내 뉴스",
    },
  },
  {
    id: "news-world",
    name: "国际资讯",
    slug: "world-news",
    parentId: "news",
    labels: {
      "zh-CN": "国际资讯",
      en: "World",
      "zh-TW": "國際資訊",
      ja: "国際ニュース",
      ko: "국제 뉴스",
    },
  },
  {
    id: "news-depth",
    name: "深度与观点",
    slug: "news-depth",
    parentId: "news",
    labels: {
      "zh-CN": "深度与观点",
      en: "Depth & Opinion",
      "zh-TW": "深度與觀點",
      ja: "深掘り・論評",
      ko: "심층·오피니언",
    },
  },
  {
    id: "tech",
    name: "科技",
    slug: "tech",
    navOrder: 20,
    labels: {
      "zh-CN": "科技",
      en: "Tech",
      "zh-TW": "科技",
      ja: "テック",
      ko: "기술",
    },
  },
  {
    id: "tech-digital",
    name: "数码与应用",
    slug: "digital-tech",
    parentId: "tech",
    labels: {
      "zh-CN": "数码与应用",
      en: "Digital & Apps",
      "zh-TW": "數碼與應用",
      ja: "デジタル・アプリ",
      ko: "디지털·앱",
    },
  },
  {
    id: "tech-industry",
    name: "互联网与产业",
    slug: "tech-industry",
    parentId: "tech",
    labels: {
      "zh-CN": "互联网与产业",
      en: "Internet & Industry",
      "zh-TW": "互聯網與產業",
      ja: "インターネット・産業",
      ko: "인터넷·산업",
    },
  },
  {
    id: "tech-developer",
    name: "开发者",
    slug: "developer",
    parentId: "tech",
    labels: {
      "zh-CN": "开发者",
      en: "Developers",
      "zh-TW": "開發者",
      ja: "開発者",
      ko: "개발자",
    },
  },
  {
    id: "tech-developer-security",
    name: "网络安全",
    slug: "security",
    parentId: "tech-developer",
    labels: {
      "zh-CN": "网络安全",
      en: "Security",
      "zh-TW": "網路安全",
      ja: "セキュリティ",
      ko: "보안",
    },
  },
  {
    id: "tech-science",
    name: "科学与前沿",
    slug: "science",
    parentId: "tech",
    labels: {
      "zh-CN": "科学与前沿",
      en: "Science",
      "zh-TW": "科學與前沿",
      ja: "科学・先端",
      ko: "과학·첨단",
    },
  },
  {
    id: "tech-design",
    name: "设计",
    slug: "design",
    parentId: "tech",
    labels: {
      "zh-CN": "设计",
      en: "Design",
      "zh-TW": "設計",
      ja: "デザイン",
      ko: "디자인",
    },
  },
  {
    id: "finance",
    name: "财经",
    slug: "finance",
    navOrder: 40,
    labels: {
      "zh-CN": "财经",
      en: "Finance",
      "zh-TW": "財經",
      ja: "金融",
      ko: "금융",
    },
  },
  {
    id: "finance-flash",
    name: "实时快讯",
    slug: "finance-flash",
    parentId: "finance",
    labels: {
      "zh-CN": "实时快讯",
      en: "Live Flash",
      "zh-TW": "即時快訊",
      ja: "リアルタイム速報",
      ko: "실시간 속보",
    },
  },
  {
    id: "finance-market",
    name: "市场热度",
    slug: "market-trends",
    parentId: "finance",
    labels: {
      "zh-CN": "市场热度",
      en: "Market Trends",
      "zh-TW": "市場熱度",
      ja: "市場トレンド",
      ko: "시장 동향",
    },
  },
  {
    id: "finance-indexes",
    name: "全球股指",
    slug: "global-indexes",
    parentId: "finance",
    labels: {
      "zh-CN": "全球股指",
      en: "Global Indexes",
      "zh-TW": "全球股指",
      ja: "世界株価指数",
      ko: "글로벌 주가지수",
    },
  },
  {
    id: "finance-exchanges",
    name: "交易所",
    slug: "exchanges",
    parentId: "finance",
    labels: {
      "zh-CN": "交易所",
      en: "Exchanges",
      "zh-TW": "交易所",
      ja: "取引所",
      ko: "거래소",
    },
  },
  {
    id: "life",
    name: "生活",
    slug: "life",
    navOrder: 80,
    labels: {
      "zh-CN": "生活",
      en: "Life",
      "zh-TW": "生活",
      ja: "生活",
      ko: "생활",
    },
  },
  {
    id: "life-deals",
    name: "优惠省钱",
    slug: "deals",
    parentId: "life",
    labels: {
      "zh-CN": "优惠省钱",
      en: "Deals & Savings",
      "zh-TW": "優惠省錢",
      ja: "お得・節約",
      ko: "할인·절약",
    },
  },
  {
    id: "life-auto",
    name: "汽车",
    slug: "auto",
    parentId: "life",
    labels: {
      "zh-CN": "汽车",
      en: "Auto",
      "zh-TW": "汽車",
      ja: "自動車",
      ko: "자동차",
    },
  },
  {
    id: "life-health",
    name: "健康",
    slug: "health",
    parentId: "life",
    labels: {
      "zh-CN": "健康",
      en: "Health",
      "zh-TW": "健康",
      ja: "健康",
      ko: "건강",
    },
  },
  {
    id: "life-education",
    name: "教育知识",
    slug: "education",
    parentId: "life",
    labels: {
      "zh-CN": "教育知识",
      en: "Education",
      "zh-TW": "教育知識",
      ja: "教育・知識",
      ko: "교육·지식",
    },
  },
  {
    id: "life-consumer",
    name: "消费生活",
    slug: "consumer-life",
    parentId: "life",
    labels: {
      "zh-CN": "消费生活",
      en: "Consumer Life",
      "zh-TW": "消費生活",
      ja: "消費生活",
      ko: "소비 생활",
    },
  },
  {
    id: "life-public",
    name: "公共生活",
    slug: "public-life",
    parentId: "life",
    labels: {
      "zh-CN": "公共生活",
      en: "Public Life",
      "zh-TW": "公共生活",
      ja: "公共生活",
      ko: "공공 생활",
    },
  },
  {
    id: "entertainment",
    name: "文娱",
    slug: "entertainment",
    navOrder: 50,
    labels: {
      "zh-CN": "文娱",
      en: "Entertainment",
      "zh-TW": "文娛",
      ja: "エンタメ",
      ko: "엔터테인먼트",
    },
  },
  {
    id: "entertainment-live",
    name: "直播",
    slug: "live",
    parentId: "entertainment",
    labels: {
      "zh-CN": "直播",
      en: "Live",
      "zh-TW": "直播",
      ja: "ライブ",
      ko: "라이브",
    },
  },
  {
    id: "entertainment-music",
    name: "音乐",
    slug: "music",
    parentId: "entertainment",
    labels: {
      "zh-CN": "音乐",
      en: "Music",
      "zh-TW": "音樂",
      ja: "音楽",
      ko: "음악",
    },
  },
  {
    id: "entertainment-music-songs",
    name: "歌曲",
    slug: "songs",
    parentId: "entertainment-music",
    labels: {
      "zh-CN": "歌曲",
      en: "Songs",
      "zh-TW": "歌曲",
      ja: "楽曲",
      ko: "노래",
    },
  },
  {
    id: "entertainment-music-albums",
    name: "专辑",
    slug: "albums",
    parentId: "entertainment-music",
    labels: {
      "zh-CN": "专辑",
      en: "Albums",
      "zh-TW": "專輯",
      ja: "アルバム",
      ko: "앨범",
    },
  },
  {
    id: "entertainment-music-artists",
    name: "歌手",
    slug: "artists",
    parentId: "entertainment-music",
    labels: {
      "zh-CN": "歌手",
      en: "Artists",
      "zh-TW": "歌手",
      ja: "アーティスト",
      ko: "아티스트",
    },
  },
  {
    id: "entertainment-music-playlists",
    name: "歌单",
    slug: "playlists",
    parentId: "entertainment-music",
    labels: {
      "zh-CN": "歌单",
      en: "Playlists",
      "zh-TW": "歌單",
      ja: "プレイリスト",
      ko: "플레이리스트",
    },
  },
  {
    id: "entertainment-audio",
    name: "音频",
    slug: "audio",
    parentId: "entertainment",
    labels: {
      "zh-CN": "音频",
      en: "Audio",
      "zh-TW": "音訊",
      ja: "オーディオ",
      ko: "오디오",
    },
  },
  {
    id: "entertainment-audio-podcasts",
    name: "播客",
    slug: "podcasts",
    parentId: "entertainment-audio",
    labels: {
      "zh-CN": "播客",
      en: "Podcasts",
      "zh-TW": "Podcast",
      ja: "ポッドキャスト",
      ko: "팟캐스트",
    },
  },
  {
    id: "entertainment-audio-audiobooks",
    name: "有声书",
    slug: "audiobooks",
    parentId: "entertainment-audio",
    labels: {
      "zh-CN": "有声书",
      en: "Audiobooks",
      "zh-TW": "有聲書",
      ja: "オーディオブック",
      ko: "오디오북",
    },
  },
  {
    id: "entertainment-audio-drama",
    name: "音频剧",
    slug: "audio-drama",
    parentId: "entertainment-audio",
    labels: {
      "zh-CN": "音频剧",
      en: "Audio Drama",
      "zh-TW": "音訊劇",
      ja: "オーディオドラマ",
      ko: "오디오 드라마",
    },
  },
  {
    id: "entertainment-audio-radio",
    name: "广播电台",
    slug: "radio",
    parentId: "entertainment-audio",
    labels: {
      "zh-CN": "广播电台",
      en: "Radio",
      "zh-TW": "廣播電台",
      ja: "ラジオ",
      ko: "라디오",
    },
  },
  {
    id: "entertainment-video",
    name: "影视",
    slug: "film-tv",
    parentId: "entertainment",
    labels: {
      "zh-CN": "影视",
      en: "Film & TV",
      "zh-TW": "影視",
      ja: "映画・TV",
      ko: "영화·TV",
    },
  },
  {
    id: "entertainment-video-movie",
    name: "电影",
    slug: "movies",
    parentId: "entertainment-video",
    labels: {
      "zh-CN": "电影",
      en: "Movies",
      "zh-TW": "電影",
      ja: "映画",
      ko: "영화",
    },
  },
  {
    id: "entertainment-video-tv",
    name: "电视剧",
    slug: "tv",
    parentId: "entertainment-video",
    labels: {
      "zh-CN": "电视剧",
      en: "TV Series",
      "zh-TW": "電視劇",
      ja: "ドラマ",
      ko: "드라마",
    },
  },
  {
    id: "entertainment-video-variety",
    name: "综艺",
    slug: "variety",
    parentId: "entertainment-video",
    labels: {
      "zh-CN": "综艺",
      en: "Variety",
      "zh-TW": "綜藝",
      ja: "バラエティ",
      ko: "예능",
    },
  },
  {
    id: "entertainment-video-shortdrama",
    name: "短剧",
    slug: "short-drama",
    parentId: "entertainment-video",
    labels: {
      "zh-CN": "短剧",
      en: "Short Drama",
      "zh-TW": "短劇",
      ja: "ショートドラマ",
      ko: "숏드라마",
    },
  },
  {
    id: "entertainment-video-animation",
    name: "动画",
    slug: "animation",
    parentId: "entertainment-video",
    labels: {
      "zh-CN": "动画",
      en: "Animation",
      "zh-TW": "動畫",
      ja: "アニメ",
      ko: "애니메이션",
    },
  },
  {
    id: "entertainment-reading",
    name: "阅读",
    slug: "reading",
    parentId: "entertainment",
    labels: {
      "zh-CN": "阅读",
      en: "Reading",
      "zh-TW": "閱讀",
      ja: "読書",
      ko: "독서",
    },
  },
  {
    id: "entertainment-reading-books",
    name: "图书",
    slug: "books",
    parentId: "entertainment-reading",
    labels: {
      "zh-CN": "图书",
      en: "Books",
      "zh-TW": "圖書",
      ja: "書籍",
      ko: "도서",
    },
  },
  {
    id: "entertainment-reading-novels",
    name: "网络小说",
    slug: "novels",
    parentId: "entertainment-reading",
    labels: {
      "zh-CN": "网络小说",
      en: "Web Novels",
      "zh-TW": "網路小說",
      ja: "ウェブ小説",
      ko: "웹소설",
    },
  },
  {
    id: "entertainment-reading-comics",
    name: "漫画",
    slug: "comics",
    parentId: "entertainment-reading",
    labels: {
      "zh-CN": "漫画",
      en: "Comics",
      "zh-TW": "漫畫",
      ja: "マンガ",
      ko: "만화",
    },
  },
  {
    id: "games",
    name: "游戏",
    slug: "games",
    navOrder: 60,
    labels: {
      "zh-CN": "游戏",
      en: "Games",
      "zh-TW": "遊戲",
      ja: "ゲーム",
      ko: "게임",
    },
  },
  {
    id: "games-ranking",
    name: "游戏榜单",
    slug: "game-rankings",
    parentId: "games",
    labels: {
      "zh-CN": "游戏榜单",
      en: "Game Rankings",
      "zh-TW": "遊戲榜單",
      ja: "ゲームランキング",
      ko: "게임 랭킹",
    },
  },
  {
    id: "games-content",
    name: "游戏内容",
    slug: "game-content",
    parentId: "games",
    labels: {
      "zh-CN": "游戏内容",
      en: "Game Content",
      "zh-TW": "遊戲內容",
      ja: "ゲームコンテンツ",
      ko: "게임 콘텐츠",
    },
  },
  {
    id: "games-community",
    name: "玩家社区",
    slug: "game-community",
    parentId: "games",
    labels: {
      "zh-CN": "玩家社区",
      en: "Game Community",
      "zh-TW": "玩家社群",
      ja: "ゲームコミュニティ",
      ko: "게임 커뮤니티",
    },
  },
  {
    id: "games-esports",
    name: "电竞",
    slug: "esports",
    parentId: "games",
    labels: {
      "zh-CN": "电竞",
      en: "Esports",
      "zh-TW": "電競",
      ja: "eスポーツ",
      ko: "e스포츠",
    },
  },
  {
    id: "games-deals",
    name: "游戏优惠",
    slug: "game-deals",
    parentId: "games",
    labels: {
      "zh-CN": "游戏优惠",
      en: "Game Deals",
      "zh-TW": "遊戲優惠",
      ja: "ゲームセール",
      ko: "게임 할인",
    },
  },
  {
    id: "sports",
    name: "体育",
    slug: "sports",
    navOrder: 70,
    labels: {
      "zh-CN": "体育",
      en: "Sports",
      "zh-TW": "體育",
      ja: "スポーツ",
      ko: "스포츠",
    },
  },
  {
    id: "sports-general",
    name: "综合体育",
    slug: "general-sports",
    parentId: "sports",
    labels: {
      "zh-CN": "综合体育",
      en: "General Sports",
      "zh-TW": "綜合體育",
      ja: "総合スポーツ",
      ko: "종합 스포츠",
    },
  },
  {
    id: "sports-football",
    name: "足球",
    slug: "football",
    parentId: "sports",
    labels: {
      "zh-CN": "足球",
      en: "Football",
      "zh-TW": "足球",
      ja: "サッカー",
      ko: "축구",
    },
  },
  {
    id: "sports-basketball",
    name: "篮球",
    slug: "basketball",
    parentId: "sports",
    labels: {
      "zh-CN": "篮球",
      en: "Basketball",
      "zh-TW": "籃球",
      ja: "バスケットボール",
      ko: "농구",
    },
  },
  {
    id: "community",
    name: "社区",
    slug: "community",
    navOrder: 90,
    labels: {
      "zh-CN": "社区",
      en: "Community",
      "zh-TW": "社群",
      ja: "コミュニティ",
      ko: "커뮤니티",
    },
  },
  {
    id: "community-general",
    name: "综合社区",
    slug: "general-community",
    parentId: "community",
    labels: {
      "zh-CN": "综合社区",
      en: "General Community",
      "zh-TW": "綜合社群",
      ja: "総合コミュニティ",
      ko: "종합 커뮤니티",
    },
  },
  {
    id: "community-tech",
    name: "技术社区",
    slug: "tech-community",
    parentId: "community",
    labels: {
      "zh-CN": "技术社区",
      en: "Tech Community",
      "zh-TW": "技術社群",
      ja: "技術コミュニティ",
      ko: "기술 커뮤니티",
    },
  },
  {
    id: "community-interest",
    name: "兴趣社区",
    slug: "interest-community",
    parentId: "community",
    labels: {
      "zh-CN": "兴趣社区",
      en: "Interest Community",
      "zh-TW": "興趣社群",
      ja: "趣味コミュニティ",
      ko: "관심사 커뮤니티",
    },
  },
  {
    id: "ai",
    name: "AI",
    slug: "ai",
    navOrder: 30,
    labels: {
      "zh-CN": "AI",
      en: "AI",
      "zh-TW": "AI",
      ja: "AI",
      ko: "AI",
    },
  },
  {
    id: "ai-models",
    name: "模型评测",
    slug: "ai-models",
    parentId: "ai",
    labels: {
      "zh-CN": "模型评测",
      en: "Model Benchmarks",
      "zh-TW": "模型評測",
      ja: "モデル評価",
      ko: "모델 평가",
    },
  },
  {
    id: "ai-products",
    name: "产品生态",
    slug: "ai-products",
    parentId: "ai",
    labels: {
      "zh-CN": "产品生态",
      en: "Products & Ecosystem",
      "zh-TW": "產品生態",
      ja: "製品・エコシステム",
      ko: "제품·생태계",
    },
  },
  {
    id: "ai-official",
    name: "官方动态",
    slug: "ai-official",
    parentId: "ai",
    labels: {
      "zh-CN": "官方动态",
      en: "Official Updates",
      "zh-TW": "官方動態",
      ja: "公式アップデート",
      ko: "공식 업데이트",
    },
  },
  {
    id: "ai-research-community",
    name: "研究社区",
    slug: "ai-research-community",
    parentId: "ai",
    labels: {
      "zh-CN": "研究社区",
      en: "Research & Community",
      "zh-TW": "研究社群",
      ja: "研究・コミュニティ",
      ko: "연구·커뮤니티",
    },
  },
  {
    id: "ai-chinese-news",
    name: "中文AI资讯",
    slug: "chinese-ai-news",
    parentId: "ai",
    labels: {
      "zh-CN": "中文AI资讯",
      en: "Chinese AI News",
      "zh-TW": "中文AI資訊",
      ja: "中国語AIニュース",
      ko: "중국어 AI 뉴스",
    },
  },
];

export const LOCALE_STORAGE_KEY = "dailyhot:locale";

export const WOOL_TOPIC_METADATA = {
  "zh-CN": {
    eyebrow: "实时机会",
    title: "现在值得马上领、抢、用的羊毛",
    description:
      "聚合红包、优惠券、外卖/闪购券、打车券、免单赠品与免费额度，优先展示当前仍值得行动的高信噪消费福利。",
    highlights: "来源精选",
    feedTitle: "实时机会",
    method:
      "排序综合来源可信度、时效与行动信号；不同平台原始热度不直接横向比较。",
    degraded: "部分来源暂时不可用，当前仍展示其余来源的最新机会。",
    empty: "当前筛选暂无机会",
    open: "查看机会",
    all: "全部",
    intents: {
      free: "免费 / 限免",
      red_packet: "红包",
      coupon: "优惠券",
      delivery: "外卖 / 闪购券",
      ride: "打车券",
      giveaway: "抽奖 / 赠送",
      ai: "AI 额度",
      deal: "其它优惠",
    },
    seoTitle: "实时羊毛专题 - 红包、优惠券、外卖闪购券与打车券 | 吾爱热榜",
    seoDescription:
      "实时羊毛专题聚合超级线报、豆瓣、0818团与 NodeLoc 等高时效消费福利，覆盖红包、优惠券、外卖/闪购券、打车券、免单赠品、抽奖与免费额度。",
    seoKeywords:
      "羊毛专题,实时羊毛,红包,优惠券,外卖券,闪购券,打车券,免单,免费福利,抽奖,免费额度,超级线报,豆瓣羊毛,豆瓣宠物羊毛,0818团,NodeLoc",
  },
  en: {
    eyebrow: "Live Opportunities",
    title: "Deals worth claiming right now",
    description:
      "A high-signal feed of red packets, coupons, delivery and instant-retail vouchers, ride coupons, freebies, giveaways and free AI credits.",
    highlights: "Source Highlights",
    feedTitle: "Live Opportunities",
    method:
      "Ranking combines source reliability, freshness and action signals; raw popularity values across platforms are not compared directly.",
    degraded:
      "Some sources are temporarily unavailable. Latest opportunities from the remaining sources are still shown.",
    empty: "No opportunities match this filter right now.",
    open: "View offer",
    all: "All",
    intents: {
      free: "Free / Limited",
      red_packet: "Red Packets",
      coupon: "Coupons",
      delivery: "Delivery / Instant Retail",
      ride: "Ride Coupons",
      giveaway: "Giveaways",
      ai: "AI Credits",
      deal: "Other Deals",
    },
    seoTitle:
      "Live Deals & Freebies - Red Packets, Coupons, Delivery & Ride Vouchers | wuaihot",
    seoDescription:
      "Live consumer deals from Super Deals, Douban, 0818 and NodeLoc, covering red packets, coupons, delivery and instant-retail vouchers, ride coupons, freebies, giveaways and AI credits.",
    seoKeywords:
      "live deals,red packets,coupons,delivery vouchers,instant retail vouchers,ride coupons,freebies,giveaways,free AI credits,Super Deals,Douban,0818,NodeLoc,wuaihot",
  },
  "zh-TW": {
    eyebrow: "即時機會",
    title: "現在值得馬上領、搶、用的優惠",
    description:
      "彙整紅包、優惠券、外賣/閃購券、叫車券、免單贈品與免費額度，優先顯示目前仍值得行動的高訊噪消費優惠。",
    highlights: "來源精選",
    feedTitle: "即時機會",
    method:
      "排序綜合來源可信度、時效與行動訊號；不同平台原始熱度不直接橫向比較。",
    degraded: "部分來源暫時無法使用，目前仍顯示其他來源的最新機會。",
    empty: "目前篩選沒有可用機會",
    open: "查看機會",
    all: "全部",
    intents: {
      free: "免費 / 限免",
      red_packet: "紅包",
      coupon: "優惠券",
      delivery: "外賣 / 閃購券",
      ride: "叫車券",
      giveaway: "抽獎 / 贈送",
      ai: "AI 額度",
      deal: "其他優惠",
    },
    seoTitle: "即時優惠專題 - 紅包、優惠券、外賣閃購券與叫車券 | 吾愛熱榜",
    seoDescription:
      "即時優惠專題彙整超級線報、豆瓣、0818團與 NodeLoc 等高時效消費福利，涵蓋紅包、優惠券、外賣/閃購券、叫車券、免單贈品、抽獎與免費額度。",
    seoKeywords:
      "即時優惠,紅包,優惠券,外賣券,閃購券,叫車券,免單,免費福利,抽獎,免費額度,超級線報,豆瓣優惠,0818團,NodeLoc,吾愛熱榜",
  },
  ja: {
    eyebrow: "リアルタイム特典",
    title: "今すぐ受け取りたいお得情報",
    description:
      "紅包、クーポン、デリバリー/即時小売クーポン、配車クーポン、無料特典、抽選、無料AIクレジットをまとめ、今すぐ使う価値のある情報を優先します。",
    highlights: "情報源ピックアップ",
    feedTitle: "リアルタイム特典",
    method:
      "情報源の信頼度・新しさ・行動シグナルで順位付けし、異なるプラットフォームの生の人気値は直接比較しません。",
    degraded:
      "一部の情報源が一時利用できません。利用可能な情報源の最新情報を表示しています。",
    empty: "この条件に一致する情報はありません",
    open: "詳細を見る",
    all: "すべて",
    intents: {
      free: "無料 / 期間限定",
      red_packet: "紅包",
      coupon: "クーポン",
      delivery: "デリバリー / 即時小売",
      ride: "配車クーポン",
      giveaway: "抽選 / プレゼント",
      ai: "AIクレジット",
      deal: "その他",
    },
    seoTitle:
      "リアルタイムお得情報 - 紅包・クーポン・デリバリー・配車特典 | wuaihot",
    seoDescription:
      "Super Deals、Douban、0818、NodeLoc などから、紅包、クーポン、デリバリー/即時小売、配車、無料特典、抽選、AIクレジットをまとめます。",
    seoKeywords:
      "お得情報,紅包,クーポン,デリバリークーポン,即時小売,配車クーポン,無料特典,抽選,AIクレジット,Douban,0818,NodeLoc,wuaihot",
  },
  ko: {
    eyebrow: "실시간 혜택",
    title: "지금 바로 챙길 만한 혜택",
    description:
      "홍바오, 쿠폰, 배달/즉시소매 쿠폰, 택시 쿠폰, 무료 혜택, 경품, 무료 AI 크레딧을 모아 지금 바로 쓸 가치가 높은 정보를 우선합니다.",
    highlights: "출처별 추천",
    feedTitle: "실시간 혜택",
    method:
      "출처 신뢰도, 최신성, 행동 신호를 함께 반영하며 플랫폼 간 원시 인기 수치를 직접 비교하지 않습니다.",
    degraded:
      "일부 출처를 일시적으로 사용할 수 없습니다. 나머지 출처의 최신 혜택을 계속 표시합니다.",
    empty: "현재 조건에 맞는 혜택이 없습니다",
    open: "혜택 보기",
    all: "전체",
    intents: {
      free: "무료 / 한정",
      red_packet: "홍바오",
      coupon: "쿠폰",
      delivery: "배달 / 즉시소매",
      ride: "택시 쿠폰",
      giveaway: "경품 / 증정",
      ai: "AI 크레딧",
      deal: "기타 혜택",
    },
    seoTitle: "실시간 혜택 - 홍바오·쿠폰·배달·택시 혜택 | wuaihot",
    seoDescription:
      "Super Deals, Douban, 0818, NodeLoc 등의 홍바오, 쿠폰, 배달/즉시소매 쿠폰, 택시 쿠폰, 무료 혜택, 경품, AI 크레딧을 한곳에서 확인합니다.",
    seoKeywords:
      "실시간 혜택,홍바오,쿠폰,배달 쿠폰,즉시소매,택시 쿠폰,무료 혜택,경품,AI 크레딧,Douban,0818,NodeLoc,wuaihot",
  },
};

export const GAME_DEALS_TOPIC_METADATA = {
  "zh-CN": {
    title: "实时游戏优惠与史低",
    description:
      "聚合 Steam、Epic、GOG、小黑盒、GG.deals 与 IT之家喜加一，优先展示免费领取、新史低、史低、90%+ 高折扣和 30 元以内的高价值游戏机会。",
    feedTitle: "游戏优惠雷达",
    open: "查看游戏优惠",
    empty: "当前筛选暂无游戏优惠",
    seoTitle: "实时游戏优惠与史低 - Steam 特惠、Epic 免费游戏 | 吾爱热榜",
    seoDescription:
      "实时聚合 Steam 特惠、Epic 免费游戏、GOG 折扣、小黑盒史低、GG.deals 与 IT之家喜加一，追踪免费领取、新史低、90%+ 折扣和 10/30 元低价游戏。",
    seoKeywords:
      "游戏优惠,游戏史低,Steam特惠,Epic免费游戏,GOG游戏折扣,小黑盒游戏折扣,GG.deals,喜加一,90%折扣,10元游戏,30元游戏,限时免费",
  },
  en: {
    title: "Live Game Deals & Historical Lows",
    description:
      "Track Steam, Epic, GOG, Xiaoheihe, GG.deals and ITHome for free games, new historical lows, 90%+ discounts and high-value games under CNY 30.",
    feedTitle: "Game Deal Radar",
    open: "View game deals",
    empty: "No game deals match this filter.",
    seoTitle:
      "Live Game Deals & Historical Lows - Steam Sales, Epic Free Games | wuaihot",
    seoDescription:
      "Track Steam sales, Epic free games, GOG deals, Xiaoheihe historical lows, GG.deals and ITHome for free games, deep discounts and low-price offers.",
    seoKeywords:
      "game deals,historical low,Steam sales,Epic free games,GOG deals,Xiaoheihe,GG.deals,free games,90% discount,cheap PC games,wuaihot",
  },
  "zh-TW": {
    title: "即時遊戲優惠與史低",
    description:
      "彙整 Steam、Epic、GOG、小黑盒、GG.deals 與 IT之家喜加一，優先顯示免費領取、新史低、史低、90%+ 折扣與 30 元以內高價值遊戲。",
    feedTitle: "遊戲優惠雷達",
    open: "查看遊戲優惠",
    empty: "目前篩選沒有遊戲優惠",
    seoTitle: "即時遊戲優惠與史低 - Steam 特惠、Epic 免費遊戲 | 吾愛熱榜",
    seoDescription:
      "即時追蹤 Steam 特惠、Epic 免費遊戲、GOG 折扣、小黑盒史低、GG.deals 與 IT之家喜加一，涵蓋免費、新史低、90%+ 折扣與低價遊戲。",
    seoKeywords:
      "遊戲優惠,遊戲史低,Steam特惠,Epic免費遊戲,GOG遊戲折扣,小黑盒遊戲折扣,GG.deals,喜加一,90%折扣,低價遊戲,吾愛熱榜",
  },
  ja: {
    title: "リアルタイムゲームセール・史上最安",
    description:
      "Steam、Epic、GOG、Xiaoheihe、GG.deals、ITHome を集約し、無料配布、新たな史上最安、90%以上の割引、30元以下の高価値ゲームを優先表示します。",
    feedTitle: "ゲームセールレーダー",
    open: "ゲームセールを見る",
    empty: "条件に一致するゲームセールはありません",
    seoTitle: "ゲームセール・史上最安 - Steamセール、Epic無料ゲーム | wuaihot",
    seoDescription:
      "Steamセール、Epic無料ゲーム、GOGセール、Xiaoheihe史上最安、GG.deals、ITHomeをリアルタイム集約し、無料配布や大幅割引を追跡します。",
    seoKeywords:
      "ゲームセール,史上最安,Steamセール,Epic無料ゲーム,GOGセール,Xiaoheihe,GG.deals,無料配布,90%オフ,格安ゲーム,wuaihot",
  },
  ko: {
    title: "실시간 게임 할인·역대 최저가",
    description:
      "Steam, Epic, GOG, Xiaoheihe, GG.deals, ITHome을 모아 무료 배포, 신규 역대 최저가, 90%+ 할인, 30위안 이하 고가치 게임을 우선 제공합니다.",
    feedTitle: "게임 할인 레이더",
    open: "게임 할인 보기",
    empty: "조건에 맞는 게임 할인이 없습니다",
    seoTitle: "게임 할인·역대 최저가 - Steam 할인, Epic 무료 게임 | wuaihot",
    seoDescription:
      "Steam 할인, Epic 무료 게임, GOG 할인, Xiaoheihe 역대 최저가, GG.deals, ITHome을 실시간으로 모아 무료 배포와 초특가를 추적합니다.",
    seoKeywords:
      "게임 할인,역대 최저가,Steam 할인,Epic 무료 게임,GOG 할인,Xiaoheihe,GG.deals,무료 배포,90% 할인,저가 게임,wuaihot",
  },
};

export const AI_TOPIC_METADATA = {
  "zh-CN": {
    title: "AI 热点看板",
    description:
      "监控全网一手AI动态，结合来源证据、实时快照与热门讨论，快速掌握新发布与重要变化。",
    feedTitle: "AI 实时雷达",
    empty: "当前筛选暂无 AI 事件",
    degraded: "部分 AI 来源暂时不可用，当前仍展示其余来源的最新事件。",
    seoTitle: "AI 热点看板 - 全网一手AI信息源监控大屏实时刷新 | 吾爱热榜",
    seoDescription:
      "快速浏览 OpenAI、Anthropic 等官方模型发布、Codex 额度动态、热门开源项目与社区讨论。对照全球模型排行榜，按来源筛选，查看原文与译文。",
    seoKeywords:
      "AI热点,AI重大事件,大模型发布,AI新闻,OpenAI,Anthropic,Claude,Gemini,DeepSeek,GitHub AI Trending,LocalLLaMA,Hugging Face,AI爆火项目,AI趋势",
  },
  en: {
    title: "AI Hotspot Radar",
    description:
      "AI dashboard · First-hand sources across the web, in one view",
    feedTitle: "Live AI Radar",
    empty: "No AI events match this filter.",
    degraded:
      "Some AI sources are temporarily unavailable. Events from the remaining sources are still shown.",
    seoTitle:
      "AI Hotspot Radar - First-Hand AI Sources in One Dashboard | wuaihot",
    seoDescription:
      "Track major AI events, model releases, developer breakouts and cross-source signals across OpenAI, Anthropic, DeepMind, Meta AI, Hugging Face, Hacker News, Reddit, Product Hunt and GitHub Trending.",
    seoKeywords:
      "AI trends,AI news,major AI events,model releases,OpenAI,Anthropic,Claude,Gemini,DeepSeek,GitHub AI Trending,LocalLLaMA,Hugging Face,AI projects,wuaihot",
  },
  "zh-TW": {
    title: "AI 熱點雷達",
    description:
      "AI聚合看板 一屏看盡全網一手資訊來源",
    feedTitle: "AI 即時雷達",
    empty: "目前篩選沒有 AI 事件",
    degraded: "部分 AI 來源暫時無法使用，目前仍顯示其他來源的最新事件。",
    seoTitle: "AI 熱點雷達 - AI聚合看板 一屏看盡全網一手資訊來源 | 吾愛熱榜",
    seoDescription:
      "即時追蹤 AI 重大事件、大模型發布、開發者爆紅專案與多源共振趨勢。",
    seoKeywords:
      "AI熱點,AI重大事件,大模型發布,AI新聞,OpenAI,Anthropic,Claude,Gemini,DeepSeek,GitHub AI Trending,LocalLLaMA,Hugging Face,吾愛熱榜",
  },
  ja: {
    title: "AIトレンド・シグナルレーダー",
    description:
      "AIダッシュボード · 世界の一次情報をひと目で",
    feedTitle: "AIリアルタイムレーダー",
    empty: "条件に一致するAIイベントはありません",
    degraded:
      "一部のAI情報源が一時利用できません。利用可能な情報源の最新イベントを表示しています。",
    seoTitle:
      "AI動向 - 世界の一次情報をひと目で | wuaihot",
    seoDescription:
      "主要AIイベント、モデル公開、開発者コミュニティで急上昇するプロジェクト、複数ソースの共振を追跡します。",
    seoKeywords:
      "AIトレンド,AIニュース,モデル公開,OpenAI,Anthropic,Claude,Gemini,DeepSeek,GitHub AI Trending,LocalLLaMA,Hugging Face,wuaihot",
  },
  ko: {
    title: "AI 트렌드·시그널 레이더",
    description:
      "AI 대시보드 · 전 세계 1차 정보를 한눈에",
    feedTitle: "AI 실시간 레이더",
    empty: "현재 조건에 맞는 AI 이벤트가 없습니다",
    degraded:
      "일부 AI 출처를 일시적으로 사용할 수 없습니다. 나머지 출처의 최신 이벤트를 표시합니다.",
    seoTitle: "AI 동향 - 전 세계 1차 정보를 한눈에 | wuaihot",
    seoDescription:
      "주요 AI 사건, 모델 출시, 개발자 급상승 프로젝트, 독립 다중 출처 신호를 실시간으로 추적합니다.",
    seoKeywords:
      "AI 트렌드,AI 뉴스,모델 출시,OpenAI,Anthropic,Claude,Gemini,DeepSeek,GitHub AI Trending,LocalLLaMA,Hugging Face,wuaihot",
  },
};


export const EVENT_HUB_METADATA = [
  {
  "id": "worlds-2025",
  "path": "/event/worlds-2025",
  "locales": {
    "zh-CN": {
      "title": "2025 英雄联盟全球总决赛",
      "description": "查看2025英雄联盟全球总决赛全部41场官方赛果、17支战队、入围赛、五轮瑞士轮和淘汰赛，含北京时间、BO制与官方视频入口。",
      "seoTitle": "2025 英雄联盟全球总决赛 · 历史赛事 · 已结束 | 吾爱热榜",
      "seoDescription": "查看2025英雄联盟全球总决赛全部41场官方赛果、17支战队、入围赛、五轮瑞士轮和淘汰赛，含北京时间、BO制与官方视频入口。",
      "seoKeywords": "Worlds2025,S15,League of Legends,2025全球总决赛,瑞士轮,赛果,T1,KT,wuaihot"
    },
    "en": {
      "title": "League of Legends Worlds 2025",
      "description": "Browse all 41 official Worlds 2025 match results across the play-in, five Swiss rounds and knockout stage, with teams, China-local times, BO formats and official video links.",
      "seoTitle": "League of Legends Worlds 2025 · Archive · Completed | wuaihot",
      "seoDescription": "Browse all 41 official Worlds 2025 match results across the play-in, five Swiss rounds and knockout stage, with teams, China-local times, BO formats and official video links.",
      "seoKeywords": "Worlds2025,S15,League of Legends,2025全球总决赛,瑞士轮,赛果,T1,KT,wuaihot"
    },
    "zh-TW": {
      "title": "2025 英雄聯盟全球總決賽",
      "description": "查看2025英雄聯盟全球總決賽全部41場官方賽果、17支戰隊、入圍賽、五輪瑞士輪與淘汰賽，含北京時間、BO制及官方影片入口。",
      "seoTitle": "2025 英雄聯盟全球總決賽 · 歷史賽事 · 已結束 | wuaihot",
      "seoDescription": "查看2025英雄聯盟全球總決賽全部41場官方賽果、17支戰隊、入圍賽、五輪瑞士輪與淘汰賽，含北京時間、BO制及官方影片入口。",
      "seoKeywords": "Worlds2025,S15,League of Legends,2025全球总决赛,瑞士轮,赛果,T1,KT,wuaihot"
    },
    "ja": {
      "title": "League of Legends Worlds 2025",
      "description": "Worlds2025の全41試合、17チーム、プレイイン、スイス5ラウンド、ノックアウトの公式結果、日時、BO形式と公式動画を確認できます。",
      "seoTitle": "League of Legends Worlds 2025 · 過去の大会 · 終了 | wuaihot",
      "seoDescription": "Worlds2025の全41試合、17チーム、プレイイン、スイス5ラウンド、ノックアウトの公式結果、日時、BO形式と公式動画を確認できます。",
      "seoKeywords": "Worlds2025,S15,League of Legends,2025全球总决赛,瑞士轮,赛果,T1,KT,wuaihot"
    },
    "ko": {
      "title": "League of Legends Worlds 2025",
      "description": "Worlds2025의 전체41경기 및17팀, 플레이인, 스위스5라운드와 녹아웃 공식 결과, 시간, BO형식 및 공식 영상 링크를 확인하세요.",
      "seoTitle": "League of Legends Worlds 2025 · 지난 대회 · 종료 | wuaihot",
      "seoDescription": "Worlds2025의 전체41경기 및17팀, 플레이인, 스위스5라운드와 녹아웃 공식 결과, 시간, BO형식 및 공식 영상 링크를 확인하세요.",
      "seoKeywords": "Worlds2025,S15,League of Legends,2025全球总决赛,瑞士轮,赛果,T1,KT,wuaihot"
    }
  }
},
  {
    id: "aichi-nagoya-2026",
    path: "/event/aichi-nagoya-2026",
    locales: {
      "zh-CN": {
        title: "2026 爱知·名古屋亚运会",
        description:
          "汇总2026爱知·名古屋亚运会官方奖牌榜、实时赛程、比赛结果与赛事动态，一页掌握赛事当前进展。",
        seoTitle: "2026爱知·名古屋亚运会 - 奖牌榜、实时赛程与官方成绩 | 吾爱热榜",
        seoDescription:
          "实时查看2026爱知·名古屋亚运会官方奖牌榜、当日赛程、比赛状态、官方成绩与赛事资讯。",
        seoKeywords:
          "2026亚运会,爱知名古屋亚运会,亚运会奖牌榜,亚运会赛程,亚运会成绩,Asian Games 2026,吾爱热榜",
      },
      en: {
        title: "Aichi-Nagoya 2026 Asian Games",
        description:
          "Official medal standings, live schedules, results and event updates for the Aichi-Nagoya 2026 Asian Games.",
        seoTitle: "Aichi-Nagoya 2026 Asian Games - Medals, Schedule & Results | wuaihot",
        seoDescription:
          "Follow the official medal table, daily schedule, live competition status, results and official updates for the Aichi-Nagoya 2026 Asian Games.",
        seoKeywords:
          "Aichi Nagoya 2026,Asian Games 2026,medal table,Asian Games schedule,Asian Games results,wuaihot",
      },
      "zh-TW": {
        title: "2026 愛知·名古屋亞運會",
        description:
          "彙整2026愛知·名古屋亞運會官方獎牌榜、即時賽程、比賽結果與賽事動態，一頁掌握賽事進展。",
        seoTitle: "2026愛知·名古屋亞運會 - 獎牌榜、即時賽程與官方成績 | 吾愛熱榜",
        seoDescription:
          "即時查看2026愛知·名古屋亞運會官方獎牌榜、當日賽程、比賽狀態、官方成績與賽事資訊。",
        seoKeywords:
          "2026亞運會,愛知名古屋亞運會,亞運會獎牌榜,亞運會賽程,亞運會成績,Asian Games 2026,吾愛熱榜",
      },
      ja: {
        title: "愛知・名古屋2026アジア競技大会",
        description:
          "愛知・名古屋2026アジア競技大会の公式メダル順位、競技日程、結果、公式ニュースをまとめて確認できます。",
        seoTitle: "愛知・名古屋2026アジア競技大会 - メダル順位・日程・公式結果 | wuaihot",
        seoDescription:
          "愛知・名古屋2026アジア競技大会の公式メダル順位、当日の競技日程、進行状況、結果、公式ニュースをリアルタイムで確認できます。",
        seoKeywords:
          "愛知名古屋2026,アジア競技大会,アジア大会,メダル順位,競技日程,公式結果,wuaihot",
      },
      ko: {
        title: "아이치·나고야 2026 아시안게임",
        description:
          "아이치·나고야 2026 아시안게임의 공식 메달 순위, 실시간 일정, 경기 결과와 공식 뉴스를 한 화면에서 확인합니다.",
        seoTitle: "아이치·나고야 2026 아시안게임 - 메달 순위·일정·공식 결과 | wuaihot",
        seoDescription:
          "아이치·나고야 2026 아시안게임의 공식 메달 순위, 당일 경기 일정, 진행 상태, 결과와 공식 뉴스를 실시간으로 확인합니다.",
        seoKeywords:
          "아이치 나고야 2026,아시안게임,메달 순위,아시안게임 일정,아시안게임 결과,Asian Games 2026,wuaihot",
      },
    },
  },
  {
    id: "demacia-cup-2026",
    path: "/event/demacia-cup-2026",
    locales: {
      "zh-CN": {
        title: "2026 德玛西亚杯国际邀请赛",
        description:
          "追踪 2026 德玛西亚杯国际邀请赛 12 支参赛战队、线上瑞士轮、北京线下淘汰赛、总决赛与赛事观看入口。",
        seoTitle: "2026德玛西亚杯国际邀请赛 - 参赛战队、赛程与直播入口 | 吾爱热榜",
        seoDescription:
          "查看2026德玛西亚杯国际邀请赛12支参赛战队、10月3日至17日赛程阶段、北京线下淘汰赛、总决赛与赛事直播导航。",
        seoKeywords:
          "2026德玛西亚杯,德杯国际邀请赛,德玛西亚杯赛程,德杯直播,英雄联盟赛事,LPL,LCK,LEC,LCS,LCP,CBLOL,吾爱热榜",
      },
      en: {
        title: "2026 Demacia Cup Global Invitational",
        description:
          "Follow the 12 invited teams, online Swiss stage, Beijing offline knockout bracket, final and viewing links for the 2026 Demacia Cup Global Invitational.",
        seoTitle: "2026 Demacia Cup Global Invitational - Teams, Schedule & Streams | wuaihot",
        seoDescription:
          "Follow all 12 teams, the October 3–17 tournament stages, Beijing offline knockout bracket, grand final and viewing links for the 2026 Demacia Cup Global Invitational.",
        seoKeywords:
          "Demacia Cup 2026,Demacia Cup Global Invitational,League of Legends,LoL esports,LPL,LCK,LEC,LCS,LCP,CBLOL,wuaihot",
      },
      "zh-TW": {
        title: "2026 德瑪西亞盃國際邀請賽",
        description:
          "追蹤2026德瑪西亞盃國際邀請賽12支參賽戰隊、線上瑞士輪、北京線下淘汰賽、總決賽與賽事觀看入口。",
        seoTitle: "2026德瑪西亞盃國際邀請賽 - 參賽戰隊、賽程與直播入口 | 吾愛熱榜",
        seoDescription:
          "查看2026德瑪西亞盃國際邀請賽12支參賽戰隊、10月3日至17日賽程階段、北京線下淘汰賽、總決賽與直播導航。",
        seoKeywords:
          "2026德瑪西亞盃,德盃國際邀請賽,英雄聯盟賽事,德盃賽程,德盃直播,LPL,LCK,LEC,LCS,LCP,CBLOL,吾愛熱榜",
      },
      ja: {
        title: "2026 Demacia Cup Global Invitational",
        description:
          "2026 Demacia Cup Global Invitational の12チーム、オンライン Swiss、北京オフライン決勝トーナメント、決勝と視聴リンクをまとめて確認できます。",
        seoTitle: "2026 Demacia Cup Global Invitational - チーム・日程・配信 | wuaihot",
        seoDescription:
          "10月3日から17日まで行われる2026 Demacia Cup Global Invitationalの参加チーム、大会フェーズ、北京オフライン戦、決勝と配信入口を確認できます。",
        seoKeywords:
          "Demacia Cup 2026,League of Legends,LoL esports,德玛西亚杯,LPL,LCK,LEC,LCS,LCP,CBLOL,wuaihot",
      },
      ko: {
        title: "2026 Demacia Cup Global Invitational",
        description:
          "2026 Demacia Cup Global Invitational의 12개 참가 팀, 온라인 스위스, 베이징 오프라인 녹아웃, 결승과 시청 링크를 확인합니다.",
        seoTitle: "2026 Demacia Cup Global Invitational - 참가 팀·일정·중계 | wuaihot",
        seoDescription:
          "10월 3일부터 17일까지 열리는 2026 Demacia Cup Global Invitational의 참가 팀, 대회 단계, 베이징 오프라인 토너먼트와 결승을 확인합니다.",
        seoKeywords:
          "Demacia Cup 2026,League of Legends,LoL esports,LPL,LCK,LEC,LCS,LCP,CBLOL,wuaihot",
      },
    },
  },
  {
    id: "worlds-2026",
    path: "/event/worlds-2026",
    locales: {
      "zh-CN": {
        title: "2026 英雄联盟全球总决赛（Worlds 2026）",
        description:
          "汇总 Worlds 2026 官方已晋级队伍、赛事阶段、赛程状态与官方动态；具体对阵仅在 LoL Esports 发布后展示。",
        seoTitle: "Worlds 2026 英雄联盟全球总决赛 - 晋级队伍、赛程与官方资讯 | 吾爱热榜",
        seoDescription:
          "查看 2026 英雄联盟全球总决赛 Worlds 2026 已晋级队伍、Play-In、瑞士轮、淘汰赛与总决赛阶段、官方赛程和赛事资讯。",
        seoKeywords:
          "Worlds 2026,英雄联盟全球总决赛,S16全球总决赛,LOL世界赛,Worlds晋级队伍,Worlds赛程,LoL Esports,吾爱热榜",
      },
      en: {
        title: "League of Legends Worlds 2026",
        description:
          "Official qualified teams, event phases, schedule status and Worlds-specific updates for the 2026 League of Legends World Championship.",
        seoTitle: "League of Legends Worlds 2026 - Qualified Teams, Schedule & News | wuaihot",
        seoDescription:
          "Follow qualified teams, Play-In, Swiss, Knockout and Grand Final stages, the official schedule and Worlds-specific news for League of Legends Worlds 2026.",
        seoKeywords:
          "Worlds 2026,League of Legends World Championship,LoL Worlds,qualified teams,Worlds schedule,LoL Esports,wuaihot",
      },
      "zh-TW": {
        title: "2026 英雄聯盟世界大賽（Worlds 2026）",
        description:
          "彙整 Worlds 2026 官方已晉級隊伍、賽事階段、賽程狀態與官方動態；具體對戰僅在 LoL Esports 發布後顯示。",
        seoTitle: "Worlds 2026 英雄聯盟世界大賽 - 晉級隊伍、賽程與官方資訊 | 吾愛熱榜",
        seoDescription:
          "查看 2026 英雄聯盟世界大賽 Worlds 2026 已晉級隊伍、Play-In、瑞士輪、淘汰賽與總決賽階段、官方賽程和賽事資訊。",
        seoKeywords:
          "Worlds 2026,英雄聯盟世界大賽,S16世界大賽,LOL世界賽,Worlds晉級隊伍,Worlds賽程,LoL Esports,吾愛熱榜",
      },
      ja: {
        title: "League of Legends Worlds 2026",
        description:
          "Worlds 2026 の出場確定チーム、大会フェーズ、公式日程の状況、Worlds 関連ニュースをまとめて確認できます。",
        seoTitle: "League of Legends Worlds 2026 - 出場チーム・日程・公式ニュース | wuaihot",
        seoDescription:
          "Worlds 2026 の出場確定チーム、Play-In、Swiss、Knockout、Grand Final、公式日程と大会ニュースを確認できます。",
        seoKeywords:
          "Worlds 2026,League of Legends,LoL Worlds,世界大会,出場チーム,Worlds日程,LoL Esports,wuaihot",
      },
      ko: {
        title: "리그 오브 레전드 월드 챔피언십 2026",
        description:
          "Worlds 2026 공식 진출 팀, 대회 단계, 일정 상태와 Worlds 전용 공식 소식을 한 화면에서 확인합니다.",
        seoTitle: "리그 오브 레전드 Worlds 2026 - 진출 팀·일정·공식 소식 | wuaihot",
        seoDescription:
          "Worlds 2026 진출 팀, Play-In, Swiss, Knockout, Grand Final 단계, 공식 일정과 대회 소식을 확인합니다.",
        seoKeywords:
          "Worlds 2026,리그 오브 레전드 월드 챔피언십,롤드컵,진출 팀,Worlds 일정,LoL Esports,wuaihot",
      },
    },
  },
];

export const CHIGUA_TOPIC_METADATA = {
  "zh-CN": {
    title: "全网娱乐吃瓜雷达",
    description:
      "追踪明星八卦、娱乐圈事件、影视综艺、音乐与网红主播热点，聚合各平台娱乐榜与经核验的综合榜娱乐信号。",
    feedTitle: "实时吃瓜",
    empty: "当前筛选暂无娱乐热点",
    degraded: "部分娱乐数据源暂时不可用，当前仍展示其余来源的最新娱乐热点。",
    seoTitle: "吃瓜热榜 - 明星八卦·娱乐圈热点·影视综热议 | 吾爱热榜",
    seoDescription:
      "实时追踪明星八卦、娱乐圈热门事件、影视剧综艺、音乐与网红主播话题，并以多平台证据识别共同升温的娱乐热点。",
    seoKeywords:
      "吃瓜热榜,明星八卦,娱乐圈热点,明星热搜,影视剧,综艺热搜,娱乐新闻,网红主播,抖音娱乐榜,微博文娱,多平台娱乐热点",
  },
  en: {
    title: "Entertainment Buzz Radar",
    description:
      "Track celebrity gossip, entertainment-industry events, film, TV, variety, music and creator buzz using entertainment-first evidence across major platforms.",
    feedTitle: "Live Entertainment Buzz",
    empty: "No entertainment events match this filter.",
    degraded:
      "Some entertainment sources are temporarily unavailable. Fresh events from the remaining sources are still shown.",
    seoTitle: "Entertainment Buzz - Celebrity Gossip & Showbiz Trends | wuaihot",
    seoDescription:
      "Track celebrity gossip, showbiz, film, TV, variety, music and creator trends with cross-platform evidence.",
    seoKeywords:
      "celebrity gossip,entertainment trends,showbiz,film,TV,variety,music,creators,Douyin,Weibo,wuaihot",
  },
  "zh-TW": {
    title: "全網娛樂吃瓜雷達",
    description:
      "追蹤明星八卦、娛樂圈事件、影視綜藝、音樂與網紅主播熱點，彙整各平台娛樂榜與經核驗的綜合榜娛樂訊號。",
    feedTitle: "即時吃瓜",
    empty: "目前篩選沒有娛樂熱點",
    degraded: "部分娛樂資料來源暫時無法使用，目前仍顯示其他來源的最新娛樂熱點。",
    seoTitle: "吃瓜熱榜 - 明星八卦與娛樂圈熱門話題 | 吾愛熱榜",
    seoDescription:
      "追蹤明星八卦、娛樂圈事件、影視綜藝、音樂與網紅主播熱門話題，並以多平台證據聚合同一娛樂事件。",
    seoKeywords:
      "吃瓜熱榜,明星八卦,娛樂圈,明星熱搜,影視劇,綜藝,音樂,網紅主播,多平台娛樂熱點,吾愛熱榜",
  },
  ja: {
    title: "エンタメ話題レーダー",
    description:
      "芸能ゴシップ、芸能界、映画・ドラマ、バラエティ、音楽、配信者の話題を主要プラットフォームのエンタメ情報から追跡します。",
    feedTitle: "リアルタイムエンタメ",
    empty: "条件に一致する話題はありません",
    degraded:
      "一部のエンタメ情報源が一時利用できません。利用可能な情報源の最新話題を表示しています。",
    seoTitle: "話題レーダー - 中国主要プラットフォームのトレンド | wuaihot",
    seoDescription:
      "中国主要プラットフォームのトレンドを横断集約し、複数サービスで同時に盛り上がる出来事を追跡します。",
    seoKeywords:
      "トレンド,話題,Weibo,Zhihu,Douyin,Baidu,Bilibili,中国SNS,wuaihot",
  },
  ko: {
    title: "엔터테인먼트 화제 레이더",
    description:
      "연예 가십, 연예계 사건, 영화·드라마, 예능, 음악, 크리에이터 이슈를 주요 플랫폼의 엔터테인먼트 신호로 추적합니다.",
    feedTitle: "실시간 엔터테인먼트",
    empty: "현재 조건에 맞는 화제가 없습니다",
    degraded:
      "일부 엔터테인먼트 출처를 일시적으로 사용할 수 없습니다. 나머지 출처의 최신 이슈를 표시합니다.",
    seoTitle: "화제 레이더 - 중국 주요 플랫폼 실시간 트렌드 | wuaihot",
    seoDescription:
      "중국 주요 플랫폼의 인기 주제를 묶어 여러 서비스에서 동시에 상승하는 사건을 추적합니다.",
    seoKeywords:
      "실시간 화제,트렌드,Weibo,Zhihu,Douyin,Baidu,Bilibili,중국 SNS,wuaihot",
  },
};

export const AI_QUOTA_RADAR_METADATA = {
  "zh-CN": {
    eyebrow: "四大 AI 订阅额度重置与配额监控",
    title: "AI 额度重置雷达",
    description:
      "实时聚合 Antigravity、ChatGPT (Codex)、Claude 与 xAI Grok 官方公告、Status 状态、linux.do 社区实测、5h/周度计算器、24h/48h 重置概率估算、模型池规则及 HTTP MCP / Webhook 推送。",
    open: "进入额度雷达 & 开启通知",
    seoTitle: "AI 额度重置雷达 - Antigravity、ChatGPT Codex、Claude 与 Grok 重置监控 | 吾爱热榜",
    seoDescription:
      "监控 Google Antigravity、ChatGPT Codex、Anthropic Claude 与 xAI Grok 全员重置与官方重置卡，提供 5h/每周计算器、模型池规则、24h/48h 概率参考与 MCP / RSS / Webhook 订阅。",
    seoKeywords:
      "AI额度重置,Antigravity额度重置,ChatGPT额度重置,Codex额度重置,Claude额度重置,Grok额度重置,5小时额度计算器,AI Quota MCP,吾爱热榜",
  },
  en: {
    eyebrow: "4-Vendor AI Quota Reset & Telemetry Monitor",
    title: "AI Quota Reset Radar",
    description:
      "Real-time quota reset tracking across Antigravity, ChatGPT Codex, Claude, and xAI Grok with 5h/weekly calculators, 24h/48h empirical odds, model pools, HTTP MCP & webhook alerts.",
    open: "Open Quota Radar & Alerts",
    seoTitle: "AI Quota Reset Radar - Antigravity, ChatGPT Codex, Claude & Grok Monitor | wuaihot",
    seoDescription:
      "Track global quota resets, banked reset cards, promo credits, 5h recovery & weekly calculators, empirical 24h/48h forecast and HTTP MCP across Antigravity, ChatGPT Codex, Claude and Grok.",
    seoKeywords:
      "AI quota reset,Antigravity quota reset,ChatGPT Codex quota reset,Claude usage limit reset,Grok quota reset,5h quota calculator,MCP reset monitor,wuaihot",
  },
  "zh-TW": {
    eyebrow: "四大 AI 訂閱額度重置與配額監控",
    title: "AI 額度重置雷達",
    description:
      "即時彙整 Antigravity、ChatGPT (Codex)、Claude 與 xAI Grok 官方公告、社群實測、5h/每週計算器、24h/48h 重置機率參考、模型池規則與 HTTP MCP / Webhook 推播。",
    open: "前往額度雷達與訂閱",
    seoTitle: "AI 額度重置雷達 - Antigravity、ChatGPT Codex、Claude 與 Grok 監控 | 吾愛熱榜",
    seoDescription:
      "追蹤 Google Antigravity、ChatGPT Codex、Anthropic Claude 與 xAI Grok 額度重置與重置卡，內建 5h/每週配額計算器、模型池拆解與 HTTP MCP / RSS / Webhook。",
    seoKeywords:
      "AI額度重置,Antigravity額度重置,ChatGPT額度重置,Codex額度重置,Claude額度重置,Grok額度重置,吾愛熱榜",
  },
  ja: {
    eyebrow: "4大 AI サブスク クォータリセット監視",
    title: "AI クォータリセットレーダー",
    description:
      "Antigravity・ChatGPT Codex・Claude・xAI Grok の公式リセット発表、5時間/週間計算機、24h/48h 統計予測、モデルプール表、認証不要 HTTP MCP & Webhook を提供。",
    open: "レーダーと通知設定を開く",
    seoTitle: "AI クォータリセットレーダー - Antigravity / Codex / Claude / Grok 監視 | wuaihot",
    seoDescription:
      "Antigravity、ChatGPT Codex、Claude、xAI Grok の全体リセット・リセット券・プロモ特典と 5h/週次計算機・HTTP MCP を一括監視。",
    seoKeywords:
      "AIクォータリセット,Antigravity,Codex,ChatGPT,Claude,Grok,利用制限リセット通知,wuaihot",
  },
  ko: {
    eyebrow: "4대 AI 구독 할당량 초기화 모니터",
    title: "AI 할당량 초기화 레이더",
    description:
      "Antigravity, ChatGPT Codex, Claude, xAI Grok 공식 초기화 공지, 5시간/주간 계산기, 24h/48h 경험적 확률, 모델 풀 규칙 및 무인증 HTTP MCP / Webhook 알림을 제공합니다.",
    open: "레이더 및 알림 열기",
    seoTitle: "AI 할당량 초기화 레이더 - Antigravity / Codex / Claude / Grok 모니터 | wuaihot",
    seoDescription:
      "Google Antigravity, ChatGPT Codex, Anthropic Claude, xAI Grok의 전체 초기화·예약 카드·5시간/주간 계산기 및 HTTP MCP를 실시간 확인하세요.",
    seoKeywords:
      "AI 할당량 초기화,Antigravity,Codex,ChatGPT,Claude,Grok,사용량 제한 초기화 알림,wuaihot",
  },
};

export const AI_QUOTA_VENDOR_METADATA = {
  antigravity: {
    id: "antigravity",
    slug: "antigravity",
    name: "Antigravity",
    "zh-CN": {
      title: "Google Antigravity 额度重置监控",
      seoTitle: "Antigravity 额度重置监控 - Gemini 4 模型池、5h/周限规则与实时雷达 | 吾爱热榜",
      seoDescription: "实时追踪 Google Antigravity (@_mohansolo) Gemini 额度全员重置、Gemini 4 Carbon/Hydrogen/Neon/Argon 模型池配额隔离与 PT 00:00 RPD 刷新规律。",
      seoKeywords: "Antigravity额度重置,Gemini额度重置,反重力额度重置,_mohansolo,Gemini模型池,吾爱热榜",
    },
    en: {
      title: "Google Antigravity Quota Reset Monitor",
      seoTitle: "Antigravity Quota Reset Monitor - Gemini Pool Rules & Live Tracker | wuaihot",
      seoDescription: "Track Google Antigravity (@_mohansolo) Gemini quota resets, shared vs third-party model pools, 5h/weekly limits and linux.do community verification.",
      seoKeywords: "Antigravity quota reset,Gemini quota reset,_mohansolo,Antigravity rate limit,wuaihot",
    },
    "zh-TW": {
      title: "Google Antigravity 額度重置監控",
      seoTitle: "Antigravity 額度重置監控 - Gemini 模型池規則與即時雷達 | 吾愛熱榜",
      seoDescription: "即時追蹤 Google Antigravity (@_mohansolo) Gemini 額度全員重置、共用/獨立模型池配額規則與社群實測。",
      seoKeywords: "Antigravity額度重置,Gemini額度重置,_mohansolo,吾愛熱榜",
    },
    ja: {
      title: "Google Antigravity クォータ監視",
      seoTitle: "Antigravity クォータリセット監視 - Gemini モデル枠と最新情報 | wuaihot",
      seoDescription: "Google Antigravity (@_mohansolo) の Gemini クォータリセット発表、5時間/週次ルール、モデルプール境界をリアルタイム追跡。",
      seoKeywords: "Antigravity,Gemini クォータリセット,_mohansolo,wuaihot",
    },
    ko: {
      title: "Google Antigravity 할당량 모니터",
      seoTitle: "Antigravity 할당량 초기화 모니터 - Gemini 풀 규칙 및 실시간 추적 | wuaihot",
      seoDescription: "Google Antigravity (@_mohansolo) Gemini 할당량 초기화 공지, 공유/독립 모델 풀 규칙 및 커뮤니티 실측을 확인하세요.",
      seoKeywords: "Antigravity 할당량 초기화,Gemini 할당량,_mohansolo,wuaihot",
    },
  },
  chatgpt: {
    id: "openai",
    slug: "chatgpt",
    name: "ChatGPT",
    "zh-CN": {
      title: "ChatGPT / Codex 额度重置监控",
      seoTitle: "ChatGPT / Codex 额度重置监控 - Plus/Pro 重置卡、5h 计算与雷达 | 吾爱热榜",
      seoDescription: "追踪 @thsottiaux / Codex 与 ChatGPT 全员重置、官方重置卡（Banked Reset）、Pro 100/200/500 无 5h 限制规则、24h/48h 重置概率及 linux.do 实测。",
      seoKeywords: "ChatGPT额度重置,Codex额度重置,Codex重置卡,thsottiaux,GPT-6.2额度,吾爱热榜",
    },
    en: {
      title: "ChatGPT / Codex Quota Reset Monitor",
      seoTitle: "ChatGPT / Codex Quota Reset Monitor - Banked Cards & 24h Forecast | wuaihot",
      seoDescription: "Track OpenAI Codex & ChatGPT global resets, banked reset cards (@thsottiaux), Pro 100/200/500 tier limits, and 24h/48h empirical reset odds.",
      seoKeywords: "ChatGPT quota reset,Codex quota reset,Codex banked reset,thsottiaux,wuaihot",
    },
    "zh-TW": {
      title: "ChatGPT / Codex 額度重置監控",
      seoTitle: "ChatGPT / Codex 額度重置監控 - 重置卡與 24h 機率預測 | 吾愛熱榜",
      seoDescription: "追蹤 @thsottiaux / Codex 與 ChatGPT 全員重置、官方重置卡、Pro 100/200/500 方案限制與社群實測。",
      seoKeywords: "ChatGPT額度重置,Codex額度重置,thsottiaux,吾愛熱榜",
    },
    ja: {
      title: "ChatGPT / Codex クォータ監視",
      seoTitle: "ChatGPT / Codex クォータリセット監視 - リセットカード＆予測 | wuaihot",
      seoDescription: "OpenAI Codex / ChatGPT (@thsottiaux) の全体リセット、Banked Reset カード、Pro 上限仕様、24h/48h 統計確率をリアルタイム追跡。",
      seoKeywords: "ChatGPT,Codex クォータリセット,thsottiaux,wuaihot",
    },
    ko: {
      title: "ChatGPT / Codex 할당량 모니터",
      seoTitle: "ChatGPT / Codex 할당량 초기화 모니터 - 예약 카드 및 확률 예측 | wuaihot",
      seoDescription: "OpenAI Codex / ChatGPT (@thsottiaux) 전체 초기화, Banked Reset 카드, Pro 요금제 한도 및 24h/48h 예측을 추적합니다.",
      seoKeywords: "ChatGPT 할당량 초기화,Codex 초기화,thsottiaux,wuaihot",
    },
  },
  claude: {
    id: "claude",
    slug: "claude",
    name: "Claude",
    "zh-CN": {
      title: "Claude / Claude Code 额度重置监控",
      seoTitle: "Claude / Claude Code 额度重置监控 - 重置卡到期、Duet 补贴与 5h 计算器 | 吾爱热榜",
      seoDescription: "实时监测 @ClaudeDevs / Claude Code 重置卡到期倒计时（clau.de/reset）、Claude Duet 限时补贴、固定周上限规则与 5 小时滚动窗口计算器。",
      seoKeywords: "Claude额度重置,Claude Code重置卡,ClaudeDevs,clau.de/reset,Duet推广额度,吾爱热榜",
    },
    en: {
      title: "Claude / Claude Code Quota Reset Monitor",
      seoTitle: "Claude / Claude Code Quota Reset Monitor - Reset Cards, Promo Credits & 5h Tool | wuaihot",
      seoDescription: "Track @ClaudeDevs reset cards (clau.de/reset) & expiry countdowns, Duet promo credits, 5h session vs fixed weekly anchor, and linux.do corroboration.",
      seoKeywords: "Claude quota reset,Claude Code reset card,ClaudeDevs,Claude 5 hour limit calculator,wuaihot",
    },
    "zh-TW": {
      title: "Claude / Claude Code 額度重置監控",
      seoTitle: "Claude / Claude Code 額度重置監控 - 重置卡到期與 5h 計算器 | 吾愛熱榜",
      seoDescription: "即時監測 @ClaudeDevs / Claude Code 重置卡到期倒數（clau.de/reset）、Duet 補貼、固定週上限規則與 5h 視窗計算器。",
      seoKeywords: "Claude額度重置,Claude Code重置卡,ClaudeDevs,吾愛熱榜",
    },
    ja: {
      title: "Claude / Claude Code クォータ監視",
      seoTitle: "Claude / Claude Code クォータリセット監視 - 特典＆5時間計算機 | wuaihot",
      seoDescription: "@ClaudeDevs のリセットカード有効期限（clau.de/reset）、Duet クレジット特典、5h/固定週上限とリアルタイム監視を提供。",
      seoKeywords: "Claude クォータリセット,Claude Code,ClaudeDevs,wuaihot",
    },
    ko: {
      title: "Claude / Claude Code 할당량 모니터",
      seoTitle: "Claude / Claude Code 할당량 초기화 모니터 - 리셋 카드 & 5시간 계산기 | wuaihot",
      seoDescription: "@ClaudeDevs 리셋 카드 만료 카운트다운(clau.de/reset), Duet 프로모션, 5시간/고정 주간 규칙 및 커뮤니티 실측을 확인하세요.",
      seoKeywords: "Claude 할당량 초기화,Claude Code,ClaudeDevs,wuaihot",
    },
  },
  grok: {
    id: "grok",
    slug: "grok",
    name: "Grok",
    "zh-CN": {
      title: "xAI Grok / Grok Bot 额度重置监控",
      seoTitle: "Grok / Grok Bot 额度重置监控 - SuperGrok 配额池、Reset Token 与雷达 | 吾爱热榜",
      seoDescription: "实时追踪 @grok / @bot / @elonmusk / @SpaceXSI 官方用量重置与 Reset Token 动态，拆解 SuperGrok 与 Grok Bot 独立配额池并联合 linux.do #grok 实测。",
      seoKeywords: "Grok额度重置,Grok Bot额度,SuperGrok限额,xAI重置监控,elonmusk,吾爱热榜",
    },
    en: {
      title: "xAI Grok / Grok Bot Quota Reset Monitor",
      seoTitle: "Grok / Grok Bot Quota Reset Monitor - SuperGrok Pools & Live Radar | wuaihot",
      seoDescription: "Monitor @grok, @bot, @elonmusk & @SpaceXSI official quota resets and reset tokens, SuperGrok vs Grok Bot pool isolation, and linux.do #grok signals.",
      seoKeywords: "Grok quota reset,Grok Bot limits,SuperGrok quota,xAI reset tracker,wuaihot",
    },
    "zh-TW": {
      title: "xAI Grok / Grok Bot 額度重置監控",
      seoTitle: "Grok / Grok Bot 額度重置監控 - SuperGrok 配額池與即時雷達 | 吾愛熱榜",
      seoDescription: "即時追蹤 @grok / @bot / @elonmusk / @SpaceXSI 官方用量重置與 Reset Token 動態，拆解 SuperGrok 與 Grok Bot 獨立配額池。",
      seoKeywords: "Grok額度重置,Grok Bot額度,SuperGrok限額,吾愛熱榜",
    },
    ja: {
      title: "xAI Grok / Grok Bot クォータ監視",
      seoTitle: "Grok / Grok Bot クォータリセット監視 - SuperGrok 枠仕様と速報 | wuaihot",
      seoDescription: "@grok・@bot・@elonmusk・@SpaceXSI の公式リセット発表と Reset Token 配布、SuperGrok と Grok Bot の独立プール仕様を追跡。",
      seoKeywords: "Grok クォータリセット,Grok Bot,SuperGrok,wuaihot",
    },
    ko: {
      title: "xAI Grok / Grok Bot 할당량 모니터",
      seoTitle: "Grok / Grok Bot 할당량 초기화 모니터 - SuperGrok 풀 & 실시간 레이더 | wuaihot",
      seoDescription: "@grok, @bot, @elonmusk, @SpaceXSI 공식 초기화 및 Reset Token 소식과 SuperGrok / Grok Bot 독립 풀 규칙을 확인하세요.",
      seoKeywords: "Grok 할당량 초기화,Grok Bot,SuperGrok,wuaihot",
    },
  },
};

export const GTA6_RADAR_METADATA = {
  "zh-CN": {
    eyebrow: "游戏领域专题 · 全网实况追踪",
    title: "GTA 6 专题",
    seoTitle: "GTA 6 专题 - PC移植进展、高帧率解锁、攻略地图与热议聚合 | 吾爱热榜",
    seoDescription: "实时追踪《GTA 6》（侠盗猎车手6）主机发售补丁（1.003.000）、PC非官方移植与Take-Two DMCA动态、ClickFix木马鉴伪、Veyra插帧/越狱解帧实测、100%奖杯攻略与7大互动地图导航。",
    seoKeywords: "GTA 6,GTA6 PC版,GTA 6 60帧解锁,GTA 6攻略,GTA 6互动地图,Veyra插帧,ScarlettPort,吾爱热榜",
  },
  en: {
    eyebrow: "Games Cluster · Real-Time Intelligence Hub",
    title: "GTA 6 Hub",
    seoTitle: "GTA 6 Hub - PC Port Status, 60 FPS Unlocks, Guides & Interactive Maps | wuaihot",
    seoDescription: "Track GTA VI console patch notes (1.003.000), unofficial PC port & DMCA reality checks, ClickFix scam triage, Veyra capture frame-gen vs PS5 unlock risks, 100% completion checklist & 7 Leonida interactive maps.",
    seoKeywords: "GTA 6,GTA VI PC port,GTA 6 60fps unlock,GTA 6 guides,GTA 6 interactive map,Veyra GTA 6,wuaihot",
  },
  "zh-TW": {
    eyebrow: "遊戲領域專題 · 全網實況追蹤",
    title: "GTA 6 專題",
    seoTitle: "GTA 6 專題 - PC移植進展、高幀率解鎖、攻略地圖與熱議彙整 | 吾愛熱榜",
    seoDescription: "即時追蹤《GTA 6》（俠盜獵車手6）主機更新補丁、PC民間移植與DMCA現況、假包木馬鑑偽、Veyra補幀/越獄解幀、100%獎盃清單與雷奧奈達互動地圖。",
    seoKeywords: "GTA 6,GTA6 PC版,GTA 6 60幀,GTA 6攻略,GTA 6互動地圖,吾愛熱榜",
  },
  ja: {
    eyebrow: "ゲーム特設 · リアルタイム監視",
    title: "GTA 6 特集",
    seoTitle: "GTA 6 特集 - PC版移植状況・60fps化・100%攻略・インタラクティブマップ | wuaihot",
    seoDescription: "GTA VI 公式パッチ（1.003.000）、PC移植とDMCA経緯、ClickFix詐欺診断、Veyra外部補間、100%達成チェックリスト、7大マップ比較を集約。",
    seoKeywords: "GTA 6,GTA6 PC版,GTA 6 60fps,GTA 6 攻略,GTA 6 マップ,wuaihot",
  },
  ko: {
    eyebrow: "게임 섹션 · 실시간 통합 모니터",
    title: "GTA 6 허브",
    seoTitle: "GTA 6 허브 - PC 이식·60fps 해금·공략·인터랙티브 지도 | wuaihot",
    seoDescription: "GTA VI 공식 패치(1.003.000), 비공식 PC 이식 및 DMCA 현황, 피싱 진단, Veyra 외부 보간, 100% 트로피 체크리스트 및 7대 지도 비교.",
    seoKeywords: "GTA 6,GTA6 PC판,GTA 6 60fps,GTA 6 공략,GTA 6 지도,wuaihot",
  },
};

export const GTA6_SUBROUTE_METADATA = {
  "pc-port": {
    slug: "pc-port",
    "zh-CN": {
      title: "PC 移植与配置",
      seoTitle: "GTA 6 PC移植版最新进展、硬件配置估算与假包木马防骗指南 | 吾爱热榜",
      seoDescription: "客观追踪《GTA 6》官方 PC 发售传闻（2027 Q1）、ScarlettPort/PortWatch VI/Project Leonida 3,007 仓 DMCA 实况，内置 ClickFix 钓鱼自检器与 1080p/2K/4K 配置门槛估算。",
      seoKeywords: "GTA 6 PC版,GTA6 PC移植,ScarlettPort,PortWatch VI,Project Leonida DMCA,GTA6配置要求,吾爱热榜",
    },
    en: {
      title: "PC Port & Specs",
      seoTitle: "GTA 6 PC Port Tracker - Release Window, Recompilation & ClickFix Safety Check | wuaihot",
      seoDescription: "Separate GTA 6 PC port reality from ClickFix malware traps: official Q1 2027 outlook, ScarlettPort & Take-Two 3,007-repo DMCA archive, plus PC spec estimator.",
      seoKeywords: "GTA 6 PC port,GTA 6 PC release date,ScarlettPort,PortWatch VI,GTA 6 PC specs,wuaihot",
    },
    "zh-TW": {
      title: "PC 移植與配備",
      seoTitle: "GTA 6 PC移植進展、硬體配備估算與假包防騙指南 | 吾愛熱榜",
      seoDescription: "追蹤 GTA 6 官方 PC 傳聞與民間轉譯/DMCA 現況，附帶 ClickFix 釣魚風險自檢與 PC 配備門檻參考。",
      seoKeywords: "GTA 6 PC版,GTA6 PC移植,GTA6配備,吾愛熱榜",
    },
    ja: {
      title: "PC版移植・動作環境",
      seoTitle: "GTA 6 PC版移植状況・DMCA経緯・偽ファイル診断＆推奨スペック目安 | wuaihot",
      seoDescription: "GTA VI 公式PC版の最新展望、ScarlettPort・DMCA 3,007件削除経緯、ClickFix詐欺判定、解像度別PCスペック目安を整理。",
      seoKeywords: "GTA 6 PC版,GTA 6 スペック,ScarlettPort,wuaihot",
    },
    ko: {
      title: "PC 이식·사양 예측",
      seoTitle: "GTA 6 PC 이식 현황·DMCA 사례·악성 파일 자가진단 및 예상 사양 | wuaihot",
      seoDescription: "GTA VI 공식 PC 일정 전망, ScarlettPort/DMCA 3,007건 삭제 경위, ClickFix 피싱 자가진단과 해상도별 PC 사양 추정.",
      seoKeywords: "GTA 6 PC판,GTA 6 사양,ScarlettPort,wuaihot",
    },
  },
  "fps-unlock": {
    slug: "fps-unlock",
    "zh-CN": {
      title: "高帧率解锁",
      seoTitle: "GTA 6 高帧率解锁与主机性能实测 - PS5 Pro/XSX 对比与 Veyra 60帧方案 | 吾爱热榜",
      seoDescription: "对比 Digital Foundry 四主机 30fps 实测、11/30 已封堵 Xbox Quick Resume 漏洞，拆解 Veyra 采集卡合法插帧与 ps5-fpsunlocker-gta6 越狱方案风险。",
      seoKeywords: "GTA 6 60帧,GTA6帧率解锁,ps5-fpsunlocker-gta6,Veyra插帧,PS5 Pro帧数,Digital Foundry,吾爱热榜",
    },
    en: {
      title: "FPS Unlock & Perf",
      seoTitle: "GTA 6 60 FPS Unlock Methods & Digital Foundry Console Benchmarks | wuaihot",
      seoDescription: "Compare PS5 Pro, Xbox Series X, base PS5 & Series S performance, patched Xbox Quick Resume exploit, Veyra capture frame-gen, and ps5-fpsunlocker-gta6 risks.",
      seoKeywords: "GTA 6 60fps,GTA 6 FPS unlock,Veyra GTA 6,ps5-fpsunlocker-gta6,GTA 6 PS5 Pro,wuaihot",
    },
    "zh-TW": {
      title: "高幀率解鎖",
      seoTitle: "GTA 6 高幀率解鎖與主機性能實測 - Veyra 補幀與越獄補丁對比 | 吾愛熱榜",
      seoDescription: "橫向對比 PS5 Pro/XSX 實測表現、已封堵 Xbox Quick Resume 漏洞，整理 Veyra 擷取卡補幀與越獄解鎖風險。",
      seoKeywords: "GTA 6 60幀,GTA6幀率,Veyra,PS5 Pro,吾愛熱榜",
    },
    ja: {
      title: "高FPS・性能検証",
      seoTitle: "GTA 6 60fps化手法とコンソール性能比較 - Veyra補間・脱獄パッチ解析 | wuaihot",
      seoDescription: "Digital Foundry の PS5 Pro / Xbox Series X 比較、修正済み Quick Resume バグ、Veyra 外部フレーム補間と脱獄パッチの比較。",
      seoKeywords: "GTA 6 60fps,Veyra,PS5 Pro GTA 6,wuaihot",
    },
    ko: {
      title: "고프레임·성능 분석",
      seoTitle: "GTA 6 60fps 해금 방법 및 콘솔 성능 비교 - Veyra 보간·탈옥 패치 | wuaihot",
      seoDescription: "PS5 Pro·XSX 프레임 비교, 패치된 Quick Resume 우회, Veyra 외부 보간과 ps5-fpsunlocker-gta6 리스크 정리.",
      seoKeywords: "GTA 6 60fps,Veyra,PS5 Pro GTA 6,wuaihot",
    },
  },
  topics: {
    slug: "topics",
    "zh-CN": {
      title: "全网热门话题",
      seoTitle: "GTA 6 全网热门话题实时榜 - NGA、B站、贴吧、游研社与 GitHub 聚合 | 吾爱热榜",
      seoDescription: "实时聚合 NGA、游研社、GameRes、Eurogamer、Bilibili、百度贴吧、知乎与 GitHub 社区中的《GTA 6》最新热议话题、技术评测与辟谣讨论。",
      seoKeywords: "GTA 6热点,GTA6热搜,NGA GTA6,GTA6贴吧,GTA6 B站,游研社 GTA6,吾爱热榜",
    },
    en: {
      title: "Hot Topics",
      seoTitle: "GTA 6 Trending Topics Live Feed - Forums, Tech Press & GitHub Signals | wuaihot",
      seoDescription: "Real-time feed aggregating GTA VI trending threads, PC/FPS discussions, guides & safety alerts from gaming communities and GitHub.",
      seoKeywords: "GTA 6 trending,GTA 6 news feed,GTA 6 forum buzz,wuaihot",
    },
    "zh-TW": {
      title: "全網熱門話題",
      seoTitle: "GTA 6 全網熱門話題即時榜 - 多平台討論彙整 | 吾愛熱榜",
      seoDescription: "即時彙整 NGA、游研社、Eurogamer、B站、貼吧、知乎與 GitHub 的 GTA 6 熱門話題與技術討論。",
      seoKeywords: "GTA 6熱議,GTA6話題,吾愛熱榜",
    },
    ja: {
      title: "話題トピック",
      seoTitle: "GTA 6 最新トレンド・リアルタイム話題フィード | wuaihot",
      seoDescription: "主要ゲームメディア・コミュニティ・GitHub から GTA 6 に関する最新トピックと技術議論をリアルタイム集約。",
      seoKeywords: "GTA 6 トレンド,GTA 6 話題,wuaihot",
    },
    ko: {
      title: "실시간 화제",
      seoTitle: "GTA 6 실시간 화제 토픽 및 커뮤니티 피드 | wuaihot",
      seoDescription: "게임 웹진·커뮤니티·GitHub에서 GTA 6 관련 최신 토론과 기술 소식을 실시간 집계합니다.",
      seoKeywords: "GTA 6 화제,GTA 6 커뮤니티,wuaihot",
    },
  },
  guides: {
    slug: "guides",
    "zh-CN": {
      title: "攻略与奖杯",
      seoTitle: "GTA 6 攻略与全奖杯指南 - 100%清单、无任务重玩避坑、作弊码与补丁日志 | 吾爱热榜",
      seoDescription: "内置可保存本地进度的 GTA 6 100% 完成度（55 奖杯 / WAiNK 200车 / 野生动物图鉴）清单、无任务重玩存档提醒、手机作弊码规则及 1.003.000 补丁日志。",
      seoKeywords: "GTA 6攻略,GTA 6白金奖杯,GTA 6 100%完成度,GTA 6作弊码,Tenebrae Lux灯塔,GTA6补丁日志,吾爱热榜",
    },
    en: {
      title: "Guides & Cheats",
      seoTitle: "GTA 6 Guides, 100% Completion Checklist, Trophy Roadmap & Phone Cheats | wuaihot",
      seoDescription: "Interactive local-saved 100% completion checklist (200 WAiNK vehicles, 100 wildlife, Bret hunting), no-mission-replay save guide, smartphone cheat rules & patch notes.",
      seoKeywords: "GTA 6 walkthrough,GTA 6 trophy guide,GTA 6 100% checklist,GTA 6 cheats,A Long Road,wuaihot",
    },
    "zh-TW": {
      title: "攻略與獎盃",
      seoTitle: "GTA 6 攻略與全獎盃指南 - 100% 清單、手機作弊碼與補丁日誌 | 吾愛熱榜",
      seoDescription: "支援瀏覽器本地存檔的 GTA 6 100% 完成度清單、無任務重玩存檔提醒、作弊碼停用獎盃警示與官方補丁紀錄。",
      seoKeywords: "GTA 6攻略,GTA 6獎盃,GTA 6作弊碼,吾愛熱榜",
    },
    ja: {
      title: "攻略・トロフィー",
      seoTitle: "GTA 6 攻略ガイド・100%チェックリスト・スマホチート＆パッチ履歴 | wuaihot",
      seoDescription: "全55トロフィー要件（WAiNK車両・野生動物・灯台謎解き）、ミッションリプレイ非対応の注意点、チート制限とアップデート記録を掲載。",
      seoKeywords: "GTA 6 攻略,GTA 6 トロフィー,GTA 6 チート,wuaihot",
    },
    ko: {
      title: "공략·트로피",
      seoTitle: "GTA 6 공략·100% 체크리스트·스마트폰 치트 및 패치 노트 | wuaihot",
      seoDescription: "55개 트로피·WAiNK 200대·야생동물 100종 체크리스트, 미션 재시작 불가 저장 팁, 치트 제한 및 패치 기록 제공.",
      seoKeywords: "GTA 6 공략,GTA 6 트로피,GTA 6 치트,wuaihot",
    },
  },
  directory: {
    slug: "directory",
    "zh-CN": {
      title: "常用网址导航",
      seoTitle: "GTA 6 常用网址导航与 7 大互动地图推荐 - MapGenie/JeanRopke/官方入口 | 吾爱热榜",
      seoDescription: "严选 Rockstar 官网与 Support 补丁页、MapGenie / JeanRopke / GTABase / Fandom / Fextralife / GTA6Map / Shackmaps 七大雷奥奈达互动地图对比及权威攻略社区。",
      seoKeywords: "GTA 6互动地图,GTA 6地图,MapGenie GTA6,JeanRopke GTAVI,GTA6官网,PowerPyx,吾爱热榜",
    },
    en: {
      title: "Directory & Maps",
      seoTitle: "GTA 6 Interactive Maps & Verified Directory - MapGenie, JeanRopke & Official Links | wuaihot",
      seoDescription: "Side-by-side comparison of 7 Leonida interactive maps (MapGenie, JeanRopke, GTABase, Fandom, Fextralife, GTA6Map.io, Shackmaps), official Rockstar links & wikis.",
      seoKeywords: "GTA 6 interactive map,Leonida map,MapGenie GTA 6,JeanRopke GTA 6,GTABase,wuaihot",
    },
    "zh-TW": {
      title: "常用網址導航",
      seoTitle: "GTA 6 常用網址導航與 7 大互動地圖比較 | 吾愛熱榜",
      seoDescription: "彙整 Rockstar 官方支援頁面、7 大雷奧奈達互動全收集地圖橫向比較、PowerPyx 與中文玩家社群安全直達。",
      seoKeywords: "GTA 6互動地圖,MapGenie,JeanRopke,吾愛熱榜",
    },
    ja: {
      title: "マップ・リンク集",
      seoTitle: "GTA 6 インタラクティブマップ7選＆公式リンク集 | wuaihot",
      seoDescription: "MapGenie・JeanRopke・GTABase などの収集マップ比較、Rockstar 公式サポート、攻略Wiki・検証コミュニティへのリンク集。",
      seoKeywords: "GTA 6 マップ,MapGenie,JeanRopke,wuaihot",
    },
    ko: {
      title: "지도·링크 모음",
      seoTitle: "GTA 6 7대 인터랙티브 지도 비교 및 공식 사이트 모음 | wuaihot",
      seoDescription: "MapGenie, JeanRopke, GTABase 등 레오니다 수집 지도 비교와 Rockstar 공식·공략 위키·커뮤니티 안전 링크를 제공합니다.",
      seoKeywords: "GTA 6 지도,MapGenie,JeanRopke,wuaihot",
    },
  },
};
