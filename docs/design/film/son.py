"""La bande-son de la scène pilote : tout est fabriqué ici (bruits, musique) ; les voix provisoires viennent d'un programme libre qui tourne sur la machine."""
import numpy as np, subprocess, wave, sys
R = 48000
D = dict(zip(["01","02","03","04","05","06","07","08","09"], [3.0,4.0,2.5,3.0,4.5,3.5,5.0,2.1,3.8]))
S, x = {}, 0
for k, d in D.items(): S[k] = x; x += d
FIN = x + 1.2
N = int(FIN * R)
g = np.random.default_rng(3)
bus = {k: np.zeros((N, 2)) for k in ("musique", "bruits", "voix")}

def t_(d): return np.arange(int(d * R)) / R
def poser(b, t, a, v=1.0, pan=0.0):
    i = int(t * R)
    if i < 0: a = a[-i:]; i = 0
    a = a[: N - i]
    if a.ndim == 1: a = np.c_[a * np.cos((pan + 1) * np.pi / 4), a * np.sin((pan + 1) * np.pi / 4)] * 1.2
    bus[b][i:i + len(a)] += a * v
def filtre(a, bas=None, haut=None, doux=1.0):
    F = np.fft.rfft(a, axis=0); f = np.fft.rfftfreq(len(a), 1 / R); m = np.ones(len(f))
    if haut: m *= 1 / (1 + (f / haut) ** (4 * doux))
    if bas: m *= 1 - 1 / (1 + (f / bas) ** (4 * doux))
    return np.fft.irfft(F * (m if a.ndim == 1 else m[:, None]), len(a), axis=0)
def bruit(d): return g.normal(0, 1, int(d * R))
def env(d, a, r, k=2.0):
    t = t_(d); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * k / r)
def salle(a, d=2.2, mel=0.3, clair=5000):
    n = int(d * R); r = g.normal(0, 1, (n, 2)) * np.exp(-np.arange(n) / R * 6.5 / d)[:, None]
    r = filtre(r, 180, clair); r /= np.sqrt((r ** 2).sum(0))
    if a.ndim == 1: a = np.c_[a, a]
    L = len(a) + n; F = np.fft.rfft
    m = np.fft.irfft(F(a, L, axis=0) * F(r, L, axis=0), L, axis=0)
    return np.pad(a, ((0, n), (0, 0))) * (1 - mel) + m * mel
hz = lambda n: 440 * 2 ** ((n - 69) / 12)

# ---- les bruits
def pluie(d, haut): 
    a = np.c_[bruit(d), bruit(d)]; b = filtre(a, 500, haut) * 0.5
    q = np.zeros_like(a)
    for _ in range(int(d * 160)):
        i = g.integers(0, len(a) - 900); f = g.uniform(1800, 6000); n = 500
        q[i:i + n, g.integers(0, 2)] += np.sin(np.arange(n) / R * f * 6.28) * np.exp(-np.arange(n) / 70) * g.uniform(0.1, 0.8)
    return b + q * 0.6
def fondu(a, e, s):
    n = len(a); w = np.minimum(1, np.minimum(np.arange(n) / (e * R + 1), (n - np.arange(n)) / (s * R + 1)))
    return a * (w[:, None] if a.ndim == 2 else w)
poser("bruits", 0, fondu(pluie(S["05"] + .1, 7000), .3, .1), .085)
poser("bruits", S["05"], fondu(pluie(5.6, 4200), .05, 1.3), .07)
def coup(f0, f1, d, claq=0.3, r=0.25):  # un coup sourd
    t = t_(d); f = f1 + (f0 - f1) * np.exp(-t * 28); a = np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t / r)
    return a + filtre(bruit(d), 300, 3500) * np.exp(-t * 60) * claq
for p in (0.95, 2.1):  # les pas dans la boue
    poser("bruits", p, coup(120, 48, .7, .5, .12), .5)
    b = filtre(bruit(.5), 250, 1800) * env(.5, .03, .16) * (1 + .6 * np.sin(t_(.5) * 90)); poser("bruits", p + .02, b, .35, .1)
def tonnerre(d=3.5):
    b = filtre(bruit(d), 28, 170); m = np.interp(t_(d), np.linspace(0, d, 24), np.r_[1, .5, .9, g.uniform(.25, .8, 20) * np.linspace(1, .15, 20), 0])
    c = filtre(bruit(d), 700, 6000) * np.exp(-t_(d) * 13); return salle(b * m * 2.2 + c * .7, 2, .3)
