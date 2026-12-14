"""Original score for the long Perak film, synthesised with numpy (no samples, no AI music).

usage: python3 music_long.py zh|ms
reads  long_<lang>.json (the film's clock, from tools/build_long.py) and audio/long_narr_<lang>.wav
writes audio/long_score_<lang>.wav (music + ambience, levelled) and audio/long_mix_<lang>.wav (with the voice)

Shape: a 100 bpm cold open with a hit on every cut and a boom on the logo; then a groove whose
weight follows the chapters (out for the castle and the cave, full along the coast); the sounds of
each place under it (kopitiam, temple bell, rain, forest, sea, night market); a finale that swells
under the end card. The score is pushed down while the voice speaks and comes up in the gaps.
"""
import json, os, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

LANG = sys.argv[1] if len(sys.argv) > 1 else 'zh'
HERE = os.path.dirname(os.path.abspath(__file__))
CLK = json.load(open(os.path.join(HERE, f'long_{LANG}.json')))
SR = 44100
DUR = CLK['total']
N = int(DUR * SR)
BEAT = CLK['hook']['beat'] if CLK['hook']['n'] else .6      # 100 bpm: the hook cuts land on the beat
T0 = CLK['hook']['t0'] if CLK['hook']['n'] else .45
HOOK_END = CLK['hook']['end']
START = CLK['start']
END_T0 = CLK['end_t0']
SETTLE = min(END_T0 + 8.8, DUR - 1.5)          # the finale melody is done: one held chord to the last frame
rng = np.random.default_rng(11)


def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def ix(t): return int(round(t * SR))
def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def noise(n): return rng.standard_normal(n)


def add(bus, t0, sig, pan=0.0, gain=1.0):
    i0 = ix(t0)
    if i0 >= N or gain == 0:
        return
    if i0 < 0:
        sig, i0 = sig[-i0:], 0
    sig = sig[:N - i0] * gain
    a = (pan + 1) * np.pi / 4
    bus[0, i0:i0 + len(sig)] += sig * np.cos(a)
    bus[1, i0:i0 + len(sig)] += sig * np.sin(a)


def window(n, fi, fo):
    w = np.ones(n)
    a, b = min(n, int(fi * SR)), min(n, int(fo * SR))
    if a: w[:a] = np.linspace(0, 1, a)
    if b: w[-b:] *= np.linspace(1, 0, b)
    return w


# ------------------------------------------------------------------ instruments (cached)
_cache = {}
def cached(key, fn):
    if key not in _cache: _cache[key] = fn()
    return _cache[key]


def pad_note(f, dur, att=.9, rel=1.8):
    n = int((dur + rel) * SR); t = np.arange(n) / SR
    env = np.minimum(1, t / att) ** 1.5 * np.where(t < dur, 1.0, np.clip(1 - (t - dur) / rel, 0, 1) ** 2)
    sig = np.zeros(n)
    for det in (-.0028, 0, .0033):
        ph = 2 * np.pi * np.cumsum(f * (1 + det) * (1 + .0018 * np.sin(2 * np.pi * 4.4 * t))) / SR
        for h in range(1, 6):
            sig += np.sin(h * ph + rng.uniform(0, 6)) / h ** 1.8
    return sig * env / 6


def pluck(m, dur=1.3):
    """a bright plucked string (gambus / guitar), additive with fast-decaying upper partials"""
    def mk():
        f = hz(m); n = int(dur * SR); t = np.arange(n) / SR
        s = np.zeros(n)
        for h, a in ((1, 1), (2, .55), (3, .35), (4, .22), (5, .12), (6, .08), (7, .05)):
            s += a * np.sin(2 * np.pi * f * h * t * (1 + .0007 * h)) * np.exp(-t * (2.2 + 1.6 * h))
        s *= np.minimum(1, t / .002); s[-800:] *= np.linspace(1, 0, 800)
        return lp(s, 5000) * .45
    return cached(('pl', m, dur), mk)


def keys(m, dur=2.6):
    def mk():
        f = hz(m); n = int(dur * SR); t = np.arange(n) / SR
        s = np.zeros(n)
        for h, a in ((1, 1), (2, .42), (3, .2), (4, .1), (5, .05)):
            s += a * np.sin(2 * np.pi * f * h * t * (1 + .0004 * h * h)) * np.exp(-t * (1.0 + .55 * h))
        s *= np.minimum(1, t / .006); s[-3000:] *= np.linspace(1, 0, 3000)
        return lp(s, 4200) * .5
    return cached(('k', m, dur), mk)


