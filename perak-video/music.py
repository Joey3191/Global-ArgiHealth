"""Original score + sound design for 《银色的地方》, synthesised from scratch with numpy.

Writes audio/score.wav (music + ambience) and audio/mix.wav (score ducked under the narration).
With REAL=1 it writes audio/mix_real.wav: the same mix run on to 99 s for the photo version.
With NOVOICE=1 (the photo version, no narration) it writes audio/score_real.wav instead:
the score levelled on its own and run on to DUR (99 s, under the closing credits).
"""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve, lfilter
import wave, os

SR = 44100
NOVOICE = os.environ.get('NOVOICE') == '1'
REAL = os.environ.get('REAL') == '1'      # photo version with narration: runs on under the credits
DUR = 99.0 if (NOVOICE or REAL) else 93.0
N = int(SR * DUR)
OFF = 3.0                     # narration starts here
BEAT = 60 / 72                # 72 bpm
rng = np.random.default_rng(7)
HERE = os.path.dirname(os.path.abspath(__file__))


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def ix(t):
    return int(round(t * SR))


def lp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'low', fs=SR, output='sos'), x)


def hp(x, fc, order=2):
    return sosfilt(butter(order, fc, 'high', fs=SR, output='sos'), x)


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], 'band', fs=SR, output='sos'), x)


def add(bus, t0, sig, pan=0.0, gain=1.0):
    """Mix a mono signal into a stereo bus at time t0 with constant-power pan."""
    i0 = ix(t0)
    if i0 >= N:
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    sig = sig[: N - i0] * gain
    a = (pan + 1) * np.pi / 4
    bus[0, i0:i0 + len(sig)] += sig * np.cos(a)
    bus[1, i0:i0 + len(sig)] += sig * np.sin(a)


# ------------------------------------------------------------------ instruments
def pad_note(f, dur, att=1.6, rel=2.2):
    n = int((dur + rel) * SR)
    t = np.arange(n) / SR
    env = np.minimum(1, t / att) ** 1.5
    env *= np.where(t < dur, 1.0, np.clip(1 - (t - dur) / rel, 0, 1) ** 2)
    sig = np.zeros(n)
    for det in (-0.0025, 0.0, 0.0031):
        ff = f * (1 + det)
        vib = 1 + 0.0018 * np.sin(2 * np.pi * 4.6 * t + rng.uniform(0, 6))
        ph = 2 * np.pi * np.cumsum(ff * vib) / SR
        for h in range(1, 7):
            sig += np.sin(h * ph + rng.uniform(0, 6)) / h ** 1.7
    trem = 1 + 0.08 * np.sin(2 * np.pi * 0.23 * t + rng.uniform(0, 6))
    return sig * env * trem / 6


def pluck(f, dur=2.2, bright=0.5):
    """Karplus-Strong string, like a nylon guitar / gambus."""
    n = int(dur * SR)
    P = max(2, int(round(SR / f)))
    burst = rng.uniform(-1, 1, P)
    burst = lfilter([bright, 1 - bright], [1], burst)
    x = np.zeros(n)
    x[:P] = burst
    g = 0.996
    a = np.zeros(P + 2)
    a[0] = 1
    a[P] = -g / 2
    a[P + 1] = -g / 2
    y = lfilter([1], a, x)
    y = lp(y, 3200)
    fade = np.ones(n)
    fade[-2000:] = np.linspace(1, 0, 2000)
    return y * fade * 0.8


def bell(f, dur=4.0, decay=1.6):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for ratio, amp, dk in ((1, 1, 1), (2.76, .5, 1.6), (5.40, .25, 2.4), (8.93, .12, 3.4), (2.0, .2, 1.2)):
        sig += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t * dk / decay)
    att = np.minimum(1, t / 0.004)
    return sig * att * 0.35


def temple_bell(f=98.0, dur=7.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for ratio, amp, dk in ((0.5, .6, .35), (1, 1, .5), (1.19, .55, .7), (1.56, .4, .9), (2.0, .35, 1.1), (2.66, .25, 1.4), (3.01, .15, 1.8)):
        beat = 1 + 0.15 * np.sin(2 * np.pi * 0.9 * t * ratio)
        sig += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t * dk) * beat
    return sig * np.minimum(1, t / 0.006) * 0.3


