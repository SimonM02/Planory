# Natürliche Stimmen (Qwen3-TTS 1.7B, Apache 2.0, frei für Werbung). Eigene Umgebung mit „pip install qwen-tts“.
# python stimmen.py <modell-ordner> <erzähler> <ausgabe> [folge …]  → <ausgabe>/<folge>/<n>-<sätze>.wav   (Erzähler = ref/<name>.wav + ref/<name>.txt)
# Aufeinanderfolgende Sätze der Erzählstimme werden am Stück gesprochen, das klingt erzählt statt vorgelesen. Figuren: Stimme nach Beschreibung.
import sys, os, re, time, torch, numpy as np, soundfile as sf
from pathlib import Path
from qwen_tts import Qwen3TTSModel
from folgen import F, ENDE
MO, ER, AUS = sys.argv[1:4]; wahl = sys.argv[4:] or list(F); H = Path(__file__).parent; torch.set_num_threads(int(os.environ.get('KERNE', 4)))
def text(s):  # Schreibweise → Aussprache: „Plannory“ ergibt die englische Aussprache (plænəri)
    for a, b in (('Planori','Plannory'),('Planory','Plannory'),('Äpp','App'),('Salbei-Grün','Salbeigrün'),('hinein gegangen','hineingegangen'),('Ich habe ','Ich hab ')): s = s.replace(a, b)
    return s
N = " Native German speaker with an Austrian touch. Completely natural spontaneous everyday speech, not acting, not reading aloud."
WER = {'opa':'Male. Old man, 78 years, low creaky husky voice, slow, cosy, mumbling, mischievous.'+N,
 'chef':'Male. Craftsman in his mid-fifties, deep rough loud voice, grumpy and dry, talking on a construction site.'+N,
 'frau':'Female. Woman in her mid-thirties, warm cheeky voice, slightly indignant and amused, talking to her husband.'+N,
 'smutter':'Female. Woman in her mid-sixties, resolute, slightly shrill voice, proud and lecturing.'+N,
 'max':'Male. Man in his late twenties, bright excited tenor voice, overjoyed and flirty on the phone.'+N}
def gruppen(fo):
    g = []
    for z in F[fo]+[ENDE]:
        st = 'ich' if z[1].startswith('ich') else z[1]
        if g and st == 'ich' and g[-1][0] == 'ich' and z[0] not in 'xpz': g[-1][1].append(z)
        else: g.append([st, [z]])
    return g
def schreib(fo, n, g, w, sr): d = Path(AUS)/fo; d.mkdir(parents=True, exist_ok=True); sf.write(d/f"{n}-{''.join(z[0] for z in g[1])}.wav", w, sr)
alle = [(fo, n, g) for fo in wahl for n, g in enumerate(gruppen(fo))]; ich = [a for a in alle if a[2][0] == 'ich']; fig = [a for a in alle if a[2][0] != 'ich']
lade = lambda n: Qwen3TTSModel.from_pretrained(f'{MO}/Qwen3-TTS-12Hz-1.7B-{n}', device_map='cpu', dtype=torch.bfloat16, attn_implementation='sdpa')
if ich and os.environ.get('NUR') != 'figuren':
    m = lade('Base'); p = m.create_voice_clone_prompt(ref_audio=f'{ER}.wav', ref_text=open(f'{ER}.txt').read().strip())
    for i in range(0, len(ich), 4):
        t = time.time(); T = ich[i:i+4]; torch.manual_seed(5+i); ws, sr = m.generate_voice_clone(text=[text(' '.join(z[2] for z in a[2][1])) for a in T], language=['German']*len(T), voice_clone_prompt=p)
        for a, w in zip(T, ws): schreib(*a, w, sr)
        print([a[0][:2]+'-'+str(a[1]) for a in T], round(sum(map(len, ws))/sr, 1), 's in', round(time.time()-t), flush=True)
    del m
if fig and os.environ.get('NUR') != 'erzaehler':
    m = lade('VoiceDesign')
    for i in range(0, len(fig), 4):
        T = fig[i:i+4]; torch.manual_seed(5); ws, sr = m.generate_voice_design(text=[text(a[2][1][0][2]) for a in T], language=['German']*len(T), instruct=[WER[a[2][0]] for a in T])
        for a, w in zip(T, ws): schreib(*a, w, sr)
        print('Figuren', [a[0][:2] for a in T], flush=True)