def bell(f, dur=3.5, decay=1.5):
    def mk():
        n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
        for r, a, d in ((1, 1, 1), (2.76, .5, 1.6), (5.4, .25, 2.4), (8.93, .12, 3.4), (2.0, .2, 1.2)):
            s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d / decay)
        return s * np.minimum(1, t / .004) * .35
    return cached(('b', round(f, 2), dur, decay), mk)


def temple_bell(f=98.0, dur=7.0):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for r, a, d in ((.5, .6, .35), (1, 1, .5), (1.19, .55, .7), (1.56, .4, .9), (2.0, .35, 1.1), (2.66, .25, 1.4), (3.01, .15, 1.8)):
        s += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) * (1 + .15 * np.sin(2 * np.pi * .9 * t * r))
    return s * np.minimum(1, t / .006) * .3


def bass(m, dur):
    def mk():
        f = hz(m); n = int((dur + .25) * SR); t = np.arange(n) / SR
        env = np.minimum(1, t / .01) * np.where(t < dur, np.exp(-t * .9), np.exp(-dur * .9) * np.clip(1 - (t - dur) / .25, 0, 1))
        s = np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t) + .12 * np.sin(6 * np.pi * f * t)
        return lp(s * env, 900) * .55
    return cached(('ba', m, round(dur, 3)), mk)


def kick(f0=120, f1=46, dur=.42, click=.25):
    def mk():
        n = int(dur * SR); t = np.arange(n) / SR
        f = f1 + (f0 - f1) * np.exp(-t * 28)
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7.5)
        c = hp(noise(n), 2000) * np.exp(-t * 300) * click
        return (s + c) * .9
    return cached(('kick', f0, f1, dur, click), mk)


def tom(f0, dur=.5):
    def mk():
        n = int(dur * SR); t = np.arange(n) / SR
        f = f0 * (1 + .6 * np.exp(-t * 30))
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 6) * .8 + lp(noise(n), 1800) * np.exp(-t * 40) * .15
    return cached(('tom', f0, dur), mk)


def clap():
    def mk():
        n = int(.35 * SR); t = np.arange(n) / SR
        e = np.zeros(n)
        for d in (0, .011, .022):
            e += (t >= d) * np.exp(-np.clip(t - d, 0, None) * (90 if d < .02 else 18))
        return bp(noise(n), 900, 5200) * e * .5
    return cached('clap', mk)


def shaker():
    def mk():
        n = int(.09 * SR); t = np.arange(n) / SR
        return hp(noise(n), 6000) * np.minimum(1, t / .012) * np.exp(-t * 55) * .5
    return cached('sh', mk)


def boom():
    n = int(3.2 * SR); t = np.arange(n) / SR
    f = 34 + 80 * np.exp(-t * 9)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.4)
    wash = hp(noise(n), 3000) * np.exp(-t * 1.6) * .18 + bp(noise(n), 400, 2400) * np.exp(-t * 5) * .25
    return (s + wash) * np.minimum(1, t / .003)


def riser(dur):
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    x = noise(n); out = np.zeros(n); seg = int(.05 * SR)
    for i in range(0, n, seg):           # a band of noise sweeping upwards, growing louder
        fc = 300 + 5200 * u[i] ** 2
        out[i:i + seg] = bp(x[max(0, i - 2000):i + seg], fc * .7, min(fc * 1.5, 18000))[-len(out[i:i + seg]):]
    return out * u ** 2.2 * .5


def whoosh(dur=.7):
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    return bp(noise(n), 500, 6000) * np.sin(np.pi * u) ** 2 * u * .35


