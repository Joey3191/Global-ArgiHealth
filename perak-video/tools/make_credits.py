# Writes CREDITS_LONG.md and PHOTO_CREDITS_CAPTION.txt from long_picks.json:
# only the photographs the long film actually shows, in the order they first appear.
import json, os, urllib.parse
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = json.load(open(os.path.join(HERE, 'long_picks.json'), encoding='utf-8'))
PH = {p['key']: p for p in P['photos']}

order = [h['key'] for h in P['hook']]
for k in sorted(P['lines'], key=int):
    if int(k) in P.get('skip_lines', []):
        continue
    v = P['lines'][k]
    for it in (v['zh'] + v['ms'] if isinstance(v, dict) else v):
        order.append(it if isinstance(it, str) else it['key'])
seen, used = set(), []
for k in order:
    if k not in seen:
        seen.add(k); used.append(PH[k])
commons = [p for p in used if not p['lic'].startswith('own')]
own = [p for p in used if p['lic'].startswith('own')]  # UWIN TRAVEL's own photos and video clips

LIC_URL = {
    'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
    'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/',
    'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
    'CC BY-SA 2.0': 'https://creativecommons.org/licenses/by-sa/2.0/',
    'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
    'CC BY-SA 3.0 de': 'https://creativecommons.org/licenses/by-sa/3.0/de/',
    'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
}
LIC_ORDER = list(LIC_URL) + ['CC0', 'Public domain']
def lic_name(l): return 'CC BY-SA 3.0 DE' if l == 'CC BY-SA 3.0 de' else l
def url(title): return 'https://commons.wikimedia.org/wiki/' + urllib.parse.quote('File:' + title.replace(' ', '_'), safe=':/()')

groups = {}
for p in commons:
    groups.setdefault(p['lic'], set()).add(p['by'])

def caption_block(zh):
    out = []
    for l in LIC_ORDER:
        if l not in groups: continue
        names = sorted(groups[l], key=lambda s: s.lower().lstrip('*-=').lower())
        head = lic_name(l) + (f'（{LIC_URL[l]}）：' if zh and l in LIC_URL else f' ({LIC_URL[l]}): ' if l in LIC_URL else ('：' if zh else ': '))
        out.append(head + ('、' if zh else ', ').join(names))
    return '\n'.join(out)

cap = f"""# 片中 Wikimedia Commons 照片的摄影师 · 发视频时贴在文字说明里（CC 授权要求署名）
# Jurugambar foto Wikimedia Commons dalam video · tampal dalam kapsyen semasa memuat naik (lesen CC mewajibkan kredit)
# 每张照片的原图链接 / pautan setiap foto: CREDITS_LONG.md

【贴文用 · 照片来源】
片中画面都来自真实的照片和视频：UWIN TRAVEL 自己拍的视频和照片，以及 Wikimedia Commons 的照片。大部分照片用 AI 图生视频（image-to-video）做成了几秒的动态镜头，并经裁切、调色、加上文字。Wikimedia Commons 摄影：

{caption_block(True)}


【Untuk kapsyen · Sumber gambar】
Semua visual berasaskan foto dan video sebenar: video dan foto UWIN TRAVEL sendiri, serta foto dari Wikimedia Commons. Kebanyakan foto dijadikan klip bergerak beberapa saat dengan AI (image-to-video), dan dipotong, diwarnakan serta ditambah teks. Jurugambar Wikimedia Commons:

{caption_block(False)}
"""
open(os.path.join(HERE, 'PHOTO_CREDITS_CAPTION.txt'), 'w', encoding='utf-8').write(cap)

rows = '\n'.join(f"| {p['note_zh']} / {p['note_ms']} | [{p['title']}]({url(p['title'])}) | {p['by']} | {lic_name(p['lic'])} |" for p in commons)
own_rows = '\n'.join(f"| {p['note_zh']} / {p['note_ms']} | UWIN TRAVEL |" for p in own)
md = f"""# 霹雳长片 · 照片与资料来源 / Sumber gambar

`uwin-perak-long-zh.mp4`（华语）和 `uwin-perak-long-ms.mp4`（马来语）里的画面全部来自真实的照片和视频：{len(own)} 段视频或照片由 UWIN TRAVEL 提供，{len(commons)} 张照片来自 Wikimedia Commons，按各自的授权使用。大部分照片用 AI 图生视频（image-to-video）做成了几秒的动态镜头。片中画面只标地点（老照片加年份），不写摄影师名字。CC BY / CC BY-SA 授权要求署名：发视频时，把 `PHOTO_CREDITS_CAPTION.txt` 里的名单贴在文字说明里。

Semua visual dalam video ini berasaskan foto dan video sebenar: {len(own)} daripada UWIN TRAVEL, {len(commons)} foto dari Wikimedia Commons, digunakan mengikut lesen masing-masing. Kebanyakan foto dijadikan klip bergerak beberapa saat dengan AI (image-to-video). Nama jurugambar tidak dipaparkan dalam video; tampal senarai dalam `PHOTO_CREDITS_CAPTION.txt` pada kapsyen semasa memuat naik.

## Wikimedia Commons

| 画面 / Tempat | 原图 / Fail | 摄影 / Jurugambar | 授权 / Lesen |
|---|---|---|---|
{rows}

## UWIN TRAVEL 提供 / Foto UWIN TRAVEL

| 画面 / Tempat | 来源 / Sumber |
|---|---|
{own_rows}

几点说明：
- 十八丁“海豚”那一句，画面是印太驼海豚（俗称粉红海豚）的照片，不是在十八丁拍的。
- “Remis 小贝壳”那一句，画面是同类的海边小贝壳（Donax），不是在班台拍的。
- 实兆远“大伯公庙”那一句，画面是曼绒县巴丝班让的平仙寺大伯公庙（Ping Sien Si, Pasir Panjang）。
- 班台“渔民的一天”那一句，画面是同在霹雳海岸的瓜拉古楼（Kuala Kurau）。
- 打巴“瀑布”那一句，画面是打巴一带的 Lata Kinjang 瀑布。
- 盐焗鸡的照片不是在霹雳拍的，只用来表示这道菜。
- 曼绒发电站那一句找不到可用照片，已经从旁白里删掉。
- 玲珑谷“霹雳人”那一句没有霹雳人本身的照片，画面是玲珑谷，用字卡标出“一万多年前的霹雳人”。
- 燕窝工厂工作服上的商标已经模糊处理。

地图：州界来自 Natural Earth（公有领域），霹雳河的走向按沿河城镇手绘，示意用。
"""
open(os.path.join(HERE, 'CREDITS_LONG.md'), 'w', encoding='utf-8').write(md)
print(len(used), 'photos:', len(commons), 'Commons,', len(own), 'own')
