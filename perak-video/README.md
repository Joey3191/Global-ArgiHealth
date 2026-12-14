# 《银色的地方》— 霹雳州宣传片

## 4 分钟长片（华语 / 马来语）：`uwin-perak-long-zh.mp4` / `uwin-perak-long-ms.mp4`

介绍整个霹雳州，华语版约 3 分 54 秒，马来语版约 4 分 11 秒，1920×1080，30fps。两个版本的画面、地图和配乐一样，旁白和字幕各用一种语言，**每一句字幕都有人读出来**。

- 路线：近打谷锡矿 → 凯利古堡 → 怡保（白咖啡、旧街场壁画、石灰岩洞庙）→ 金宝（老街、拉曼大学）→ 打巴 → 江沙（乌布迪亚清真寺、Labu Sayong）→ 玲珑谷（UNESCO 世界遗产、“霹雳人”）→ 皇家贝伦雨林 → 太平（雨树、马来亚第一条铁路和第一座博物馆）→ 十八丁（水上渔村、炭窑、海豚）→ 班台 → 红土坎 → 邦咯岛（咸鱼、福临宫）→ 实兆远一带的大伯公庙 → 安顺斜塔 → 霹雳人的“吃饱了吗？” → 结尾：霹雳怡保，我们最爱的杨紫琼的家乡
- 开头 6 秒快剪：10 个地方，每 0.6 秒一个画面、一个大字地名，鼓点卡在每一刀上，最后一声重低音落在 UWIN TRAVEL 的 logo 上。
- 霹雳地图：旁白讲到“北边是雨林、西边是大海、中间是石灰岩山和霹雳河”时，地图上逐个点亮。之后右上角一直有小地图，金色路线跟着旁白走到哪里画到哪里。
- 大字数字：100+ 年锡矿、10,000+ 年前的“霹雳人”、比亚马逊更古老的雨林、马来亚第一条铁路、一窑木炭烧 1 个月、斜塔 100+ 年……
- 配乐（`music_long.py`）是程序合成的原创音乐：100 bpm 的节奏，城堡和山洞时收住，沿海一段最满，片尾放大；底下有每个地方的声音（咖啡店、庙钟、太平的雨、雨林、海浪和海鸥、渡轮汽笛、夜市）。旁白一说话，音乐自动压低。
- 右下角 UWIN TRAVEL 角标从第一帧到最后一帧都在。
- 片尾卡：霹雳 / PERAK · MALAYSIA / 我们最爱的杨紫琼的家乡 / Jom ke Perak! / logo、出品和联络方式，一直停到最后一帧。
- 照片全部是真实照片（Wikimedia Commons）。画面上只标地点（老照片加年份），不写摄影师名字，片尾也没有名单。CC BY / CC BY-SA 授权要求署名，所以发视频时把 `PHOTO_CREDITS_CAPTION.txt` 贴在文字说明里。每张照片的原图链接见 `CREDITS_LONG.md`。

旁白是 ElevenLabs 免费账号生成的 AI 声音（华语：Heidi；马来语：Ijam）。免费账号生成的声音不能用于商业用途，正式投放广告前，请用付费账号重新生成，或者找真人照着字幕录一遍。

重新制作：

```bash
ffmpeg -i audio/long_zh_take1.mp3 -ac 1 -ar 44100 audio/long_zh_take1.wav
python3 tools/build_long.py zh audio/long_zh_take1.wav   # 切句、排时间轴 -> long_zh.js / long_zh.json / audio/long_narr_zh.wav
                                                          # 杨紫琼那一句是单独录的：audio/long_zh_line42.mp3
python3 music_long.py zh                                  # -> audio/long_mix_zh.wav
PAGE=long_zh.html node capture.js frames /tmp/lz 0 7021
ffmpeg -framerate 30 -i /tmp/lz/f%05d.jpg -vf hqdn3d=0:0:3:3 -c:v libx264 -preset slow -b:v 2700k -pass 1 -an -f mp4 /dev/null
ffmpeg -framerate 30 -i /tmp/lz/f%05d.jpg -i audio/long_mix_zh.wav -map 0:v -map 1:a -vf hqdn3d=0:0:3:3 \
  -c:v libx264 -preset slow -b:v 2700k -pass 2 -pix_fmt yuv420p -c:a aac -b:a 192k \
  -af "loudnorm=I=-15:TP=-1.5:LRA=11" -shortest -movflags +faststart uwin-perak-long-zh.mp4
# 马来语：把 zh 换成 ms，旁白用 audio/long_ms_take2.mp3（杨紫琼那一句：audio/long_ms_line42.mp3），共 7525 帧
```

旁白文字、地名、数字在 `tools/long_script.py`；每一句配哪张照片、开头快剪用哪些照片在 `long_picks.json`；地图数据 `map_perak.js` 由 `tools/make_map.py` 从 Natural Earth 生成。

