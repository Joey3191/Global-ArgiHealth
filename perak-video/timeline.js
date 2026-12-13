// 《银色的地方》Perak — timeline
// All times are in seconds of the final video. Narration starts at NARR_OFFSET.
const NARR_OFFSET = 3.0;
const FPS = 30;
const DURATION = 93.0;

// Narration lines, timed from the voice take (takeA) with silence detection.
// [start, end] are narration-relative; the renderer adds NARR_OFFSET.
const LINES = [
  { s: 0.07,  e: 4.75,  zh: "如果你问我，霹雳是什么颜色？我会说：银色。" },
  { s: 5.69,  e: 8.36,  zh: "在马来语里，Perak，就是“银”。" },
  { s: 9.24,  e: 13.70, zh: "一百多年前，山谷里的锡矿，把这片土地照得发亮。" },
  { s: 14.64, e: 18.92, zh: "后来，矿场安静了。可那道光……没有走。" },
  { s: 19.85, e: 24.02, zh: "它留在怡保清晨的白咖啡里，留在一盘芽菜鸡里。" },
  { s: 24.84, e: 27.82, zh: "老板不问你喝什么——他记得你上次点的。" },
  { s: 28.65, e: 33.21, zh: "它藏进石灰岩的山洞，一炷香，是几代人的心愿。" },
  { s: 34.09, e: 37.88, zh: "它落在太平的雨里——半岛上最爱下雨的小镇。" },
  { s: 38.55, e: 42.68, zh: "雨树把枝条垂向湖面，像在跟老朋友说悄悄话。" },
  { s: 43.51, e: 47.05, zh: "它停在江沙的金色圆顶上，接住了黄昏。" },
  { s: 47.86, e: 52.19, zh: "傍晚，邦咯岛的渔船回港，太阳慢慢沉进海里。" },
  { s: 53.05, e: 56.73, zh: "再往北，是一片据说比亚马逊还古老的雨林。" },
  { s: 57.85, e: 61.00, zh: "可是霹雳最珍贵的，从来不是风景。" },
  { s: 61.88, e: 65.48, zh: "是不管你走进哪一家店，总有人抬头问你一句——" },
  { s: 65.96, e: 66.56, zh: "“吃饱了吗？”" },
  { s: 67.43, e: 71.96, zh: "华语、马来语、淡米尔语，问的都是同一句关心。" },
  { s: 72.71, e: 75.02, zh: "在这里，没有人是陌生人。" },
  { s: 76.17, e: 79.12, zh: "来霹雳吧。位子，给你留着。" },
];

// Scenes: [start, end] in video time. Cross-dissolves overlap by XF seconds.
const XF = 0.9;
const SCENES = [
  { id: "dawn",    s: 0.0,   e: 12.4,  place: null },
  { id: "tin",     s: 12.4,  e: 22.8,  place: ["近打谷 · 锡矿旧地", "KINTA VALLEY"] },
  { id: "kopi",    s: 22.8,  e: 31.6,  place: ["怡保 · 旧街场", "IPOH"] },
  { id: "cave",    s: 31.6,  e: 37.0,  place: ["怡保 · 石灰岩洞庙", "IPOH"] },
  { id: "rain",    s: 37.0,  e: 46.4,  place: ["太平湖", "TAIPING"] },
  { id: "dome",    s: 46.4,  e: 50.8,  place: ["皇城江沙", "KUALA KANGSAR"] },
  { id: "sea",     s: 50.8,  e: 56.0,  place: ["邦咯岛", "PULAU PANGKOR"] },
  { id: "forest",  s: 56.0,  e: 60.8,  place: ["皇家贝伦雨林", "ROYAL BELUM"] },
  { id: "street",  s: 60.8,  e: 75.6,  place: null },
  { id: "seat",    s: 75.6,  e: 93.0,  place: null },
];

if (typeof module !== "undefined") module.exports = { NARR_OFFSET, FPS, DURATION, LINES, SCENES, XF };