def keys(f, dur=2.5):
    """Soft felt-piano voice."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n)
    for h, amp in ((1, 1), (2, .45), (3, .22), (4, .12), (5, .06)):
        sig += amp * np.sin(2 * np.pi * f * h * t * (1 + 0.0004 * h * h)) * np.exp(-t * (1.1 + 0.6 * h))
    sig *= np.minimum(1, t / 0.008)
    sig[-3000:] *= np.linspace(1, 0, 3000)
    return lp(sig, 4000) * 0.5


def bass(f, dur, rel=0.8):
    n = int((dur + rel) * SR)
    t = np.arange(n) / SR
    env = np.minimum(1, t / 0.08) * np.where(t < dur, 1, np.clip(1 - (t - dur) / rel, 0, 1))
    sig = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t)
    return sig * env * 0.5


def noise(n):
    return rng.standard_normal(n)


# ------------------------------------------------------------------ harmony
# chord tones as MIDI numbers; (start, end, root bass, voicing, pad gain)
CH = {
    'Dmaj9': (38, [50, 57, 61, 64, 66]),
    'Gmaj7': (43, [55, 59, 62, 66]),
    'Bm7':   (35, [54, 57, 62, 66]),
    'Em7':   (40, [55, 59, 62, 64]),
    'A':     (45, [57, 61, 64, 69]),
    'Asus':  (45, [57, 62, 64, 69]),
    'D/F#':  (42, [57, 62, 66, 69]),
    'F#m7':  (42, [57, 61, 64, 66]),
    'G':     (43, [55, 59, 62, 67]),
    'D':     (38, [57, 62, 66, 69]),
}
k0 = 22.8
TL = [
    (0.0, 6.0, 'Dmaj9', .55), (6.0, 12.4, 'Gmaj7', .6),
    (12.4, 17.4, 'Bm7', .6), (17.4, 20.0, 'Gmaj7', .35), (20.0, 22.8, 'Dmaj9', .7),
    (k0, k0 + 3.33, 'G', .6), (k0 + 3.33, k0 + 6.67, 'D/F#', .6), (k0 + 6.67, k0 + 10.0, 'Em7', .6), (k0 + 10.0, 37.0, 'A', .6),
    (37.0, 40.3, 'Em7', .55), (40.3, 43.6, 'Bm7', .55), (43.6, 46.4, 'Gmaj7', .6),
    (46.4, 48.6, 'G', .75), (48.6, 50.8, 'A', .75), (50.8, 53.4, 'F#m7', .75), (53.4, 56.0, 'Bm7', .75), (56.0, 58.4, 'G', .75), (58.4, 60.8, 'A', .7),
    (60.8, 63.4, 'D', .6), (63.4, 66.0, 'Bm7', .6), (66.0, 68.9, 'G', .6), (68.9, 70.4, 'Asus', .4),
    (70.4, 72.8, 'G', .75), (72.8, 75.6, 'A', .75),
    (75.6, 78.4, 'Bm7', .65), (78.4, 80.4, 'Gmaj7', .65), (80.4, 82.6, 'A', .7), (82.6, 90.5, 'Dmaj9', .8),
]

music = np.zeros((2, N))
amb = np.zeros((2, N))

# pads and bass
for (t0, t1, name, g) in TL:
    root, voice = CH[name]
    for i, m in enumerate(voice):
        add(music, t0, pad_note(hz(m), t1 - t0), pan=(i / (len(voice) - 1) - .5) * .9, gain=.10 * g)
    if t0 >= 22.0:
        add(music, t0, bass(hz(root), t1 - t0), gain=.16 * g)
    else:
        add(music, t0, pad_note(hz(root), t1 - t0, att=2.5), gain=.10 * g)

# plucked arpeggios
def chord_at(t):
    for (t0, t1, name, g) in TL:
        if t0 <= t < t1:
            return CH[name][1]
    return CH['D'][1]

ARP = [(22.9, 37.0, .5, 1), (37.0, 46.4, .22, 2), (46.4, 60.8, .55, 1), (60.8, 68.6, .42, 1), (70.4, 75.6, .5, 1), (75.6, 82.4, .32, 2)]
pattern = [0, 2, 1, 3, 2, 4, 3, 1]
for (a, b, g, every) in ARP:
    t = a
    k = 0
    while t < b - .05:
        if k % every == 0:
            notes = sorted(set([m + 12 if m < 60 else m for m in chord_at(t)] + [chord_at(t)[0] + 24]))
            m = notes[pattern[k % len(pattern)] % len(notes)]
            vel = (0.75 + 0.25 * (k % 4 == 0)) * rng.uniform(.85, 1.0)
            add(music, t + rng.uniform(-.008, .008), pluck(hz(m), bright=.45), pan=rng.uniform(-.35, .35), gain=.22 * g * vel)
        t += BEAT / 2
        k += 1

# melody (felt piano), written against the picture
MEL = [
    # dome / sea / forest: G  A  F#m  Bm  G  A
    (46.55, 71), (47.35, 74), (48.05, 76), (48.75, 76), (49.45, 78), (50.15, 76), (50.6, 73),
    (50.95, 73), (51.75, 76), (52.6, 69), (53.55, 74), (54.35, 78), (55.2, 71),
    (56.15, 71), (56.95, 69), (57.6, 71), (58.2, 74), (58.6, 76), (59.4, 74), (60.2, 73),
    # street: windows light up
    (60.95, 74), (62.0, 78), (63.5, 76), (64.6, 74), (66.1, 71), (67.2, 74),
    # three languages, one note each
    (70.45, 71), (71.1, 74), (71.8, 76), (72.85, 78), (74.1, 76),
    # a seat kept for you
    (75.75, 74), (77.0, 78), (78.45, 71), (79.17, 69), (80.45, 73), (80.76, 76),
    (82.65, 78), (83.9, 74), (85.4, 81), (86.6, 74),
]
for (t, m) in MEL:
    add(music, t, keys(hz(m), 3.0), pan=.1, gain=.30)
    add(music, t, keys(hz(m + 12), 2.0), pan=-.2, gain=.05)

# silver bells
PENTA = [86, 88, 90, 93, 95]
t = 1.6
while t < 12.0:
    add(music, t, bell(hz(PENTA[rng.integers(0, 5)]), 4.0, 1.4), pan=rng.uniform(-.7, .7), gain=.07)
    t += rng.uniform(1.0, 2.2)
for (t, ms, g) in [(8.55, [74, 81, 86], .18), (20.1, [78, 85], .14), (24.4, [86, 90], .10), (47.4, [81, 86], .10),
                   (50.9, [86], .06), (81.9, [86, 93], .13), (83.05, [74, 81, 86, 90], .14), (86.55, [93], .07)]:
    for j, m in enumerate(ms):
        add(music, t + j * .07, bell(hz(m), 5.0, 1.8), pan=(j - len(ms) / 2) * .3, gain=g)

# ------------------------------------------------------------------ ambience
def window(n, fi, fo):
    w = np.ones(n)
    a, b = int(fi * SR), int(fo * SR)
    if a:
        w[:a] = np.linspace(0, 1, a)
    if b:
        w[-b:] = np.linspace(1, 0, b)
    return w


def chirp_bird(f0, f1, d):
    n = int(d * SR)
    t = np.arange(n) / SR
    f = np.linspace(f0, f1, n) * (1 + 0.04 * np.sin(2 * np.pi * 38 * t))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2


# dawn birds and swiftlets
for _ in range(26):
    t = rng.uniform(0.5, 12.5)
    f0 = rng.uniform(2600, 4800)
    for r in range(rng.integers(1, 4)):
        add(amb, t + r * .12, chirp_bird(f0, f0 * rng.uniform(.8, 1.3), rng.uniform(.05, .12)), pan=rng.uniform(-.8, .8), gain=.025)
# morning air
n = ix(13.5)
air = lp(hp(noise(n), 200), 1800) * window(n, 1.5, 2)
add(amb, 0, air, gain=.012)
# still pond, faint lapping
n = ix(11.5)
lap = lp(noise(n), 500) * (0.6 + 0.4 * np.sin(2 * np.pi * .35 * np.arange(n) / SR)) * window(n, 1, 1.5)
add(amb, 12.0, lap, gain=.03)
# kopitiam: the pour, a spoon, the room
n = ix(3.1)
pour = bp(noise(n), 500, 2500) * window(n, .15, .5) * (0.8 + 0.2 * np.sin(2 * np.pi * 9 * np.arange(n) / SR))
add(amb, 23.3, pour, pan=.1, gain=.035)
for (t, f) in [(26.6, 2900), (26.75, 3400), (29.8, 3100)]:
    add(amb, t, bell(f, 1.2, .25), pan=.25, gain=.05)
n = ix(9.2)
room = bp(noise(n), 150, 900) * window(n, 1, 1)
add(amb, 22.6, room, gain=.008)
# temple bell
add(amb, 31.9, temple_bell(98.0, 7.0), gain=.12)
# rain on Taiping
n = ix(10.6)
rain = (lp(hp(noise(n), 900), 7000) * .6 + lp(noise(n), 600) * .4) * window(n, 1.2, 1.4)
add(amb, 36.5, rain, pan=-.2, gain=.06)
add(amb, 36.5, lp(hp(noise(n), 900), 7000) * window(n, 1.2, 1.4), pan=.3, gain=.03)
for _ in range(140):
    t = rng.uniform(37, 46.6)
    add(amb, t, bell(rng.uniform(1800, 4200), .12, .02), pan=rng.uniform(-.9, .9), gain=.012)
# sea at Pangkor
n = ix(6.6)
tt = np.arange(n) / SR
waves = lp(noise(n), 900) * (0.35 + 0.65 * np.clip(np.sin(2 * np.pi * tt / 3.2), 0, 1) ** 2) * window(n, 1, 1.2)
add(amb, 50.3, waves, pan=-.1, gain=.08)
# rainforest: birds and insects
n = ix(5.6)
tt = np.arange(n) / SR
cicada = bp(noise(n), 4800, 6800) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * tt)) * window(n, 1, 1)
add(amb, 55.6, cicada, pan=.4, gain=.018)
for _ in range(16):
    t = rng.uniform(56.0, 60.8)
    f0 = rng.uniform(1400, 3200)
    add(amb, t, chirp_bird(f0, f0 * 1.5, .18), pan=rng.uniform(-.8, .8), gain=.03)
add(amb, 57.3, chirp_bird(700, 520, .35), pan=-.5, gain=.05)   # a hornbill call, far away
add(amb, 57.75, chirp_bird(720, 500, .35), pan=-.5, gain=.04)
# night street: warm murmur and clinks
n = ix(15.2)
tt = np.arange(n) / SR
murmur = bp(noise(n), 250, 1200) * (0.7 + 0.3 * np.sin(2 * np.pi * .7 * tt) * np.sin(2 * np.pi * 1.9 * tt)) * window(n, 1.4, 1.6)
add(amb, 60.6, murmur, gain=.012)
for t in rng.uniform(61, 75, 9):
    add(amb, t, bell(rng.uniform(2600, 3600), .9, .2), pan=rng.uniform(-.8, .8), gain=.02)
# dawn again
for _ in range(10):
    t = rng.uniform(76, 84)
    f0 = rng.uniform(2800, 4400)
    add(amb, t, chirp_bird(f0, f0 * 1.2, .08), pan=rng.uniform(-.8, .8), gain=.02)

# ------------------------------------------------------------------ space and mix
def reverb_ir(sec=3.0, seed=0):
    r = np.random.default_rng(seed)
    n = int(sec * SR)
    t = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-t * 6.9 / sec)
    return lp(ir, 5000) / np.sqrt(np.sum(ir ** 2))


wetL = fftconvolve(music[0], reverb_ir(3.2, 1))[:N]
wetR = fftconvolve(music[1], reverb_ir(3.2, 2))[:N]
music = music * .75 + np.vstack([wetL, wetR]) * .55
amb_wet = np.vstack([fftconvolve(amb[0], reverb_ir(1.4, 3))[:N], fftconvolve(amb[1], reverb_ir(1.4, 4))[:N]])
amb = amb * .85 + amb_wet * .3

score = music + amb
# global fade in/out (applied after levelling)
fade = np.ones(N)
fade[:ix(1.2)] = np.linspace(0, 1, ix(1.2)) ** 2
fo0 = ix(DUR - (7.0 if (NOVOICE or REAL) else 4.0))
fade[fo0:] = np.linspace(1, 0, N - fo0) ** 1.5


def read_wav(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
        if w.getnchannels() == 2:
            x = x.reshape(-1, 2).mean(1)
        return x, w.getframerate()


def write_wav(p, x):
    x = np.clip(x, -1, 1)
    with wave.open(p, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x.T * 32767).astype(np.int16).tobytes())


def movrms(x, sec):
    w = int(sec * SR)
    c = np.cumsum(np.concatenate([[0.0], x ** 2]))
    m = (c[w:] - c[:-w]) / w
    m = np.concatenate([np.full(w // 2, m[0]), m, np.full(len(x) - len(m) - w // 2, m[-1])])
    return np.sqrt(m + 1e-12)


def smooth(x, sec):
    w = int(sec * SR)
    c = np.cumsum(np.concatenate([[0.0], x]))
    m = (c[w:] - c[:-w]) / w
    return np.concatenate([np.full(w // 2, m[0]), m, np.full(len(x) - len(m) - w // 2, m[-1])])


if NOVOICE:
    # no narration: the music carries the film, held to an even level with room to breathe
    mus = score.mean(0)
    mr = movrms(mus, 3.0)
    ref = np.median(mr[ix(4):ix(90)])
    gain_db = 20 * np.log10(np.clip(ref / mr, 10 ** (-9 / 20), 10 ** (9 / 20)))
    gain = 10 ** (smooth(gain_db, 3.0) / 20)
    score = score * gain * fade
    write_wav(os.path.join(HERE, 'audio', 'score_real.wav'), score / (np.max(np.abs(score)) + 1e-9) * 0.9)
    print('score_real written', N / SR, 's')
    raise SystemExit

voice, sr = read_wav(os.path.join(HERE, 'audio', 'narration.wav'))
assert sr == SR
voice = hp(voice, 80)
vb = np.zeros(N)
vb[ix(OFF):ix(OFF) + len(voice)] = voice[: N - ix(OFF)]
vb = vb / (np.max(np.abs(vb)) + 1e-9) * 0.80

# where is the voice speaking (with a little hold so short pauses stay "speech")
talk = (movrms(vb, 0.05) > 0.01).astype(float)
talk = np.clip(smooth(talk, 1.4) * 1.8, 0, 1)
speech_rms = np.sqrt(np.mean(vb[talk > .9] ** 2))

# level the score: ~12 dB under the voice while it speaks, ~5 dB under in the gaps and the finale
mus = score.mean(0)
mr = movrms(mus, 1.2)
local = np.maximum(movrms(vb, 2.5), speech_rms * 0.3)
target = talk * local * 10 ** (-10.0 / 20) + (1 - talk) * speech_rms * 10 ** (-5.0 / 20)
gain_db = 20 * np.log10(np.clip(target / mr, 10 ** (-12 / 20), 10 ** (14 / 20)))
gain = 10 ** (smooth(gain_db, 1.6) / 20)
score = score * gain * fade

sfx = '_real' if REAL else ''
write_wav(os.path.join(HERE, 'audio', f'score{sfx}.wav'), score / (np.max(np.abs(score)) + 1e-9) * 0.7)
mix = score + np.vstack([vb, vb])
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.95
write_wav(os.path.join(HERE, 'audio', f'mix{sfx}.wav'), mix)
print('score + mix written', N / SR, 's')