poser("bruits", S["02"] + 1.32, tonnerre(), .33); poser("bruits", S["02"] + 3.05, tonnerre(3), .24)
poser("bruits", S["04"] + .42, coup(110, 42, .8, .7, .16), .6)  # le colis posé
for q in (1.15, 1.55, 1.95): poser("bruits", S["04"] + q, salle(coup(210, 85, .5, 1.1, .09), 2.4, .42), .75)
def grince(d, f0, f1):
    t = t_(d); f = np.interp(t, [0, d], [f0, f1]) * (1 + .06 * np.sin(t * 23)); p = np.cumsum(f) / R
    return salle(filtre(((p % 1) - .5) * (g.random(len(t)) * .5 + .5), 350, 2600) * np.sin(np.pi * t / d) ** .5, 1.2, .3)
poser("bruits", S["05"] + .12, grince(.75, 38, 85), .22, .3); poser("bruits", S["05"] + 3.55, grince(.95, 70, 36), .18, .3)
def clochettes(d, n, bas=84):  # la lumière du colis
    a = np.zeros((int(d * R), 2))
    for _ in range(n):
        i = g.uniform(0, d - .7); f = hz(bas + g.choice([0, 4, 7, 11, 12, 16, 19])); t = t_(.7); q = (np.sin(6.283 * f * t) + .3 * np.sin(6.283 * f * 2.76 * t)) * np.exp(-t * 7); p = g.uniform(.2, .8); j = int(i * R)
        a[j:j + len(q)] += np.c_[q * p, q * (1 - p)]
    return a
poser("bruits", S["06"] + .35, salle(fondu(clochettes(3.1, 34), .5, .3), 2.5, .4), .05); poser("bruits", S["07"], salle(clochettes(4.9, 26), 2, .3), .022)
def pop(h):  # une tête qui surgit
    t = t_(.28); f = h * (1 + 1.3 * np.exp(-t * 35)); return np.sin(6.283 * np.cumsum(f) / R) * np.exp(-t * 16) + coup(150, 60, .28, .35, .06) * .8
for q, h, p in ((.35, 150, .5), (1.05, 260, -.4), (1.5, 130, -.5), (2.0, 170, -.7), (2.35, 220, .3), (2.7, 330, .1), (3.45, 240, .5)): poser("bruits", S["07"] + q + .1, pop(h), .4, p)
t = t_(.55); poser("bruits", S["07"] + .5, np.sin(6.283 * np.cumsum(500 + 1700 * t / .55) / R) * np.sin(np.pi * t / .55) ** 1.5, .07, -.1)  # le bonnet s'envole
def souffle(d, f0, f1, pic=.7):
    t = t_(d); b = bruit(d); s = np.zeros(len(t)); h = 1024
    for k in range(0, len(t) - 2 * h, h):
        f = np.interp(k / len(t), [0, pic, 1], [f0, f1, f0 * .8]); s[k:k + 2 * h] += filtre(b[k:k + 2 * h] * np.hanning(2 * h), f * .6, f * 1.6)
    return s * np.interp(t / d, [0, pic, 1], [0, 1, 0])
C = S["08"] + .62
poser("bruits", C - .22, souffle(.26, 500, 3200, .85), .5, .4)
cl = filtre(bruit(.3), 900, 9000) * np.exp(-t_(.3) * 55) * 1.6 + np.pad(filtre(bruit(.25), 1500, 7000) * np.exp(-t_(.25) * 70), (int(.012 * R), int(.05 * R)))[: int(.3 * R)]
poser("bruits", C, salle(cl, 1.6, .25), .85); poser("bruits", C, coup(170, 55, .6, .4, .13), .75)
t = t_(1.1); poser("bruits", C + .1, np.sin(6.283 * 3100 * t) * env(1.1, .02, .9), .018)  # l'oreille qui siffle
poser("bruits", S["08"] + 1.42, souffle(.65, 300, 2600, .75), .8, -.4)
T = S["09"]
for q in (.3, .72, .98): poser("bruits", T + q - .26, souffle(.28, 200, 1500, .9), .35)
poser("bruits", T + 1.1, souffle(.38, 500, 2800, .9), .45, .3)
poser("bruits", T + 1.45, salle(coup(200, 50, .8, 1.2, .14), 1.8, .3), .8)
for k in range(46):  # les éclats d'or
    f = g.uniform(2200, 7500); t = t_(.35); poser("bruits", T + 1.5 + g.exponential(.45), np.sin(6.283 * f * t) * np.exp(-t * 22), g.uniform(.01, .04), g.uniform(-.8, .8))
