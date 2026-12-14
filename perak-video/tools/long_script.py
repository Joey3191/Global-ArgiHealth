# 《霹雳》长片 — the script, in Chinese and Malay, line by line.
# Each line belongs to a chapter (a place); `shots` names the photographs shown under it (keys of long_picks.json).
# A line marked big=True is shown large on screen instead of as a subtitle.

CHAPTERS = {
    # id: (place label zh, place label ms, small English line) — None for no label
    'open':     None,
    'kinta':    ('近打谷 · 锡矿旧地', 'Lembah Kinta · Bekas Lombong', 'KINTA VALLEY'),
    'kellie':   ('华都牙也 · 凯利古堡', 'Batu Gajah · Istana Kellie', "KELLIE'S CASTLE"),
    'ipoh':     ('怡保 · 旧街场', 'Ipoh · Bandar Lama', 'IPOH'),
    'cave':     ('怡保 · 石灰岩洞庙', 'Ipoh · Kuil Gua', 'IPOH'),
    'kampar':   ('金宝', 'Kampar', 'KAMPAR'),
    'tapah':    ('打巴 · Lata Kinjang 瀑布', 'Tapah · Air Terjun Lata Kinjang', 'TAPAH'),
    'kk':       ('皇城江沙', 'Bandar Diraja Kuala Kangsar', 'KUALA KANGSAR'),
    'lenggong': ('玲珑谷 · 世界文化遗产', 'Lembah Lenggong · Tapak Warisan Dunia', 'LENGGONG'),
    'belum':    ('皇家贝伦雨林', 'Hutan Diraja Belum', 'ROYAL BELUM'),
    'taiping':  ('太平', 'Taiping', 'TAIPING'),
    'sepetang': ('十八丁', 'Kuala Sepetang', 'KUALA SEPETANG'),
    'remis':    ('班台', 'Pantai Remis', 'PANTAI REMIS'),
    'lumut':    ('红土坎', 'Lumut', 'LUMUT'),
    'pangkor':  ('邦咯岛', 'Pulau Pangkor', 'PULAU PANGKOR'),
    'sitiawan': ('实兆远', 'Sitiawan', 'SITIAWAN'),
    'telok':    ('安顺 · 斜塔', 'Teluk Intan · Menara Condong', 'TELUK INTAN'),
    'people':   None,
    'end':      None,
}

