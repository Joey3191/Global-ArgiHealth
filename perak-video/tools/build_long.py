"""Build the long film for one language from its narration take.

usage: python3 tools/build_long.py zh|ms <take.wav>

1. Splits the take into the script's lines at its pauses (dynamic programming over the silent gaps,
   keeping each line's length close to what its text predicts). A line with `clip` was recorded on its own:
   it comes from that file instead, trimmed and matched in loudness to the take.
2. Lays the lines out on the film's clock with breathing room between places, and the shots under them.
3. Writes long_<lang>.js (for long.js), long_<lang>.json (for music_long.py) and audio/long_narr_<lang>.wav.
"""
import json, os, re, subprocess, sys, wave
import numpy as np

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, 'tools'))
from long_script import LINES, CHAPTERS, STR, TOWNS, CALLOUTS, MAPWORDS  # noqa: E402

SR = 44100
LANG, TAKE = sys.argv[1], sys.argv[2]
SKIP = set(json.load(open(os.path.join(HERE, 'long_picks.json')))['skip_lines'])
PICKS = json.load(open(os.path.join(HERE, 'long_picks.json')))
LIB = {p['key']: p for p in PICKS['photos']}
SHOTS_FOR = {int(k): v for k, v in PICKS['lines'].items()}
VIDX = json.load(open(os.path.join(HERE, 'vframes', 'index.json'))) if os.path.exists(os.path.join(HERE, 'vframes', 'index.json')) else {}
XF = 1.1  # default crossfade, as in long.js
AMB = []  # (key, start, length, gain): the clip's own sound under the film