t = t_(1.0); poser("bruits", T + 1.7, np.sin(6.283 * np.cumsum(520 + 60 * np.sin(t * 13)) / R) * np.exp(-t * 4), .035, -.4)

# ---- la musique : très sérieuse
def corde(notes, d, a=.25, r=.4, clair=1500, v=.2):
    t = t_(d); o = np.zeros((len(t), 2))
    for n in notes:
        for k in range(5):
            f = hz(n) * (1 + g.normal(0, .0022)); p = f * t + g.random() + .0009 * f * np.sin(6.283 * 5.2 * t + k) / 5.2; o[:, k % 2] += (p % 1) * 2 - 1; o[:, (k + 1) % 2] += .45 * ((p % 1) * 2 - 1)
    o = filtre(o, 40, clair, .5); w = np.minimum(1, t / a) * np.minimum(1, (d - t) / r)
    return o * w[:, None] * v / len(notes) ** .7
def choeur(notes, d, a=.8, r=.8, v=.3):
    t = t_(d); o = np.zeros((len(t), 2))
    for n in notes:
        for k in range(6):
            f = hz(n) * (1 + g.normal(0, .004)); vib = np.sin(6.283 * g.uniform(4.6, 5.8) * t + g.uniform(0, 6)) * .012 * f / 5.2; p = f * t + vib; s = (p % 1) * 2 - 1; q = g.uniform(.2, .8); o += np.c_[s * q, s * (1 - q)]
    F = np.fft.rfft(o, axis=0); f = np.fft.rfftfreq(len(o), 1 / R); m = sum(h * np.exp(-((f - c) / b) ** 2) for c, b, h in ((480, 110, 1), (850, 130, .8), (2650, 260, .16), (3300, 300, .08))) + .02 * (f < 3000)
    o = np.fft.irfft(F * m[:, None], len(o), axis=0); w = np.minimum(1, t / a) ** 1.3 * np.minimum(1, (d - t) / r)
    return salle(o * w[:, None] * v / len(notes) ** .6, 3.2, .45)
def tambour(v=1.0): return salle(coup(130, 47, 1.0, .35, .3) + .5 * coup(95, 60, 1.0, .1, .2), 2.4, .3) * v
def cuivre(notes, d, v=.3):  # le grand « BRAAM »
    t = t_(d); o = np.zeros((len(t), 2)); o1 = corde(notes, d, .03, d * .6, 700, 1.0); o2 = corde(notes, d, .06, d * .7, 2800, 1.0); e = np.exp(-t * 1.6)[:, None]
    return salle(np.tanh((o1 + o2 * e) * 3.0) * v * np.exp(-t * .9)[:, None], 3, .35)
poser("musique", 0, corde([26, 38], S["05"], 1.5, .05, 420, .30))
for p in (0.95, 2.1): poser("musique", p, tambour(), .6)
for k in range(8): poser("musique", S["02"] + .15 + k * .5 * 1.0, tambour(), .30 + .05 * (k % 2 == 0))
poser("musique", S["02"], choeur([50, 57, 62, 65], 2.1, .7, .6), .75); poser("musique", S["02"] + 1.9, choeur([46, 58, 62, 65], 2.3, .5, .7), .8)
poser("musique", S["03"] + .1, choeur([50, 62, 69], 2.5, 1.0, .5), .45)
osti = [50, 50, 53, 50, 50, 55, 53, 50]
for k in range(24): poser("musique", S["04"] + k * .125, corde([osti[k % 8], osti[k % 8] + 12], .16, .008, .08, 2200, .16), .35 + .02 * k)
poser("musique", S["04"], corde([38, 45, 50, 53], 3.0, 2.4, .03, 1300, .2), .7); poser("musique", S["04"] + .42, tambour(), .6)
# plan 5 : silence, la pluie seule. Plan 6 : une seule note, comme un miracle
poser("musique", S["06"] + .45, choeur([62, 66, 69, 74], 3.4, 1.0, .5), .62); poser("musique", S["06"] + .45, corde([74, 78, 81], 3.4, .9, .5, 3200, .08), .5)
for k in range(10):  # plan 7 : des pizzicatos soupçonneux
    n = [50, 53, 57, 56][k % 4]; t = t_(.3); poser("musique", S["07"] + .1 + k * .45, salle(sum(np.sin(6.283 * hz(n + 12) * h * t) / h ** 1.4 for h in (1, 2, 3, 4)) * np.exp(-t * 14), 1, .2), .13)
