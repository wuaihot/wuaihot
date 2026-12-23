// Asian Games historical medal snapshots: official OCA FINAL standings, top ten only.
// They are not current 2026 live results and must never replace the Event Overview API.
// Hangzhou retained its 2022 edition name even though the Games took place in 2023.
// Fallback NOC names from official OCA English rankings. The shared Aichi resolver
// continues to localize known names to Simplified Chinese where supported.
const NOC_NAMES = Object.freeze({
  CHN: "People's Republic of China", JPN: "Japan", KOR: "Republic of Korea",
  IND: "India", UZB: "Uzbekistan", TPE: "Chinese Taipei",
  IRI: "Islamic Republic of Iran", THA: "Thailand", BRN: "Bahrain",
  PRK: "Democratic People's Republic of Korea", INA: "Indonesia",
  KAZ: "Kazakhstan", QAT: "Qatar",
});
const topTen = (teams) => Object.freeze(teams.map(([noc, gold, silver, bronze], index) =>
  Object.freeze({ noc, name: NOC_NAMES[noc] || noc, rank: index + 1, gold, silver, bronze, total: gold + silver + bronze }),
));

export const ASIAN_GAMES_MEDAL_HISTORY = Object.freeze([
  Object.freeze({
    id: "hangzhou-2022",
    editionYear: 2022,
    heldYear: 2023,
    labels: { "zh-CN": "杭州 2022", "zh-TW": "杭州 2022", en: "Hangzhou 2022", ja: "杭州 2022", ko: "항저우 2022" },
    sourceUrl: "https://oca.asia/games/2-hangzhou-2023.html",
    standings: topTen([
      ["CHN", 201, 111, 71], ["JPN", 52, 67, 69], ["KOR", 42, 59, 89],
      ["IND", 28, 38, 41], ["UZB", 22, 18, 31], ["TPE", 19, 20, 28],
      ["IRI", 13, 21, 20], ["THA", 12, 14, 32], ["BRN", 12, 3, 5],
      ["PRK", 11, 18, 10],
    ]),
  }),
  Object.freeze({
    id: "jakarta-2018",
    editionYear: 2018,
    heldYear: 2018,
    labels: { "zh-CN": "雅加达 2018", "zh-TW": "雅加達 2018", en: "Jakarta 2018", ja: "ジャカルタ 2018", ko: "자카르타 2018" },
    sourceUrl: "https://oca.asia/games/5-jakarta-palembang-2018.html",
    standings: topTen([
      ["CHN", 132, 92, 65], ["JPN", 75, 56, 74], ["KOR", 49, 58, 70],
      ["INA", 31, 24, 43], ["UZB", 21, 24, 25], ["IRI", 20, 20, 22],
      ["TPE", 17, 19, 31], ["IND", 15, 24, 30], ["KAZ", 15, 17, 44],
      ["PRK", 12, 12, 13],
    ]),
  }),
  Object.freeze({
    id: "incheon-2014",
    editionYear: 2014,
    heldYear: 2014,
    labels: { "zh-CN": "仁川 2014", "zh-TW": "仁川 2014", en: "Incheon 2014", ja: "仁川 2014", ko: "인천 2014" },
    sourceUrl: "https://oca.asia/games/84-incheon-2014.html",
    standings: topTen([
      ["CHN", 151, 109, 85], ["KOR", 79, 70, 79], ["JPN", 47, 77, 76],
      ["KAZ", 28, 23, 33], ["IRI", 21, 18, 18], ["THA", 12, 7, 28],
      ["PRK", 11, 11, 14], ["IND", 11, 9, 37], ["TPE", 10, 18, 23],
      ["QAT", 10, 0, 4],
    ]),
  }),
]);
