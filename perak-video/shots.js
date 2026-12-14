// The edit of the photo version: one entry per photograph, in order (written by make_shots.py).
// s/e: seconds in the film; k0 -> k1: zoom over cover-fit and the photo point held at frame centre.
const END_CARD_OUT = 93.0;   // the end card gives way to the closing card (Ipoh, hometown of Michelle Yeoh)
const TOTAL = 99.0;
const SHOTS = [
 {
  "img": "photos/01_ipoh_dawn.jpg",
  "s": 0.0,
  "e": 6.6,
  "k0": {
   "z": 1.02,
   "fx": 0.5,
   "fy": 0.55
  },
  "k1": {
   "z": 1.1,
   "fx": 0.55,
   "fy": 0.5
  },
  "by": "Su Siock Ching",
  "lic": "CC BY-SA 4.0",
  "note": "怡保",
  "title": "Ipoh, The Capital City of the Malaysian State of Perak.jpg"
 },
 {
  "img": "photos/02_limestone.jpg",
  "s": 6.6,
  "e": 12.4,
  "k0": {
   "z": 1.1,
   "fx": 0.5,
   "fy": 0.4
  },
  "k1": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.45
  },
  "by": "Aczoom20",
  "lic": "CC BY-SA 4.0",
  "note": "怡保 · 石灰岩山",
  "title": "Limestone Hill.jpg"
 },
 {
  "img": "photos/03_tinmine_1916.jpg",
  "s": 12.4,
  "e": 17.6,
  "k0": {
   "z": 1.25,
   "fx": 0.5,
   "fy": 0.42
  },
  "k1": {
   "z": 1.34,
   "fx": 0.5,
   "fy": 0.4
  },
  "by": "Internet Archive Book Images",
  "lic": "Public domain",
  "note": "1916 · 近打谷 Kramat Pulai 锡矿",
  "title": "The Quarterly journal of the Geological Society of London (1916) (14784623302).jpg"
 },
 {
  "img": "photos/04_dredge.jpg",
  "s": 17.6,
  "e": 22.8,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.5
  },
  "k1": {
   "z": 1.08,
   "fx": 0.4,
   "fy": 0.5
  },
  "by": "LokHK99",
  "lic": "CC BY-SA 4.0",
  "note": "近打锡矿博物馆的铁船",
  "title": "Tin mining Museum Kinta, Malaysia.jpg"
 },
 {
  "img": "photos/05_white_coffee_shop.jpg",
  "s": 22.8,
  "e": 26.6,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.55
  },
  "k1": {
   "z": 1.07,
   "fx": 0.5,
   "fy": 0.5
  },
  "by": "CK Tan",
  "lic": "CC BY 3.0",
  "note": "怡保旧街场 · 白咖啡老店",
  "title": "Ipoh Famous White Coffee - panoramio.jpg"
 },
 {
  "img": "photos/06_uncle_mural.jpg",
  "s": 26.6,
  "e": 31.6,
  "k0": {
   "z": 1.05,
   "fx": 0.45,
   "fy": 0.45
  },
  "k1": {
   "z": 1.15,
   "fx": 0.4,
   "fy": 0.4
  },
  "by": "Natsudragon",
  "lic": "CC BY-SA 4.0",
  "note": "怡保旧街场 · 壁画",
  "title": "Old Uncle with White Coffee.jpg"
 },
 {
  "img": "photos/07_cave.jpg",
  "s": 31.6,
  "e": 34.4,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.5
  },
  "k1": {
   "z": 1.08,
   "fx": 0.5,
   "fy": 0.45
  },
  "by": "Cerevisae",
  "lic": "CC BY-SA 4.0",
  "note": "怡保 · 极乐洞",
  "title": "Kek Look Tong cave chamber formations with lightning.jpg"
 },
 {
  "img": "photos/08_incense.jpg",
  "s": 34.4,
  "e": 37.0,
  "k0": {
   "z": 1.12,
   "fx": 0.5,
   "fy": 0.5
  },
  "k1": {
   "z": 1.02,
   "fx": 0.5,
   "fy": 0.5
  },
  "by": "shankar s.",
  "lic": "CC BY 2.0",
  "note": "怡保 · 灵仙岩",
  "title": "Taoist prayer doodads and offerings inside Ipoh's Ling Sen Tong cave temple (53472204814).jpg"
 },
 {
  "img": "photos/09_taiping_mist.jpg",
  "s": 37.0,
  "e": 41.3,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.5
  },
  "k1": {
   "z": 1.06,
   "fx": 0.5,
   "fy": 0.5
  },
  "by": "Photo Dharma",
  "lic": "CC BY 2.0",
  "note": "太平湖",
  "title": "08 Scenic View (9064994760).jpg"
 },
 {
  "img": "photos/10_raintrees.jpg",
  "s": 41.3,
  "e": 46.4,
  "k0": {
   "z": 1.08,
   "fx": 0.6,
   "fy": 0.45
  },
  "k1": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.5
  },
  "by": "Marufish",
  "lic": "CC BY-SA 2.0",
  "note": "太平湖 · 雨树",
  "title": "20060414DSC 0101 (2643355655).jpg"
 },
 {
  "img": "photos/11_ubudiah.jpg",
  "s": 46.4,
  "e": 49.0,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.45
  },
  "k1": {
   "z": 1.08,
   "fx": 0.5,
   "fy": 0.4
  },
  "by": "Ranjith Mehenderkar",
  "lic": "CC BY-SA 4.0",
  "note": "江沙 · 乌布迪亚清真寺",
  "title": "Ubudiah Mosque, Kuala Kangsar, Perak.jpg"
 },
 {
  "img": "photos/12_kk_evening.jpg",
  "s": 49.0,
  "e": 50.8,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.5
  },
  "k1": {
   "z": 1.06,
   "fx": 0.5,
   "fy": 0.45
  },
  "by": "Muqree",
  "lic": "CC BY-SA 4.0",
  "note": "江沙 · 黄昏",
  "title": "Evening's Cloud at Chandan Putri Park,Kuala Kangsar,Perak.jpg"
 },
 {
  "img": "photos/13_pangkor_boat_1976.jpg",
  "s": 50.8,
  "e": 53.4,
  "k0": {
   "z": 1.0,
   "fx": 0.6,
   "fy": 0.5
  },
  "k1": {
   "z": 1.08,
   "fx": 0.62,
   "fy": 0.5
  },
  "by": "Wilford Peloquin",
  "lic": "CC BY 2.0",
  "note": "1976 · 邦咯岛",
  "title": "028 Fishing boat, Pangkor Island, July 76 (51745022802).jpg"
 },
 {
  "img": "photos/14_pangkor_sunset.jpg",
  "s": 53.4,
  "e": 56.0,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.5
  },
  "k1": {
   "z": 1.07,
   "fx": 0.55,
   "fy": 0.55
  },
  "by": "ogwen",
  "lic": "CC BY-SA 3.0",
  "note": "邦咯岛 · 日落",
  "title": "Sunset on Pangkor Island - panoramio.jpg"
 },
 {
  "img": "photos/15_belum.jpg",
  "s": 56.0,
  "e": 60.8,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.5
  },
  "k1": {
   "z": 1.08,
   "fx": 0.5,
   "fy": 0.48
  },
  "by": "Ckpixel",
  "lic": "CC BY-SA 4.0",
  "note": "皇家贝伦雨林",
  "title": "The Royal Belum Rainforest.jpg"
 },
 {
  "img": "photos/16_hawker_1976.jpg",
  "s": 60.8,
  "e": 64.6,
  "k0": {
   "z": 1.05,
   "fx": 0.5,
   "fy": 0.5
  },
  "k1": {
   "z": 1.12,
   "fx": 0.55,
   "fy": 0.45
  },
  "by": "Wilford Peloquin",
  "lic": "CC BY 2.0",
  "note": "1976 · 邦咯岛的小贩摊",
  "title": "058 Pangkor, July 1976 (51746732765).jpg"
 },
 {
  "img": "photos/17_night_market.jpg",
  "s": 64.6,
  "e": 69.8,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.55
  },
  "k1": {
   "z": 1.08,
   "fx": 0.45,
   "fy": 0.55
  },
  "by": "Insankerdilmahubersuara1993",
  "lic": "CC BY-SA 4.0",
  "note": "怡保 · 夜市",
  "title": "Landmark of Ipoh (5).jpg"
 },
 {
  "img": "photos/18_parade.jpg",
  "s": 69.8,
  "e": 75.6,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.45
  },
  "k1": {
   "z": 1.06,
   "fx": 0.5,
   "fy": 0.4
  },
  "by": "hams Nocete",
  "lic": "CC BY-SA 2.0",
  "note": "怡保 · 2017 文化游行",
  "title": "Dance at the 2017 Ipoh Cultural Parade.jpg"
 },
 {
  "img": "photos/19_kids_1976.jpg",
  "s": 75.6,
  "e": 79.2,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.55
  },
  "k1": {
   "z": 1.1,
   "fx": 0.5,
   "fy": 0.5
  },
  "by": "Wilford Peloquin",
  "lic": "CC BY 2.0",
  "note": "1976 · 邦咯岛",
  "title": "052 Pangkor, July 1976 (51745846366).jpg"
 },
 {
  "img": "photos/20_station_night.jpg",
  "s": 79.2,
  "e": 93.0,
  "k0": {
   "z": 1.0,
   "fx": 0.5,
   "fy": 0.5
  },
  "k1": {
   "z": 1.12,
   "fx": 0.5,
   "fy": 0.45
  },
  "by": "Leonardo0511",
  "lic": "CC BY-SA 4.0",
  "note": "怡保火车站",
  "title": "Ipoh Train Station At Night.jpg"
 }
];