LINES = [
    # ---- open
    dict(ch='open', zh='如果你问我，霹雳是什么颜色？我会说：银色。',
         ms='Kalau awak tanya apa warna Perak, saya akan jawab… perak.'),
    dict(ch='open', zh='在马来语里，Perak，就是“银”。',
         ms='Namanya sendiri pun sudah berkilau.'),
    dict(ch='open', zh='这片土地，北边是雨林，西边是大海，中间是石灰岩山，和长长的霹雳河。',
         ms='Di utara ada hutan hujan, di barat ada laut, dan di tengahnya bukit batu kapur serta Sungai Perak yang panjang.'),
    # ---- tin
    dict(ch='kinta', zh='一百多年前，近打谷的锡矿，把这片土地照得发亮。',
         ms='Lebih seabad lalu, bijih timah di Lembah Kinta membuat tanah ini bersinar.'),
    dict(ch='kinta', zh='铁船在矿湖里日夜作业，怡保、金宝，都因锡而兴。',
         ms='Kapal korek bekerja siang dan malam — Ipoh dan Kampar berkembang kerana timah.'),
    dict(ch='kellie', zh='一位苏格兰园主在山坡上建了一座城堡，据说是要送给妻子——可它到今天也没有完工。',
         ms='Seorang peladang Scotland membina istana di atas bukit, kononnya untuk isterinya — tapi ia tak pernah siap.'),
    dict(ch='kellie', zh='后来，矿场安静了。可那道光……没有走。',
         ms='Kemudian, lombong-lombong menjadi sunyi. Tapi cahaya itu… tak pernah pergi.'),
    # ---- Ipoh
    dict(ch='ipoh', zh='它留在怡保清晨的白咖啡里，留在一盘芽菜鸡里。',
         ms='Ia tinggal dalam secawan kopi putih pagi di Ipoh, dalam sepinggan ayam tauge.'),
    dict(ch='ipoh', zh='老板不问你喝什么——他记得你上次点的。',
         ms='Tauke tak tanya awak nak minum apa — dia masih ingat pesanan awak.'),
    dict(ch='ipoh', zh='旧街场的墙上，画着喝咖啡的老伯，像整座城的回忆。',
         ms='Di dinding bandar lama, seorang pak cik menghirup kopi — seperti kenangan seluruh kota.'),
    dict(ch='cave', zh='它藏进石灰岩的山洞，一炷香，是几代人的心愿。',
         ms='Ia bersembunyi dalam gua batu kapur — sebatang colok, harapan beberapa generasi.'),
    # ---- Kampar, Tapah
    dict(ch='kampar', zh='往南一点是金宝，一个因锡矿而生的小镇。',
         ms='Sedikit ke selatan, Kampar — pekan yang lahir daripada timah.'),
    dict(ch='kampar', zh='老街的店屋快一百年了，鸡仔饼和咖喱鸡包，还是老味道。',
         ms='Rumah kedai lamanya hampir seratus tahun, dan biskut ayam serta pau kari ayamnya masih rasa yang sama.'),
    dict(ch='kampar', zh='如今，拉曼大学把年轻人带到这里，小镇又热闹起来。',
         ms='Kini, Universiti Tunku Abdul Rahman membawa orang muda ke sini, dan pekan ini hidup semula.'),
    dict(ch='tapah', zh='再往南到打巴，山里的瀑布从高处一路落下来，清凉，又天然。',
         ms='Ke selatan lagi, di Tapah, air terjun dalam hutan jatuh dari tempat tinggi — sejuk dan semula jadi.'),
    # ---- Kuala Kangsar, the north
    dict(ch='kk', zh='沿着霹雳河往北，是皇城江沙。',
         ms='Ikut Sungai Perak ke utara, sampailah ke bandar diraja Kuala Kangsar.'),
    dict(ch='kk', zh='金色的乌布迪亚清真寺，接住了黄昏。',
         ms='Kubah emas Masjid Ubudiah menyambut senja.'),
    dict(ch='kk', zh='河边的老师傅，还在烧黑色的葫芦陶壶——Labu Sayong。',
         ms='Di tepi sungai, tukang tembikar masih membakar labu sayong yang hitam berkilat.'),
    dict(ch='lenggong', zh='再往北是玲珑谷，联合国世界文化遗产。这里出土了一万多年前的“霹雳人”。',
         ms='Lebih ke utara, Lembah Lenggong — tapak warisan dunia UNESCO. Di sinilah ditemui Orang Perak, berusia lebih sepuluh ribu tahun.'),
    dict(ch='belum', zh='皇家贝伦雨林，据说比亚马逊还要古老。',
         ms='Hutan Diraja Belum pula dikatakan lebih tua daripada Amazon.'),
    # ---- Taiping
    dict(ch='taiping', zh='往西南走，是太平——半岛上最爱下雨的小镇。',
         ms='Ke barat daya, Taiping — bandar paling banyak hujan di Semenanjung.'),
    dict(ch='taiping', zh='雨树把枝条垂向湖面，像在跟老朋友说悄悄话。',
         ms='Pokok hujan-hujan tunduk ke tasik, seperti berbisik pada kawan lama.'),
    dict(ch='taiping', zh='马来亚的第一条铁路、第一座博物馆，都在这里。',
         ms='Landasan kereta api pertama dan muzium pertama di Tanah Melayu, semuanya di sini.'),
    # ---- the coast
    dict(ch='sepetang', zh='那条铁路的另一头，通到海边的十八丁。',
         ms='Hujung landasan itu sampai ke tepi laut — Kuala Sepetang.'),
    dict(ch='sepetang', zh='渔村的木屋立在水上，红树林守着这片海岸，已经一百多年。',
         ms='Rumah kayu nelayan berdiri di atas air, dan hutan bakau menjaga pantai ini lebih seratus tahun.'),
    dict(ch='sepetang', zh='炭窑里烧着红树木，一窑木炭，要慢慢烧上一个月。',
         ms='Di dapur arang, kayu bakau dibakar perlahan — sebulan untuk satu dapur.'),
    dict(ch='sepetang', zh='运气好的话，河口还能看见海豚，跟着渔船游。',
         ms='Kalau bernasib baik, awak boleh nampak ikan lumba-lumba di muara sungai.'),
    dict(ch='remis', zh='沿着海岸往南，不远就是班台——一个靠海吃海的渔镇。',
         ms='Menyusur pantai ke selatan, tak jauh, ada Pantai Remis — pekan nelayan yang hidup dari laut.'),
    dict(ch='remis', zh='据说，Remis 是海边一种灰色的小贝壳——小镇的名字，就是从海里来的。',
         ms='Kononnya, remis ialah sejenis kerang kecil berwarna kelabu — nama pekan ini pun datang dari laut.'),
    dict(ch='remis', zh='渔民的一天，从天还没亮就开始；刚上岸的鱼，还带着海水的味道。',
         ms='Hari nelayan bermula sebelum subuh; ikan yang baru naik masih berbau air laut.'),
    dict(ch='remis', zh='早上，先来一碗班台的咖喱面，配上鱼肉，一天就这样开始。',
         ms='Pagi-pagi, semangkuk kari mi Pantai Remis dengan isi ikan — begitulah hari bermula.'),
    dict(ch='remis', zh='镇上最出名的，是玄天上帝庙，香火守着这个小镇。',
         ms='Yang paling terkenal di pekan ini ialah Tokong Hian Thian Siang Tee, yang menjaga pekan kecil ini.'),
    dict(ch='remis', zh='班台不大：一条大路，一间铁民华小，一个小贩中心，走到哪里都是熟面孔。',
         ms='Pantai Remis tak besar: sebatang jalan utama, SJKC Tit Bin, sebuah pusat penjaja — ke mana pun, semuanya muka yang dikenali.'),
    dict(ch='sitiawan', zh='再往南是实兆远。一九〇三年，三百多位福州先辈坐船来到这里，开荒落脚。',
         ms='Ke selatan lagi, Sitiawan. Pada tahun 1903, lebih tiga ratus perintis Foochow datang ke sini membuka tanah.'),
    dict(ch='sitiawan', zh='一百多年过去，红酒面线和光饼，还是实兆远人家乡的味道。',
         ms='Lebih seratus tahun kemudian, mi suah wain merah dan roti kompia masih rasa kampung halaman orang Sitiawan.'),
    dict(ch='sitiawan', zh='海边的大伯公庙，面朝着大海。',
         ms='Di tepi pantai, Kuil Tua Pek Kong menghadap ke laut.'),
    dict(ch='lumut', zh='从实兆远往海边走，就是红土坎，渡轮来来往往，把人送去邦咯岛。',
         ms='Dari Sitiawan ke tepi laut, ada Lumut — feri berulang-alik membawa orang ke Pulau Pangkor.'),
    dict(ch='pangkor', zh='岛上家家户户晒着江鱼仔和咸鱼，空气里都是海的味道。',
         ms='Di pulau, ikan bilis dan ikan masin dijemur di merata tempat — udaranya berbau laut.'),
    dict(ch='pangkor', zh='福临宫的香火，守护着出海的人。',
         ms='Asap colok di Kuil Foo Lin Kong mendoakan mereka yang turun ke laut.'),
    dict(ch='pangkor', zh='傍晚，渔船回港，太阳慢慢沉进马六甲海峡。',
         ms='Petang, bot nelayan pulang, dan matahari tenggelam perlahan ke Selat Melaka.'),
    dict(ch='telok', zh='再往南，安顺的斜塔建成一百多年，斜着身子，依然稳稳站着。',
         ms='Lebih ke selatan, Menara Condong Teluk Intan — lebih seratus tahun, senget tapi masih teguh.'),
    # ---- people
    dict(ch='people', zh='可是霹雳最珍贵的，从来不是风景。',
         ms='Tapi yang paling berharga di Perak, bukan pemandangannya.'),
    dict(ch='people', zh='是不管你走进哪一家店，总有人抬头问你一句——',
         ms='Masuklah kedai mana pun, pasti ada orang angkat muka dan bertanya —'),
    dict(ch='people', zh='“吃饱了吗？”', ms='“Dah makan?”', big=True),
    dict(ch='people', zh='华语、马来语、淡米尔语，问的都是同一句关心。',
         ms='Dalam bahasa Melayu, Cina atau Tamil — ia tetap tanda kasih yang sama.'),
    dict(ch='people', zh='夜市的灯亮起来，一桌一桌，都是家常话。',
         ms='Bila lampu pasar malam menyala, setiap meja penuh dengan cerita.'),
    dict(ch='people', zh='在这里，没有人是陌生人。',
         ms='Di sini, tiada orang asing.'),
    # ---- end
    dict(ch='end', zh='山是银色的，海是蓝色的，人情是暖的。',
         ms='Bukitnya perak, lautnya biru, orangnya mesra.'),
    dict(ch='end', zh='霹雳怡保，也是我们最爱的杨紫琼的家乡。',
         ms='Ipoh, Perak — juga kampung halaman Michelle Yeoh yang kita sayangi.',
         ),
    dict(ch='end', zh='来霹雳吧。位子，给你留着。',
         ms='Datanglah ke Perak. Tempat awak, kami dah simpan.'),
]