def read_wav(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
        if w.getnchannels() == 2:
            x = x.reshape(-1, 2).mean(1)
        assert w.getframerate() == SR
        return x


def write_wav(p, x):
    x = np.clip(x, -1, 1)
    with wave.open(p, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


# ------------------------------------------------------------------ 1. split the take
def weight(s):
    """How long a line should take, in arbitrary units: syllables plus pauses at punctuation."""
    if LANG == 'zh':
        w = len(re.findall(r'[一-鿿]', s)) + 1.6 * len(re.findall(r'[A-Za-z]+', s))
    else:
        w = sum(max(1, len(re.findall(r'[aeiouAEIOU]+', t))) for t in re.findall(r"[A-Za-z'-]+", s)) * .55
    w += 1.4 * s.count('……') + 1.4 * s.count('…') + .9 * s.count('——') + .9 * s.count('—') + .5 * len(re.findall('[，,；;：:]', s)) + .3 * len(re.findall('[。.？?！!]', s))
    return w + .6


def read_any(p):
    """Any audio file as mono floats at SR (through ffmpeg)."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768


x = read_wav(TAKE)
hop = int(.01 * SR)
fr = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, 'same')[::hop] + 1e-12)
db = 20 * np.log10(fr / np.percentile(fr, 95))
SIL_DB, SIL_MIN = float(os.environ.get('SIL_DB', -30)), float(os.environ.get('SIL_MIN', .10))
silent = db < SIL_DB
runs, i = [], 0
while i < len(silent):
    if silent[i]:
        j = i
        while j < len(silent) and silent[j]:
            j += 1
        runs.append((i * hop / SR, j * hop / SR)); i = j
    else:
        i += 1
sp0 = next(i for i in range(len(silent)) if not silent[i]) * hop / SR
sp1 = (len(silent) - next(i for i in range(len(silent)) if not silent[::-1][i])) * hop / SR
gaps = [(a, b) for (a, b) in runs if b - a >= SIL_MIN and a > sp0 + .2 and b < sp1 - .2]
ALL = len(LINES)
DP = [k for k in range(ALL) if not LINES[k].get('clip')]   # the lines that are in the take
n = len(DP)
wts = np.array([weight(LINES[k][LANG]) for k in DP])
mean_gap = float(os.environ.get('MEAN_GAP', .3))
rate = (sp1 - sp0 - (n - 1) * mean_gap) / wts.sum()
exp_len = wts * rate
C = len(gaps)
mids = np.array([(a + b) / 2 for a, b in gaps]); glen = np.array([b - a for a, b in gaps])
starts = np.array([b for a, b in gaps]); ends = np.array([a for a, b in gaps])
INF = 1e18
# cost[k][c]: best cost with line k ending at gap c (line k+1 starts after it)
cost = np.full((n - 1, C), INF); back = np.zeros((n - 1, C), int)
gap_bonus = -float(os.environ.get('GAP_W', 2.2)) * np.log(glen / SIL_MIN)
for c in range(C):
    L = ends[c] - sp0
    cost[0, c] = ((L - exp_len[0]) / (.22 * exp_len[0] + .5)) ** 2 + gap_bonus[c]
for k in range(1, n - 1):
    for c in range(C):
        prev = np.arange(c)
        if not len(prev):
            continue
        L = ends[c] - starts[prev]
        cc = cost[k - 1, prev] + ((L - exp_len[k]) / (.22 * exp_len[k] + .5)) ** 2 + gap_bonus[c]
        j = int(np.argmin(cc)); cost[k, c] = cc[j]; back[k, c] = prev[j]
Llast = sp1 - starts
tot = cost[n - 2] + ((Llast - exp_len[n - 1]) / (.22 * exp_len[n - 1] + .5)) ** 2
c = int(np.argmin(tot)); bounds = [c]
for k in range(n - 2, 0, -1):
    c = back[k, c]; bounds.append(c)
bounds = bounds[::-1]
seg, SRC = {}, {}
for i, k in enumerate(DP):
    a = sp0 if i == 0 else starts[bounds[i - 1]]
    b = sp1 if i == n - 1 else ends[bounds[i]]
    seg[k] = (max(0, a - .04), b + .06); SRC[k] = x
print('take', round(len(x) / SR, 1), 's; speech', round(sp0, 2), '-', round(sp1, 2), '; gaps', C)
for i, k in enumerate(DP):
    a, b = seg[k]
    r = (b - a) / exp_len[i]
    flag = '  <-- check' if r < .65 or r > 1.5 else ''
    print(f'{k:2d} {a:7.2f} {b:7.2f} {b - a:5.2f}s x{r:4.2f} {LINES[k][LANG][:34]}{flag}')

# A line with 'trim' keeps only its opening words: its audio is cut in the pause after them.
for k in DP:
    tr = LINES[k].get('trim')
    if not tr:
        continue
    a, b = seg[k]; kept = tr[LANG]
    want = a + (b - a) * (weight(kept) - .6) / (weight(LINES[k][LANG]) - .6)
    y = x[int(a * SR):int(b * SR)]
    f = np.sqrt(np.convolve(y ** 2, np.ones(hop) / hop, 'same')[::hop] + 1e-12)
    quiet = 20 * np.log10(f / np.percentile(f, 95)) < SIL_DB
    runs, i = [], 0
    while i < len(quiet):
        j = i
        while j < len(quiet) and quiet[j] == quiet[i]:
            j += 1
        if quiet[i] and (j - i) * hop / SR >= .12:
            runs.append((a + i * hop / SR, a + j * hop / SR))
        i = j
    r0, r1 = min(runs, key=lambda r: abs((r[0] + r[1]) / 2 - want))
    seg[k] = (a, r0 + .08)
    LINES[k] = dict(LINES[k], **{LANG: kept})
    print(f'{k:2d} trimmed at {r0:.2f} (expected {want:.2f}): {kept}')


def speech_rms(sig, a, b):
    y = sig[int(a * SR):int(b * SR)]
    f = np.sqrt(np.convolve(y ** 2, np.ones(hop) / hop, 'same')[::hop] + 1e-12)
    return float(np.sqrt(np.mean(f[f > np.percentile(f, 95) * .1] ** 2)))


take_rms = float(np.median([speech_rms(x, *seg[k]) for k in DP]))
for k in range(ALL):
    if k in seg:
        continue
    y = read_any(os.path.join(HERE, LINES[k]['clip'].format(lang=LANG)))
    f = np.sqrt(np.convolve(y ** 2, np.ones(hop) / hop, 'same')[::hop] + 1e-12)
    on = np.nonzero(20 * np.log10(f / np.percentile(f, 95)) >= SIL_DB)[0]
    a, b = max(0, on[0] * hop / SR - .04), min(len(y) / SR, on[-1] * hop / SR + .06)
    y = y * take_rms / speech_rms(y, a, b)
    seg[k] = (a, b); SRC[k] = y
    print(f'{k:2d} {a:7.2f} {b:7.2f} {b - a:5.2f}s  own recording  {LINES[k][LANG][:34]}')
n = ALL

# ------------------------------------------------------------------ 2. the film's clock
# a fast cold open (one photograph per beat, a place name on each), then the brand card, then the narration
HOOK = PICKS.get('hook', [])
BEATL, HOOK_T0 = .6, .45
HOOK_END = HOOK_T0 + len(HOOK) * BEATL if HOOK else 0.0
BRAND_CUE = [round(HOOK_END + .05, 3), round(HOOK_END + 2.75, 3)] if HOOK else [.5, 3.0]
START = HOOK_END + 3.15 if HOOK else 3.4
keep = [k for k in range(n) if k not in SKIP]
Ls, Le = {}, {}
t = START
for i, k in enumerate(keep):
    a, b = seg[k]
    Ls[k], Le[k] = t, t + (b - a)
    nxt = keep[i + 1] if i + 1 < len(keep) else None
    if nxt is None:
        break
    gap = .45
    if LINES[nxt]['ch'] != LINES[k]['ch']:
        gap = 1.0
    if k == 1:
        gap = 1.4                         # the title holds
    if LINES[k].get('big'):
        gap = .7
    if nxt is not None and LINES[nxt].get('big'):
        gap = .45
    gap += float(PICKS.get('extra_after', {}).get(str(k), 0))
    t = Le[k] + gap
last = keep[-1]
END_T0 = Le[last] + .9
END_CARD_OUT = END_T0 + 11.5     # the end card (logo, contact) holds to the last frame
TOTAL = END_CARD_OUT
LEAD = .35
vs = {k: (HOOK_END if i == 0 else Ls[k] - LEAD) for i, k in enumerate(keep)}

def moving(sh, key, p, s0, s1):
    # every shot is horizontal and full width: footage from vframes/<key>/ (real speed, slowed only if the clip is short);
    # a photo with no clip fills the frame from its 16:9 crop in photos16/ with a slow push-in
    span = s1 - s0 + sh.get('xf', XF)
    if p.get('video') or key in VIDX:
        nf = VIDX[key]
        if p.get('vuse'): nf = max(12, int(nf * p['vuse']))  # only the start of a clip that zooms in too far later
        sh.update(img=f'vframes/{key}/f0001.jpg', vid=f'vframes/{key}/', nf=nf, rate=round(min(1.0, nf / 30 / span), 4),
                  k0=dict(z=1.03, fx=.5, fy=.5), k1=dict(z=1.03, fx=.5, fy=.5))
        if p.get('fit'):  # shown whole: the frame sits inside the picture area on a blurred copy of itself
            sh.update(fit=True, k0=dict(z=1.05, fx=.5, fy=.5), k1=dict(z=1.09, fx=.5, fy=.5))
        if p.get('vfy') is not None: sh['fy'] = p['vfy']
        if p.get('vcrop'):  # [zoom, fx, fy]: frame out part of the clip (a brand on a cup)
            vz, vfx, vfy = p['vcrop']; kk = dict(z=round(1.03 + (vz - 1) * 2, 3), fx=vfx, fy=vfy); sh.update(k0=kk, k1=dict(kk))
        if p.get('amb'): AMB.append((key, s0 - sh.get('xf', XF) / 2, span, p['amb']))
    elif p.get('fit'):
        pass  # the whole original photograph, as for any photo (no 16:9 crop that would cut the subject)
    elif os.path.exists(os.path.join(HERE, 'photos16', key + '.jpg')):
        sh.update(img=f'photos16/{key}.jpg', fill=True, k0=dict(z=1.03, fx=.5, fy=.5), k1=dict(z=1.15, fx=.5, fy=.5))
    sh.pop('maxup', None) if sh.get('vid') or sh.get('fill') else None

shots = []
for i, h in enumerate(HOOK):
    p = LIB[h['key']]
    s0 = HOOK_T0 + i * BEATL
    fx, fy = p.get('fx', .5), p.get('fy', .5)
    z0 = 1.02 + .02 * (i % 3)
    shots.append(dict(img='photos_long/' + h['key'] + '.jpg', s=round(s0, 3), e=round(s0 + BEATL, 3), xf=.001,
                      k0=dict(z=z0, fx=fx, fy=fy), k1=dict(z=z0 + .1, fx=fx + (.02 if i % 2 else -.02), fy=fy),
                      by=p['by'], lic=p['lic'], note=p['note_' + LANG]))
    moving(shots[-1], h['key'], p, s0, s0 + BEATL)
hooks = [dict(s=round(HOOK_T0 + i * BEATL, 3), e=round(HOOK_T0 + (i + 1) * BEATL, 3), label=h[LANG]) for i, h in enumerate(HOOK)]
for i, k in enumerate(keep):
    a = vs[k]
    b = vs[keep[i + 1]] if i + 1 < len(keep) else END_CARD_OUT + .5
    keys = SHOTS_FOR.get(k, [])
    if isinstance(keys, dict): keys = keys[LANG]  # per-language shot order
    assert keys, f'line {k} has no shots'
    m = len(keys)
    # A shot given as {key, zh, ms} starts when its phrase is spoken (estimated from the text's weight).
    txt = LINES[k][LANG]; low = txt.lower(); bounds = [a]
    for j in range(1, m):
        it = keys[j]
        if isinstance(it, dict):
            pos = low.find(it[LANG].lower()); assert pos >= 0, (k, it[LANG])
            fr = (weight(txt[:pos]) - .6) / (weight(txt) - .6)
            bounds.append(Ls[k] + (Le[k] - Ls[k]) * fr - .1)
        else:
            bounds.append(a + (b - a) * j / m)
    bounds.append(b)
    for j, it in enumerate(keys):
        key = it if isinstance(it, str) else it['key']
        p = LIB[key]
        s0, s1 = bounds[j], bounds[j + 1]
        assert s1 - s0 > .35, (k, key, s1 - s0)
        mv = p.get('move') or ['in', 'out', 'left', 'right'][len(shots) % 4]
        fx, fy = p.get('fx', .5), p.get('fy', .5)
        z0, z1 = p.get('z', [1.04, 1.13] if mv == 'in' else [1.13, 1.04] if mv == 'out' else [1.12, 1.12])
        dx = {'left': .05, 'right': -.05}.get(mv, 0)
        sh = dict(img='photos_long/' + key + '.jpg', s=round(s0, 3), e=round(s1, 3),
                  k0=dict(z=z0, fx=fx + dx / 2, fy=fy), k1=dict(z=z1, fx=fx - dx / 2, fy=fy),
                  by=p['by'], lic=p['lic'], note=p['note_' + LANG], **({'xf': .35} if isinstance(it, dict) else {}))
        if p.get('maxup'): sh['maxup'] = p['maxup']
        moving(sh, key, p, s0, s1)
        shots.append(sh)

places = []
chs = []
for i, k in enumerate(keep):
    ch = LINES[k]['ch']
    if not chs or chs[-1]['id'] != ch:
        chs.append(dict(id=ch, s=vs[k], e=None))
    chs[-1]['e'] = vs[keep[i + 1]] if i + 1 < len(keep) else END_CARD_OUT
for c in chs:
    lab = CHAPTERS[c['id']]
    if lab:
        places.append(dict(s=round(c['s'], 3), e=round(min(c['e'], c['s'] + 7.5), 3), label=lab[0 if LANG == 'zh' else 1], en=lab[2]))

big = next(k for k in keep if LINES[k].get('big'))
after = keep[keep.index(big) + 1]
night = keep[keep.index(after) + 1]
cues = dict(title=[round(Ls[1] - .15, 3), round(Ls[2] + .4, 3)], dm=dict(q=round(Ls[big], 3), rows=round(Ls[after], 3), end=round(vs[night] - .2, 3)),
            end=round(END_T0, 3), brand=BRAND_CUE)
# the big map under line 2: each word appears as it is said (its place in the line, as a share of the line's length)
if 2 in Ls:
    txt2 = LINES[2][LANG]; low = txt2.lower(); d2 = Le[2] - Ls[2]
    words = []
    for key, w in MAPWORDS[LANG]:
        pos = low.find(w.lower())
        assert pos >= 0, (w, txt2)
        words.append(dict(key=key, label=w, t=round(Ls[2] + d2 * pos / len(txt2) - .1, 3)))
    cues['map'] = dict(s=round(Ls[2] + .15, 3), e=round(Le[2] + .7, 3), words=words)
calls = []
for k, c in CALLOUTS.items():
    if k in Ls:
        big_, small_ = (c[0], c[1]) if LANG == 'zh' else (c[2], c[3])
        calls.append(dict(s=round(Ls[k] + .25, 3), e=round(Le[k] + .55, 3), big=big_, small=small_))
tour = [dict(id=c['id'], s=round(c['s'], 3), e=round(c['e'], 3), lon=TOWNS[c['id']][0], lat=TOWNS[c['id']][1]) for c in chs if c['id'] in TOWNS]
lines_out = [dict(s=round(Ls[k], 3), e=round(Le[k], 3), text=LINES[k][LANG].strip('“”"'), **({'big': True} if LINES[k].get('big') else {})) for k in keep]

js = (f'// generated by tools/build_long.py from the {LANG} narration take — do not edit by hand\n'
      f'const LANG = {json.dumps(LANG)};\nconst FPS = 30;\nconst TOTAL = {TOTAL:.3f};\nconst END_CARD_OUT = {END_CARD_OUT:.3f};\n'
      f'const LINES = {json.dumps(lines_out, ensure_ascii=False, indent=0)};\n'
      f'const PLACES = {json.dumps(places, ensure_ascii=False, indent=0)};\n'
      f'const SHOTS = {json.dumps(shots, ensure_ascii=False, indent=0)};\n'
      f'const CUES = {json.dumps(cues, ensure_ascii=False)};\n'
      f'const HOOKS = {json.dumps(hooks, ensure_ascii=False)};\n'
      f'const CALLS = {json.dumps(calls, ensure_ascii=False, indent=0)};\n'
      f'const TOUR = {json.dumps(tour)};\n'
      f'const STR = {json.dumps(STR[LANG], ensure_ascii=False, indent=0)};\n')
open(os.path.join(HERE, f'long_{LANG}.js'), 'w').write(js)
json.dump(dict(total=TOTAL, end_card_out=END_CARD_OUT, end_t0=END_T0, hook=dict(t0=HOOK_T0, beat=BEATL, n=len(HOOK), end=HOOK_END), brand=BRAND_CUE, start=START, chapters=[dict(c, s=round(c['s'], 3), e=round(c['e'], 3)) for c in chs],
               lines=lines_out, cues=cues), open(os.path.join(HERE, f'long_{LANG}.json'), 'w'), ensure_ascii=False, indent=1)

# ------------------------------------------------------------------ 3. the narration track
N = int(TOTAL * SR)
out = np.zeros(N)
for k in keep:
    a, b = seg[k]
    clip = SRC[k][int(a * SR):int(b * SR)].copy()
    f = int(.012 * SR); clip[:f] *= np.linspace(0, 1, f); clip[-f * 3:] *= np.linspace(1, 0, f * 3)
    i0 = int(Ls[k] * SR); out[i0:i0 + len(clip)] += clip[:N - i0]
write_wav(os.path.join(HERE, 'audio', f'long_narr_{LANG}.wav'), out / (np.max(np.abs(out)) + 1e-9) * .89)
amb = np.zeros(N)  # the footage's own sound (waves, engines, fireworks), mixed under narration and music at encode
for key, t0, span, gain in AMB:
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', os.path.join(HERE, 'videos_long', key + '.mp4'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)[:int(span * SR)]
    f = min(len(x) // 3, int(.6 * SR)); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    i0 = max(0, int(t0 * SR)); x = x[:N - i0]; amb[i0:i0 + len(x)] += x * gain
write_wav(os.path.join(HERE, 'audio', f'long_amb_{LANG}.wav'), amb)
print(f'{LANG}: {len(keep)} lines, {len(shots)} shots, total {TOTAL:.1f}s ({int(TOTAL // 60)}:{TOTAL % 60:04.1f})')
