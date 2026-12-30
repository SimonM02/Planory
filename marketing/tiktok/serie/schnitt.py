# Aufnahmen aus stimmen.py zusammensetzen: Satzgrenzen und Einblendungen auf die Stimme legen → <wav>/<folge>.wav + daten/<folge>.json
# python3 schnitt.py <whisper-ordner> <aufnahmen> <wav-ordner> [folge …]     (Figuren zusätzlich aus <aufnahmen>-fig, falls vorhanden)
import sys, json, re, wave, subprocess, warnings, difflib, glob, os, numpy as np; warnings.filterwarnings('ignore')
from pathlib import Path
from faster_whisper import WhisperModel
from folgen import F, ENDE
WH, AN, AUS = sys.argv[1:4]; wahl = sys.argv[4:] or list(F); H = Path(__file__).parent; SR = 24000
M = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=2, download_root=WH); os.makedirs(AUS, exist_ok=True)
nur = lambda s: re.sub(r'[^a-zäöüß0-9]', '', s.lower())
def flott(a, f=float(os.environ.get('TEMPO', 1.06))):  # etwas zügiger, Tonhöhe bleibt
    r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', f'atempo={f}', '-f', 'f32le', '-'], input=a.astype(np.float32).tobytes(), capture_output=True).stdout
    return np.frombuffer(r, np.float32).copy()
def lies(p):
    w = wave.open(p); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)/32768; r = w.getframerate(); w.close()
    if r != SR: a = np.interp(np.arange(0, len(a), r/SR), np.arange(len(a)), a).astype(np.float32)
    a = flott(a); l = np.where(np.abs(a) > .015)[0]; a = a[max(0, l[0]-int(.05*SR)):l[-1]+int(.08*SR)]
    return a/np.sqrt(np.mean(a[np.abs(a) > .02]**2))*.1
def karte(a, soll):  # Zeichen im Text → Sekunde in der Aufnahme
    b = np.interp(np.arange(0, len(a), SR/16000), np.arange(len(a)), a).astype(np.float32); ist = ''; zt = []; roh = []
    for s in M.transcribe(b, language='de', word_timestamps=True, initial_prompt='Planory, Skonto, Estrich, Würstel, Salbeigrün.')[0]:
        for x in s.words:
            w = nur(x.word); roh.append(x.word.strip()); n = max(1, len(w)); zt += [x.start+(x.end-x.start)*i/n for i in range(len(w))]; ist += w
    px, py = [0], [0.]
    for i, j, n in difflib.SequenceMatcher(None, soll, ist, autojunk=False).get_matching_blocks():
        if n > 1: px += [i, i+n-1]; py += [zt[j], zt[j+n-1]]
    px.append(len(soll)); py.append(len(a)/SR); return (lambda k: float(np.interp(k, px, py))), f'[{difflib.SequenceMatcher(None, soll, ist, autojunk=False).ratio():.2f}] '+' '.join(roh)
def luecke(a, t):  # ruhigste Stelle nahe t
    n = int(.02*SR); e = np.convolve(a**2, np.ones(n)/n, 'same'); i0 = max(0, int((t-.45)*SR)); i1 = min(len(a)-1, int((t+.25)*SR)); s = e[i0:i1] < 6e-5; best = (0, None); k = 0
    while k < len(s):
        if s[k]:
            j = k
            while j < len(s) and s[j]: j += 1
            if j-k > best[0]: best = (j-k, k+(j-k)*.72)
            k = j
        k += 1
    return (i0+best[1])/SR if best[1] is not None else (i0+int(np.argmin(e[i0:i1])))/SR
for fo in wahl:
    zeilen = {z[0]: z for z in F[fo]+[ENDE]}; t = .1; plan = []; ton = [np.zeros(int(t*SR), np.float32)]; hoer = []
    ds = {Path(p).stem.split('-')[0]: p for o in (AN+'-fig', AN) for p in glob.glob(f'{o}/{fo}/*.wav')}
    for k in sorted(ds, key=int):
        ids = Path(ds[k]).stem.split('-')[1]; a = lies(ds[k]); texte = [nur(zeilen[i][2]) for i in ids]; kr, roh = karte(a, ''.join(texte)); hoer.append(roh); g = [0.]; c = 0
        for q in texte[:-1]: c += len(q); g.append(luecke(a, kr(c)))
        g.append(len(a)/SR); c = 0
        for n, i in enumerate(ids):
            z = zeilen[i]; s = [x.split('|') for x in z[3].split('||')] if z[3] else []; zl = sum(len(nur(r)) for p in s for r in p) or 1; d = 0; cap = []
            for p in s:
                r = []
                for y in p:
                    at = g[n] if d == 0 else min(g[n+1]-.2, max(g[n], kr(c+len(texte[n])*d/zl))); r.append([round(t+at, 3), re.sub(r'\*(.+?)\*', r'<b>\1</b>', y)]); d += len(nur(y))
                cap.append(r)
            plan.append(dict(id=i, start=round(t+g[n]+(.03 if n else 0), 3), dauer=round(g[n+1]-g[n], 3), stimme=z[1], cap=cap)); c += len(texte[n])
        letzt = ids[-1]; pause = (.62 if fo.startswith('18') else .45) if letzt == 'p' else .3 if letzt == 'g' else .22 if zeilen[letzt][1].startswith('ich') else .3
        ton += [a, np.zeros(int(pause*SR), np.float32)]; t += len(a)/SR+pause
    alt = json.load(open(H/'takt'/f'{fo}.json')); ge = t+.6
    for n, z in enumerate(plan):  # Anker neu ↔ alt: Bilder und Geräusche bleiben auf den Wörtern
        o = next(q for q in alt['zeilen'] if q['id'] == z['id']); m = alt['zeilen'].index(o); oe = alt['zeilen'][m+1]['start'] if m+1 < len(alt['zeilen']) else alt['ende']; ne = plan[n+1]['start'] if n+1 < len(plan) else ge
        an = [[0, 0]]; rn = [r[0]-z['start'] for s in z['cap'] for r in s][1:]; ro = [r-o['start'] for s in o['cap'] for r in s][1:]
        if len(rn) == len(ro): an += [[round(a, 3), round(b, 3)] for a, b in zip(rn, ro) if a > .1 and b > .1]
        an.append([round(ne-z['start'], 3), round(oe-o['start'], 3)]); z['anker'] = [q for i, q in enumerate(an) if i == 0 or (q[0] > an[i-1][0]+.02 and q[1] > an[i-1][1]+.02)]
    x = np.concatenate(ton+[np.zeros(int(.9*SR), np.float32)]); ende = len(x)/SR
    env = [round(float(np.sqrt(np.mean(x[int(i/30*SR):int((i+1)/30*SR)]**2)))*9, 2) for i in range(int(ende*30))]
    json.dump(dict(folge=fo, ende=round(ende, 3), zeilen=plan, env=env, pause=1), open(H/'daten'/f'{fo}.json', 'w'), ensure_ascii=False)
    w = wave.open(f'{AUS}/{fo}.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1)*32767).astype(np.int16).tobytes()); w.close()
    print(fo, round(ende, 1), 's |', ' / '.join(hoer), '|', ' '.join(f"{z['id']}{z['start']:.1f}" for z in plan), flush=True)