## 99 秒 UWIN TRAVEL 品牌版：`uwin-perak-narrated.mp4` / `uwin-perak-no-voice.mp4`

画面、字幕、配乐都和完整版一样，加上了出品方：

- 开场 0.5–3 秒：UWIN TRAVEL 的 logo，下面写"出品"。
- 全片右下角：地球标 + UWIN TRAVEL + 电话 016-6667513，从第一帧到最后一帧都在。视频被转发、截屏以后，仍然看得到是谁出品的。
- 片尾"Jom ke Perak!"下方：logo、"UWIN TRAVEL SDN. BHD. 出品"和联络方式（JOEY M CHONG 016-6667513）。
- 最后 6 秒（原来的摄影师名单改掉了）：“霹雳 · 怡保 / 我们最爱的杨紫琼的家乡 / IPOH · PERAK · MALAYSIA”，下面是 logo、出品和联络方式。
- 画面上不写摄影师名字，只标地点和年份；发视频时把 `PHOTO_CREDITS_CAPTION.txt` 贴在文字说明里（CC 授权要求署名）。

两个文件：

- `uwin-perak-narrated.mp4`：带旁白。旁白是 ElevenLabs 免费账号生成的，免费账号的声音不能商用。公司正式投放前，请用付费账号重新生成旁白，或者找真人录。
- `uwin-perak-no-voice.mp4`：没有旁白，只有字幕和配乐，可以直接拿去做宣传。

品牌设置在 `brand.js`，素材在 `brand/`：`uwin_source.png` 是原图，`uwin_logo.png` 是去掉白底的透明 logo，深蓝色的字和飞机改成了米白色（反白版），这样在深色画面上也看得清，地球和金色保持原样。`uwin_icon.png` 是透明底的地球标，用于角标。要换公司或联系方式，改 `brand.js`，再按下面的命令重新渲染。把 `BRAND` 设为 `null` 就是不带品牌的版本。

```bash
PAGE=real.html node capture.js frames /tmp/bframes 0 2970
ffmpeg -framerate 30 -i /tmp/bframes/f%05d.jpg -i audio/mix_real.wav -map 0:v -map 1:a \
  -vf hqdn3d=0:0:3:3 -c:v libx264 -preset slow -crf 21 -x264-params aq-mode=3 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -af "loudnorm=I=-15:TP=-1.5:LRA=11" -shortest -movflags +faststart uwin-perak-narrated.mp4
# 无旁白版：音轨换成 audio/score_real.wav，并用 -c:v copy 复用上面的画面
```

## 完整版（推荐）：`perak-silver-land-full.mp4`

实拍照片 + 中文旁白 + 配乐 + 字幕，99 秒，1080p。画面与下面的实拍版相同，加上了第一版的旁白（ElevenLabs 生成；免费版不能商用，正式投放请换真人或付费重录）。重新混音：`REAL=1 python3 music.py` 生成 `audio/mix_real.wav`，再用 `-c:v copy` 把它和实拍版的画面合在一起。

## 实拍版（无旁白）：`perak-silver-land-real.mp4`

1920×1080，30fps，99 秒。**画面全部是真实照片**，没有 AI 生成或手绘的画面。

- 20 张照片都是摄影师在霹雳州实地拍摄的，来自 Wikimedia Commons，按各自的 CC 许可证或公有领域使用。每个镜头右上角标出地点、摄影师和许可证，片尾有完整名单，详见 `CREDITS.md`。
- 其中有三张是 1976 年邦咯岛的老照片（Wilford Peloquin 摄），还有一张是 1916 年近打谷锡矿的老照片。片中都标明了年份。
- 照片只做了裁切、缓慢推拉（Ken Burns）和交叉淡化，没有改动画面内容。选图时核对了拍摄地点：一张标题写着"怡保白咖啡"、实际拍于澳大利亚的照片已经剔除。
- **没有 AI 配音。**旁白的文字以字幕形式出现。想要有声音的版本，最好由真人按 `timeline.js` 里的节奏录一遍（手机录音就行），再把录音混进去。
- 配乐和第一版一样，是用程序合成的（`music.py`，`NOVOICE=1` 模式），不是 AI 生成的歌曲。也可以换成自己有版权的音乐。

渲染：`real.html` + `real.js`（合成器）+ `shots.js`（每个镜头的照片、时间、推拉、署名）。照片在 `photos/`。

```bash
./fetch-fonts.sh
NOVOICE=1 python3 music.py                                   # -> audio/score_real.wav (99 s)
PAGE=real.html node capture.js frames /tmp/rframes 0 2970
ffmpeg -framerate 30 -i /tmp/rframes/f%05d.jpg -i audio/score_real.wav -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -af "loudnorm=I=-16:TP=-1.5:LRA=11" -shortest -movflags +faststart perak-silver-land-real.mp4
```

---

## 第一版（插画版）：`perak-silver-land.mp4`

