# python audio.py voice <episode.json> <workdir>   -> lines + timing.json
# python audio.py mix <episode.json> <workdir>     -> mix.wav (voices, ambience, music, sfx)
import json, sys, os, numpy as np, soundfile as sf
mode, epf, work = sys.argv[1:4]
ep = json.load(open(epf)); SR = 44100; os.makedirs(work, exist_ok=True)
VOICES = {'taz': ('am_onyx', 1.08), 'moe': ('am_puck', 1.12)}   # fixed for the whole series
def res(x, sr): return np.interp(np.linspace(0, len(x) - 1, int(len(x) * SR / sr)), np.arange(len(x)), x)
if mode == 'voice':
    from kokoro_onnx import Kokoro
    M = os.environ.get('MODELS', '/home/claude/kit/models')
    k = Kokoro(M + '/kokoro-v1.0.onnx', M + '/voices-v1.0.bin')
    INTRO = float(ep.get('intro', 6.0)); t = INTRO; lines = []
    for i, L in enumerate(ep['lines']):
        v, speed = VOICES[L['who']]
        x, sr = k.create(L.get('say', L['text']), voice=v, speed=speed, lang='en-us')
        idx = np.where(np.abs(x) > .012)[0]; x = res(x[max(0, idx[0] - 300): idx[-1] + 1200], sr)
        x = x / np.abs(x).max() * .8
        sf.write(f'{work}/line{i:02d}.wav', x, SR)
        cut = t; start = t + L.get('pause', 0.12); dur = len(x) / SR
        hop = SR // 30; amp = [float(np.sqrt(np.mean(x[j:j + hop] ** 2))) for j in range(0, len(x), hop)]
        top = np.percentile(amp, 92) or 1; amp = [round(min(1, a / top), 3) if a / top > .08 else 0 for a in amp]
        # caption chunks of up to 4 words / 22 characters, timed by length
        ch = ['']
        for w in L['text'].split():
            if ch[-1] and (len(ch[-1] + ' ' + w) > 22 or len(ch[-1].split()) >= 4 or ch[-1][-1] in '.?!'): ch.append(w)
            else: ch[-1] = (ch[-1] + ' ' + w).strip()
        tot = sum(len(c) + 3 for c in ch); a = start; chunks = []
        for c in ch:
            d = dur * (len(c) + 3) / tot; chunks.append({'text': c, 's': round(a, 3), 'e': round(a + d, 3)}); a += d
        chunks[0]['s'] = round(cut, 3); chunks[-1]['e'] = round(start + dur + .2, 3)
        lines.append({'cut': round(cut, 3), 'start': round(start, 3), 'dur': round(dur, 3), 'amp': amp, 'chunks': chunks})
        t = start + dur + L.get('hold', 0.3)
    end = t + 0.35
    json.dump({'intro': INTRO, 'lines': lines, 'endStart': round(end, 3), 'duration': round(end + 3.0, 3)}, open(f'{work}/timing.json', 'w'))
    print('duration', round(end + 3.0, 2))
else:
    T = json.load(open(f'{work}/timing.json')); N = int(T['duration'] * SR); rng = np.random.default_rng(1)
    vo = np.zeros(N); fx = np.zeros(N); mu = np.zeros(N)
    def put(buf, x, at, g=1.0):
        i = int(at * SR); j = min(N, i + len(x))
        if 0 <= i < N: buf[i:j] += x[:j - i] * g
    def tt(d): return np.arange(int(d * SR)) / SR
    def tone(f, d, k=6): t = tt(d); return np.sin(2 * np.pi * f * t) * np.exp(-t * k) * np.minimum(1, t / .004)
    def smooth(x, n): c = np.cumsum(np.insert(x, 0, 0)); y = (c[n:] - c[:-n]) / n; return np.pad(y, (0, len(x) - len(y)), 'edge')
    for i, L in enumerate(T['lines']):
        x, _ = sf.read(f'{work}/line{i:02d}.wav'); put(vo, x, L['start'])
        s = ep['lines'][i].get('sfx')
        if s == 'pop': put(fx, tone(660, .14, 30), L['cut'], .35)
        if s == 'ding': put(fx, tone(1568, .9) + .5 * tone(2349, .9), L['cut'], .2)
        if s == 'thud': t = tt(.5); put(fx, np.sin(2 * np.pi * 55 * t) * np.exp(-t * 9), L['cut'], .7)
        if s == 'taps':
            for k in range(3): put(fx, tone(1200 + 100 * k, .06, 60), L['start'] + k * L['dur'] / 3, .3)
        if s == 'womp': t = tt(.7); put(fx, np.sign(np.sin(2 * np.pi * np.cumsum(220 - 140 * t) / SR)) * np.exp(-t * 4) * .25, L['start'] + L['dur'], .4)
    wind = smooth(rng.standard_normal(N), 90) * (1 + .5 * np.sin(2 * np.pi * np.arange(N) / SR / 7)); fx += wind * .06
    beat = 60 / 92; notes = [[196, 247, 294], [165, 196, 247], [131, 165, 196], [147, 185, 220]]
    k = 0; t = T['intro']
    while t < T['duration']:
        ch = notes[(k // 4) % 4]; put(mu, tone(ch[0] / 2, .6, 5), t, .5 if k % 2 == 0 else .25); put(mu, tone(ch[k % 3] * 2, .5, 8), t + beat / 2, .22); t += beat; k += 1
    I = T['intro']
    # cinematic opening: swell, riser into the title, one deep hit
    sw = tt(I); pad = sum(np.sin(2 * np.pi * f * sw * d) for f in (73.4, 110, 146.8, 220) for d in (1, 1.004)) / 8
    put(mu, pad * np.minimum(1, sw / 2.5) * np.clip((I - sw) / .8, 0, 1), 0, 3.2)
    r = tt(1.6); noise = rng.standard_normal(len(r)); put(fx, (noise - smooth(noise, 30)) * (r / 1.6) ** 3, 4.4 - 1.6, .35)
    b = tt(1.8); put(fx, np.sin(2 * np.pi * np.cumsum(42 + 60 * np.exp(-b * 9)) / SR) * np.exp(-b * 2.4), 4.4, 1.1)
    for k, f in enumerate([587, 740, 880, 1175]): put(mu, tone(f, 2.2, 1.8), 4.45 + .09 * k, .8)
    for k in range(7): put(fx, smooth(rng.standard_normal(int(.09 * SR)), 25) * np.exp(-tt(.09) * 50), 2.3 + k * .33, 1.4)
    put(fx, tone(1047, 1.4, 3) + tone(1319, 1.4, 3), T['endStart'], .16)
    duck = 1 - .5 * np.clip(smooth(np.abs(vo), 4000) / .05, 0, 1)
    mix = vo + mu * .14 * duck + fx * .6
    f = int(.4 * SR); mix[-f:] *= np.linspace(1, 0, f)
    sf.write(f'{work}/mix.wav', mix / np.abs(mix).max() * .9, SR)