STR = {
    'zh': dict(titleBig='银', titleSub1='PERAK', titleSub2='马来语 · 银', dmBig='吃饱了吗？',
               endBig='霹雳', endSub='PERAK · MALAYSIA', endLine='我们最爱的杨紫琼的家乡', contact='联络：',
               presents='出品', endBy='出品'),
    'ms': dict(titleBig='PERAK', titleSub1='银 · SILVER', titleSub2='nama negeri · nama logam', dmBig='Dah makan?',
               endBig='PERAK', endSub='MALAYSIA', endLine='Kampung halaman Michelle Yeoh yang kita sayangi', contact='Hubungi: ',
               presents='mempersembahkan', endBy='Persembahan'),
}

# Where each chapter is, for the route map (lon, lat; approximate town centres).
TOWNS = {
    'kinta': (101.10, 4.50), 'kellie': (101.087, 4.474), 'ipoh': (101.09, 4.597), 'cave': (101.137, 4.565),
    'kampar': (101.15, 4.30), 'tapah': (101.24, 4.25), 'kk': (100.94, 4.77), 'lenggong': (100.97, 5.10),
    'belum': (101.40, 5.55), 'taiping': (100.74, 4.85), 'sepetang': (100.63, 4.835), 'remis': (100.63, 4.45),
    'lumut': (100.63, 4.23), 'pangkor': (100.56, 4.21), 'sitiawan': (100.70, 4.22), 'telok': (101.02, 4.02),
}