成片：`perak-silver-land.mp4`（1920×1080，30fps，93 秒，带中文字幕与旁白）

## 创意

**Perak 在马来语里就是"银"。**整部片子从这个字出发：

- 山水是**银色**的：晨雾里的近打谷石灰岩山、锡矿湖、太平湖的雨。
- 人情是**暖色**的：白咖啡、香火、窗灯、那句"吃饱了吗？"。
- 一道小小的**光**贯穿全片：它从锡矿湖里升起，落进咖啡杯，随香火上升，停在江沙的金顶上，回到夜晚的街，最后落进**给你留着的那杯咖啡**里。

片尾不喊口号，只说一句："来霹雳吧。位子，给你留着。"

画面全部用代码逐帧绘制（`render.js`），没有使用任何图库素材；配乐和环境声也全部由代码合成（`music.py`）。风格是原创的"银与暖"插画风，没有模仿任何现有作品。

## 旁白脚本（约 79 秒）

| 时间 | 画面 | 旁白 |
|---|---|---|
| 0:00 | 晨雾中的石灰岩山 | 如果你问我，霹雳是什么颜色？我会说：银色。 |
| 0:08 | 大字"银 / PERAK" | 在马来语里，Perak，就是"银"。 |
| 0:12 | 锡矿湖上的老铁船 | 一百多年前，山谷里的锡矿，把这片土地照得发亮。 |
| 0:17 | 窗灯熄灭，光从水里升起 | 后来，矿场安静了。可那道光……没有走。 |
| 0:22 | 怡保旧街场，冲白咖啡、芽菜鸡 | 它留在怡保清晨的白咖啡里，留在一盘芽菜鸡里。 |
| 0:27 | 逆光里的老板 | 老板不问你喝什么——他记得你上次点的。 |
| 0:31 | 石灰岩洞庙、红灯笼、香火 | 它藏进石灰岩的山洞，一炷香，是几代人的心愿。 |
| 0:37 | 太平湖的雨树与雨 | 它落在太平的雨里——半岛上最爱下雨的小镇。雨树把枝条垂向湖面，像在跟老朋友说悄悄话。 |
| 0:46 | 江沙金顶清真寺，黄昏 | 它停在江沙的金色圆顶上，接住了黄昏。 |
| 0:50 | 邦咯岛日落、渔船、犀鸟 | 傍晚，邦咯岛的渔船回港，太阳慢慢沉进海里。 |
| 0:56 | 皇家贝伦雨林 | 再往北，是一片据说比亚马逊还古老的雨林。 |
| 1:00 | 夜晚老街，窗灯一盏盏亮起 | 可是霹雳最珍贵的，从来不是风景。是不管你走进哪一家店，总有人抬头问你一句—— |
| 1:08 | 大字 | "吃饱了吗？" |
| 1:10 | 吃饱了吗？/ Dah makan? / சாப்பிட்டீங்களா? | 华语、马来语、淡米尔语，问的都是同一句关心。 |
| 1:15 | 清晨，一张桌子、两杯咖啡、一张空凳子 | 在这里，没有人是陌生人。来霹雳吧。位子，给你留着。 |
| 1:23 | 片尾：霹雳 PERAK · MALAYSIA | 山是银色的，人情是暖的。Jom ke Perak! |

## 制作说明

- 旁白：ElevenLabs（eleven_v4，声音 "Heidi – Warm Calm Narrator"）。**注意：**这是用免费账户生成的，免费版不能商用；如果要正式投放或商用，请用付费账户重新生成，或者请真人配音。
- 字体：霞鹜文楷 LXGW WenKai、Noto Serif SC、Cormorant Garamond、Noto Serif Tamil（均为 SIL OFL 开源字体）。字体文件没有放进仓库，用 `fetch-fonts.sh` 下载。
- 地点与说法：画面是插画式的意象，不是实景。"比亚马逊还古老"是常见说法，旁白里用了"据说"。

## 重新生成

```bash
./fetch-fonts.sh                                   # 下载字体
ffmpeg -i audio/takeA.mp3 -ac 1 -ar 44100 audio/narration.wav
python3 music.py                                   # 生成配乐并混音 -> audio/mix.wav
node capture.js frames /tmp/frames 0 2790          # 逐帧渲染（需要 Playwright + Chromium）
ffmpeg -framerate 30 -i /tmp/frames/f%05d.jpg -i audio/mix.wav -map 0:v -map 1:a \
  -vf "hqdn3d=0:0:3:3" -c:v libx264 -preset slow -crf 21 -x264-params aq-mode=3 -pix_fmt yuv420p \
  -c:a aac -b:a 192k -af "loudnorm=I=-15:TP=-1.5:LRA=11" -shortest -movflags +faststart perak-silver-land.mp4
```

`node capture.js stills <目录> 10 25 53` 可以只渲染几张静帧来预览。时间轴（旁白对位、场景切换）在 `timeline.js`。