def chirp_bird(f0, f1, d):
    n = int(d * SR); t = np.arange(n) / SR
    f = np.linspace(f0, f1, n) * (1 + .04 * np.sin(2 * np.pi * 38 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2


# ------------------------------------------------------------------ the plan
CH = {   # root (bass, MIDI) and voicing
    'D': (38, [57, 62, 66, 69]), 'A': (45, [57, 61, 64, 69]), 'Bm': (47, [54, 59, 62, 66]), 'G': (43, [55, 59, 62, 67]),
    'Em': (40, [55, 59, 62, 64]), 'F#m': (42, [57, 61, 64, 66]), 'D/F#': (42, [57, 62, 66, 69]), 'Dmaj9': (38, [57, 61, 64, 66, 69]),
    'Gmaj7': (43, [55, 59, 62, 66]),
}
PROG = {'bright': ['D', 'A', 'Bm', 'G'], 'dark': ['Bm', 'G', 'Em', 'F#m'], 'warm': ['G', 'D/F#', 'Em', 'A']}
# chapter: (mood, drive 0..1)   drive: 0 pads only, .3 + pulse, .5 + arps and bass, .7 + clap and shaker, .9 + melody
PLAN = {
    'open': ('warm', .35), 'kinta': ('bright', .75), 'kellie': ('dark', .3), 'ipoh': ('warm', .6), 'cave': ('dark', .15),
    'kampar': ('bright', .7), 'tapah': ('bright', .65), 'kk': ('warm', .55), 'lenggong': ('dark', .45), 'belum': ('dark', .5),
    'taiping': ('warm', .5), 'sepetang': ('bright', .75), 'remis': ('bright', .8), 'segari': ('bright', .75), 'lumut': ('bright', .85),
    'pangkor': ('bright', .92), 'sitiawan': ('warm', .6), 'telok': ('bright', .85), 'produce': ('warm', .7), 'people': ('warm', .55), 'end': ('bright', 1.0),
}
chapters = CLK['chapters']
def chapter_at(t):
    for c in chapters:
        if c['s'] <= t < c['e']:
            return c['id']
    return 'end' if t >= chapters[-1]['s'] else 'open'


dm = CLK['cues']['dm']
def drive_at(t):
    ch = chapter_at(t)
    d = PLAN[ch][1]
    if dm['q'] - .8 <= t < dm['rows']:          # "吃饱了吗？" lands in the open
        d = .05
    if t >= SETTLE:                               # the last seconds: the music settles
        d = .3
    return d


music = np.zeros((2, N))
drums = np.zeros((2, N))
amb = np.zeros((2, N))

# ---- 1. the cold open: a hit on every cut, a rising bell line, a riser into the boom on the logo
nh = CLK['hook']['n']
PENTA = [74, 76, 78, 81, 83, 86, 88, 90, 93, 95]
for i in range(nh):
    t = T0 + i * BEAT
    add(drums, t, kick(130, 44, .5, .4), gain=.95 if i % 2 == 0 else .7)
    add(drums, t, tom([196, 147, 175, 131][i % 4]), pan=[-.4, .3, -.2, .4][i % 4], gain=.35)
    add(drums, t + BEAT / 2, shaker(), pan=.3, gain=.5)
    add(music, t, bell(hz(PENTA[min(i, len(PENTA) - 1)]), 2.4, 1.0), pan=(i % 3 - 1) * .4, gain=.16)
    add(music, t, pluck(PENTA[min(i, len(PENTA) - 1)] - 12), pan=-(i % 3 - 1) * .3, gain=.22)
    if i % 2 == 0:
        add(music, t, bass(38 if i % 4 == 0 else 45, BEAT * 1.8), gain=.5)
if nh:
    add(drums, T0, riser(HOOK_END - T0), gain=.55)
    add(drums, HOOK_END, boom(), gain=1.25)
    # the logo: a wide chord held under the card, a shimmer of bells
    for j, m in enumerate(CH['Dmaj9'][1] + [74, 81]):
        add(music, HOOK_END, pad_note(hz(m), START - HOOK_END + .3, att=.25, rel=2.0), pan=(j / 6 - .5) * 1.2, gain=.11)
    add(music, HOOK_END, bass(26, 2.6), gain=.6)
    for j, m in enumerate([86, 90, 93, 98]):
        add(music, HOOK_END + .12 + j * .09, bell(hz(m), 4.0, 1.8), pan=(j - 1.5) * .35, gain=.08)

# ---- 2. the groove under the narration: bars on the 100 bpm grid
BAR = 4 * BEAT
b0 = int(np.ceil((START - 1.2 - T0) / BAR))
bars = []
k = b0
while T0 + k * BAR < DUR:
    bars.append(T0 + k * BAR); k += 1
run_mood, run_i = None, 0
prev_chord = None
mel_motif = [(0, 2), (1, 4), (1.5, 5), (2, 4), (3, 2)]    # (beat, degree in the pentatonic) over each bar
SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83]
for bi, bt in enumerate(bars):
    ch = chapter_at(bt + .01)
    mood, _ = PLAN[ch]
    if bt >= END_T0 - .2:
        mood = 'bright'
    if mood != run_mood:
        run_mood, run_i = mood, 0
    name = PROG[mood][run_i % 4]; run_i += 1
    if bt >= END_T0 + 2 * BAR:                    # the end card: land and stay home
        name = 'Dmaj9' if (bi % 2 == 0) else 'Gmaj7'
    root, voice = CH[name]
    d = drive_at(bt + BEAT)
    # pads (always), a little thicker as the drive rises
    for j, m in enumerate(voice):
        add(music, bt, pad_note(hz(m), BAR, att=.6, rel=1.4), pan=(j / (len(voice) - 1) - .5) * .9, gain=.075 * (.7 + .5 * d))
    for beat in range(4):
        t = bt + beat * BEAT
        dd = drive_at(t)
        if dd >= .3:      # pulse: a soft kick on 1 and 3 (and the "and" of 4 when it drives)
            if beat in (0, 2):
                add(drums, t, kick(), gain=.42 + .35 * dd)
            if beat == 3 and dd >= .8:
                add(drums, t + BEAT / 2, kick(110, 48, .3, .2), gain=.3)
        if dd >= .5:      # bass on the root, eighths pushing on the last beat
            if beat in (0, 2):
                add(music, t, bass(root if root < 46 else root - 12, BEAT * 1.6), gain=.42 * dd)
            if beat == 3 and dd >= .7:
                add(music, t + BEAT / 2, bass((root if root < 46 else root - 12) + 12, BEAT * .45), gain=.25 * dd)
        if dd >= .7:      # clap on 2 and 4, shaker on the sixteenths
            if beat in (1, 3):
                add(drums, t, clap(), pan=.05, gain=.32 * dd)
            for s16 in range(4):
                add(drums, t + s16 * BEAT / 4, shaker(), pan=.35, gain=(.22 if s16 % 2 else .12) * dd)
        elif dd >= .45 and beat in (1, 3):
            add(drums, t + BEAT / 2, shaker(), pan=.35, gain=.25)
        if dd >= .45:     # plucked arpeggio, eighths
            notes = sorted(set([m + 12 if m < 62 else m for m in voice]))
            for e in range(2):
                m = notes[(beat * 2 + e + bi) % len(notes)]
                add(music, t + e * BEAT / 2 + rng.uniform(-.006, .006), pluck(m), pan=rng.uniform(-.4, .4),
                    gain=.2 * min(1, dd + .1) * (1.0 if e == 0 else .75))
    if d >= .88:          # the coast and the finale: a short pentatonic hook on felt piano
        for (b_, deg) in mel_motif:
            m = SCALE[(deg + (bi % 2) * 2) % len(SCALE)]
            add(music, bt + b_ * BEAT, keys(m + 12), pan=.15, gain=.13)
    # a whoosh into each new chapter (where the place name appears)
for c in chapters[1:]:
    if c['s'] > START:
        add(drums, c['s'] - .55, whoosh(.7), pan=rng.uniform(-.3, .3), gain=.5)

# the finale: a long melody over the end card, then a held chord to the end
FIN = [(0, 74), (1, 78), (2, 81), (3, 83), (4, 81), (5.5, 78), (6, 76), (8, 74), (9, 78), (10, 81), (11, 86), (12, 83), (13.5, 81), (14, 78)]
for (b_, m) in FIN:
    add(music, END_T0 + .2 + b_ * BEAT, keys(m, 3.2), pan=.1, gain=.26)
    add(music, END_T0 + .2 + b_ * BEAT, keys(m + 12, 2.0), pan=-.2, gain=.05)
for j, m in enumerate([86, 90, 93]):
    add(music, END_T0 + .1 + j * .08, bell(hz(m), 5.0, 2.0), pan=(j - 1) * .4, gain=.12)
for j, m in enumerate(CH['Dmaj9'][1] + [74, 78]):
    add(music, SETTLE, pad_note(hz(m), DUR - SETTLE, att=1.5, rel=2.5), pan=(j / 6 - .5) * 1.1, gain=.09)
add(music, SETTLE, bass(26, 5.0), gain=.4)

# ------------------------------------------------------------------ 3. the places
def span(cid):
    c = [c for c in chapters if c['id'] == cid]
    return (c[0]['s'], c[-1]['e']) if c else None

def bed(a, b, sig_fn, gain, pan=0, fi=1.0, fo=1.2):
    n = ix(b - a)
    if n <= 0: return
    add(amb, a, sig_fn(n) * window(n, fi, fo), pan=pan, gain=gain)

sp = span('kinta')        # the dredge: a slow metal clank in the distance
if sp:
    for t in np.arange(sp[0] + .3, sp[1] - .5, BEAT * 2):
        add(amb, t, bell(rng.uniform(310, 360), .9, .25), pan=-.5, gain=.035)
sp = span('ipoh')         # kopitiam: a pour, spoons, the room
if sp:
    n = ix(2.6); add(amb, sp[0] + .4, bp(noise(n), 500, 2500) * window(n, .15, .5), pan=.1, gain=.04)
    for t in sp[0] + np.array([3.1, 3.25, 6.8]):
        add(amb, t, bell(rng.choice([2900, 3400, 3100]), 1.2, .25), pan=.25, gain=.05)
    bed(sp[0], sp[1], lambda n: bp(noise(n), 150, 900), .009)
for cid, f in (('cave', 98.0), ('pangkor', 110.0), ('sitiawan', 92.0), ('remis', 104.0)):      # temple bells
    sp = span(cid)
    if sp:
        add(amb, sp[0] + (.3 if cid == 'cave' else 3.0), temple_bell(f, 7.0), gain=.12)
for cid in ('tapah', 'lenggong', 'belum'):   # forest: insects and birds; water at the falls
    sp = span(cid)
    if not sp: continue
    tt = lambda n: np.arange(n) / SR
    bed(sp[0], sp[1], lambda n: bp(noise(n), 4800, 6800) * (.6 + .4 * np.sin(2 * np.pi * 7 * tt(n))), .016, pan=.4)
    for _ in range(int((sp[1] - sp[0]) * 2.5)):
        t = rng.uniform(*sp); f0 = rng.uniform(1400, 3600)
        add(amb, t, chirp_bird(f0, f0 * rng.uniform(1.1, 1.5), rng.uniform(.08, .2)), pan=rng.uniform(-.8, .8), gain=.028)
    if cid == 'tapah':
        bed(sp[0] + 1.5, sp[1], lambda n: lp(hp(noise(n), 300), 5000), .03, pan=-.2)
    if cid == 'belum':
        add(amb, sp[0] + 1.2, chirp_bird(700, 520, .35), pan=-.5, gain=.05)     # a hornbill, far away
        add(amb, sp[0] + 1.65, chirp_bird(720, 500, .35), pan=-.5, gain=.04)
sp = span('taiping')      # rain
if sp:
    bed(sp[0], sp[1], lambda n: lp(hp(noise(n), 900), 7000) * .6 + lp(noise(n), 600) * .4, .055, pan=-.2)
    for _ in range(int((sp[1] - sp[0]) * 12)):
        add(amb, rng.uniform(*sp), bell(rng.uniform(1800, 4200), .12, .02), pan=rng.uniform(-.9, .9), gain=.011)
coast = [span(c) for c in ('sepetang', 'remis', 'lumut', 'pangkor', 'sitiawan')]
coast = [c for c in coast if c]
if coast:                 # the sea, all along the coast, with gulls
    a, b = min(c[0] for c in coast), max(c[1] for c in coast)
    def waves(n):
        tt = np.arange(n) / SR
        return lp(noise(n), 900) * (.35 + .65 * np.clip(np.sin(2 * np.pi * tt / 3.6), 0, 1) ** 2)
    bed(a, b, waves, .07, pan=-.1, fi=1.5, fo=1.5)
    for _ in range(int((b - a) / 3)):
        t = rng.uniform(a, b); f0 = rng.uniform(1700, 2300)
        for r in range(rng.integers(2, 4)):
            add(amb, t + r * .22, chirp_bird(f0, f0 * .72, .2), pan=rng.uniform(-.8, .8), gain=.02)
sp = span('lumut')        # the ferry's horn
if sp:
    n = ix(1.6); tt = np.arange(n) / SR
    horn = (np.sin(2 * np.pi * 147 * tt) + .5 * np.sin(2 * np.pi * 294 * tt) + .2 * np.sin(2 * np.pi * 441 * tt)) * window(n, .15, .6)
    add(amb, sp[0] + .8, lp(horn, 1200), pan=.3, gain=.035)
sp = span('people')       # night market: a warm murmur, plates and glasses
if sp:
    def murmur(n):
        tt = np.arange(n) / SR
        return bp(noise(n), 250, 1200) * (.7 + .3 * np.sin(2 * np.pi * .7 * tt) * np.sin(2 * np.pi * 1.9 * tt))
    bed(sp[0], sp[1], murmur, .012)
    for t in rng.uniform(sp[0], sp[1], 14):
        add(amb, t, bell(rng.uniform(2600, 3600), .9, .2), pan=rng.uniform(-.8, .8), gain=.02)

# ------------------------------------------------------------------ 4. space, level, mix
def reverb_ir(sec, seed):
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-t * 6.9 / sec)
    return lp(ir, 5000) / np.sqrt(np.sum(ir ** 2))