# Big words on screen while a line is spoken: the line's own key fact, never anything it does not say.
# index -> (zh big, zh small, ms big, ms small)
CALLOUTS = {
    3: ('100+', '年 · 锡矿', '100+', 'tahun · timah'),
    12: ('近 100 年', '老街店屋', 'Hampir 100 tahun', 'rumah kedai lama'),
    18: ('10,000+', '年前的“霹雳人” · UNESCO 世界遗产', '10,000+', 'tahun · Orang Perak · UNESCO'),
    19: ('比亚马逊更古老', '皇家贝伦雨林', 'Lebih tua daripada Amazon', 'Hutan Diraja Belum'),
    20: ('半岛最多雨', '太平', 'Paling banyak hujan', 'di Semenanjung'),
    22: ('马来亚第一', '铁路 · 博物馆', 'Yang pertama', 'kereta api · muzium · Tanah Melayu'),
    25: ('1 个月', '一窑木炭', '1 bulan', 'satu dapur arang'),
    28: ('Remis', '海边一种灰色的小贝壳', 'Remis', 'sejenis kerang kecil'),
    31: ('玄天上帝庙', '班台最出名', 'Hian Thian Siang Tee', 'paling terkenal di Pantai Remis'),
    33: ('1903', '三百多位福州先辈来到实兆远', '1903', 'lebih 300 perintis Foochow tiba'),
    40: ('100+', '年 · 斜而不倒', '100+', 'tahun · senget tapi teguh'),
    48: ('杨紫琼的家乡', '霹雳 · 怡保', 'Michelle Yeoh', 'kampung halamannya · Ipoh, Perak'),
}

# The big map under line 2: what the line names, in the order it names them.
MAPWORDS = {
    'zh': [('north', '雨林'), ('west', '大海'), ('centre', '石灰岩山'), ('river', '霹雳河')],
    'ms': [('north', 'Hutan hujan'), ('west', 'Laut'), ('centre', 'Bukit batu kapur'), ('river', 'Sungai Perak')],
}