poser("musique", S["07"] + 3.4, corde([44, 45], 1.6, 1.2, .03, 900, .15), .5)
for q, n in ((.3, [38, 50, 57]), (.72, [36, 48, 55]), (.98, [34, 46, 53, 58])): poser("musique", T + q, tambour(), .9); poser("musique", T + q, cuivre(n, 1.0, .3), .55)
poser("musique", T + 1.45, tambour(), 1.0); poser("musique", T + 1.45, cuivre([26, 38, 45, 50, 54, 57], 3.4, .34), .85); poser("musique", T + 1.45, choeur([62, 66, 69, 74], 3.3, .15, 1.6), .7)

# ---- les voix provisoires
def voix(f, t, demi, duree, v, pan=0.0, salle_=(.5, .1), formant="shifted", plus=""):
    w = wave.open(f"/tmp/voix/{f}.wav"); d = w.getnframes() / w.getframerate()
    a = subprocess.run(["ffmpeg", "-v", "error", "-i", f"/tmp/voix/{f}.wav", "-af", f"rubberband=pitch={2 ** (demi / 12)}:tempo={max(.5, d / duree)}:formant={formant}{plus},highpass=f=90", "-ar", str(R), "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(a, np.float32).astype(float); a = a / np.sqrt((a[np.abs(a) > .02] ** 2).mean()) * .12
    poser("voix", t, salle(a, *salle_), v, pan); print(f, round(t, 2), round(len(a) / R, 2))
voix("s_off1", 1.25, -7, 1.3, 1.25, 0, (2.2, .28)); voix("s_off2", S["03"] + .5, -7, 1.25, 1.25, 0, (2.2, .28)); voix("s_off3", T + 1.95, -7, 1.75, 1.35, 0, (2.4, .28))
voix("ia", S["02"] + .55, 3, 2.3, 1.0, .1, (.4, .12), plus=",aphaser=type=t:speed=2:decay=.5,acrusher=bits=7:mix=.35")
voix("rando1", S["05"] + 1.05, -4, 1.4, 1.05, -.35); voix("s_nain1", S["05"] + 2.75, 2, 1.25, 1.1, .3)
voix("s_nain2", S["06"] + 2.08, 2, 1.25, 1.1, 0, (1.2, .15))
voix("s_gorille", S["07"] + .55, -8, .9, 1.1, .35); voix("s_parrain1", S["07"] + 1.7, -6, .58, 1.05, -.3); voix("s_parrain2", S["07"] + 2.35, -6, .9, 1.05, -.3); voix("s_rando2", S["07"] + 3.85, -4, .7, 1.0, .35)

# ---- le mixage : la musique se baisse sous les voix
v = np.abs(bus["voix"]).max(1); n = int(.12 * R); e = np.convolve(v, np.ones(n) / n, "same"); bas = 1 - .55 * np.clip(e / .03, 0, 1); bas = np.convolve(bas, np.ones(n) / n, "same")[:, None]
M = bus["musique"] * .62 * bas + bus["bruits"] * .85 * (.5 + .5 * bas) + bus["voix"] * 1.5
M *= np.clip((FIN - np.arange(N) / R) / .7, 0, 1)[:, None]
for k, b in bus.items(): print(k, [round(float(20 * np.log10(1e-6 + np.sqrt((b[int(S[s] * R):int((S[s] + D[s]) * R)] ** 2).mean()))), 1) for s in D])
M = np.tanh(M * 1.1) / 1.1
M *= .7 / np.abs(M).max()
w = wave.open("/tmp/film/son.wav", "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((M * 32767).astype(np.int16).tobytes()); w.close()