music = music * .78 + np.vstack([fftconvolve(music[0], reverb_ir(2.6, 1))[:N], fftconvolve(music[1], reverb_ir(2.6, 2))[:N]]) * .45
drums = drums * .92 + np.vstack([fftconvolve(drums[0], reverb_ir(.9, 5))[:N], fftconvolve(drums[1], reverb_ir(.9, 6))[:N]]) * .18
amb = amb * .85 + np.vstack([fftconvolve(amb[0], reverb_ir(1.4, 3))[:N], fftconvolve(amb[1], reverb_ir(1.4, 4))[:N]]) * .3
score = music + drums * .8 + amb


def read_wav(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
        if w.getnchannels() == 2: x = x.reshape(-1, 2).mean(1)
        return x, w.getframerate()


def write_wav(p, x):
    x = np.clip(x, -1, 1)
    with wave.open(p, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x.T * 32767).astype(np.int16).tobytes())


def movrms(x, sec):
    w = int(sec * SR); c = np.cumsum(np.concatenate([[0.0], x ** 2])); m = (c[w:] - c[:-w]) / w
    m = np.concatenate([np.full(w // 2, m[0]), m, np.full(len(x) - len(m) - w // 2, m[-1])])
    return np.sqrt(m + 1e-12)


def smooth(x, sec):
    w = int(sec * SR); c = np.cumsum(np.concatenate([[0.0], x])); m = (c[w:] - c[:-w]) / w
    return np.concatenate([np.full(w // 2, m[0]), m, np.full(len(x) - len(m) - w // 2, m[-1])])


voice, sr = read_wav(os.path.join(HERE, 'audio', f'long_narr_{LANG}.wav'))
assert sr == SR
vb = np.zeros(N); vb[:min(N, len(voice))] = hp(voice, 80)[:N]
vb = vb / (np.max(np.abs(vb)) + 1e-9) * .8
talk = np.clip(smooth((movrms(vb, .05) > .01).astype(float), 1.2) * 1.8, 0, 1)
speech_rms = np.sqrt(np.mean(vb[talk > .9] ** 2))
# the score sits ~9 dB under the voice while it speaks and ~2 dB under in the gaps;
# the cold open and the logo play at full level
mus = score.mean(0)
mr = movrms(mus, 1.0)
local = np.maximum(movrms(vb, 2.5), speech_rms * .3)
target = talk * local * 10 ** (-9.0 / 20) + (1 - talk) * speech_rms * 10 ** (-2.0 / 20)
gain_db = 20 * np.log10(np.clip(target / mr, 10 ** (-14 / 20), 10 ** (12 / 20)))
gain = 10 ** (smooth(gain_db, 1.0) / 20)
hook_zone = np.zeros(N); hook_zone[:ix(START - .3)] = 1
hook_zone = smooth(hook_zone, .4)
ref_hook = speech_rms * 10 ** (1.0 / 20) / (np.median(mr[ix(T0):ix(max(T0 + .5, START - .5))]) + 1e-9)
gain = gain * (1 - hook_zone) + ref_hook * hook_zone
fade = np.ones(N)
fade[:ix(T0)] = 0
fo0 = ix(DUR - 4.0); fade[fo0:] = np.linspace(1, 0, N - fo0) ** 1.5
score = score * gain * fade

write_wav(os.path.join(HERE, 'audio', f'long_score_{LANG}.wav'), score / (np.max(np.abs(score)) + 1e-9) * .7)
mix = score + np.vstack([vb, vb])
mix = mix / (np.max(np.abs(mix)) + 1e-9) * .95
write_wav(os.path.join(HERE, 'audio', f'long_mix_{LANG}.wav'), mix)
print(f'{LANG}: score + mix written, {DUR:.1f} s')
