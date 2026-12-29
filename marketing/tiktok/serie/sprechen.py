# python3 sprechen.py <stimmen-ordner> <whisper-ordner> <ausgabe-ordner> [folge …] → <ausgabe>/<folge>.wav + daten/<folge>.json
import sys, json, re, wave, warnings, numpy as np; warnings.filterwarnings('ignore')
from pathlib import Path
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel
from folgen import F, ENDE
ST, WH, AUS = sys.argv[1:4]; wahl = sys.argv[4:] or list(F); H = Path(__file__).parent; SR = 22050
E = {'amused':0,'angry':1,'disgusted':2,'drunk':3,'neutral':4,'sleepy':5,'surprised':6,'whisper':7}
T = PiperVoice.load(ST+'/de_DE-thorsten_emotional-medium.onnx'); K = PiperVoice.load(ST+'/de_DE-kerstin-low.onnx'); N = PiperVoice.load(ST+'/de_DE-thorsten-high.onnx'); M = WhisperModel('small', device='cpu', compute_type='int8', cpu_threads=2, download_root=WH)
ROLLE = {'chef':(T,1,.95,.86),'opa':(T,5,1.0,.84),'max':(T,0,.95,1.14),'frau':(K,None,.95,1.0),'smutter':(K,None,1.0,.9),'ich-neutral':(N,None,.94,1.0)}
def sprich(st, sag):
    v, sp, tempo, hoch = ROLLE.get(st) or (T, E[st.split('-')[1]], .93 if 'whisper' not in st else 1.0, 1.0)
    a = np.concatenate([c.audio_float_array for c in v.synthesize(sag, syn_config=SynthesisConfig(speaker_id=sp, length_scale=tempo))]).astype(np.float32)
    f = hoch*v.config.sample_rate/SR; a = np.interp(np.arange(0, len(a), f), np.arange(len(a)), a).astype(np.float32)
    l = np.where(np.abs(a) > .012)[0]; a = a[max(0, l[0]-int(.06*SR)):l[-1]+int(.06*SR)]
    return a/np.sqrt(np.mean(a[np.abs(a) > .02]**2))*(.085 if 'whisper' in st else .1)
for fo in wahl:
    t = .1; plan = []; ton = [np.zeros(int(t*SR), np.float32)]; gehört = []
    for k, st, sag, zeig in F[fo]+[ENDE]:
        a = sprich(st, sag); b = np.interp(np.arange(0, len(a), SR/16000), np.arange(len(a)), a).astype(np.float32)
        w = [(x.start, x.word.strip()) for s in M.transcribe(b, language='de', word_timestamps=True)[0] for x in s.words]; gehört.append(' '.join(x[1] for x in w))
        d = len(a)/SR; ges = sum(len(x[1])+1 for x in w) or 1; pos = np.cumsum([0]+[len(x[1])+1 for x in w])/ges; zeit = [x[0] for x in w]+[d]
        seiten = [[z for z in s.split('|')] for s in zeig.split('||')] if zeig else []; zl = sum(len(z.replace('*',''))+1 for s in seiten for z in s) or 1; c = 0; cap = []
        for s in seiten:
            r = []
            for z in s:
                at = float(np.interp(c/zl, pos, zeit)) if c else 0.; r.append([round(t+at, 3), re.sub(r'\*(.+?)\*', r'<b>\1</b>', z)]); c += len(z.replace('*',''))+1
            cap.append(r)
        plan.append(dict(id=k, start=round(t, 3), dauer=round(d, 3), stimme=st, cap=cap)); pause = {'whisper':.42}.get(st.split('-')[-1], .2) + (.12 if k in 'xg' else 0) + (.1 if st in ('chef','opa','max','frau','smutter') else 0)
        ton += [a, np.zeros(int(pause*SR), np.float32)]; t += d+pause
    x = np.concatenate(ton+[np.zeros(int(.55*SR), np.float32)]); ende = len(x)/SR
    env = [round(float(np.sqrt(np.mean(x[int(i/30*SR):int((i+1)/30*SR)]**2)))*9, 2) for i in range(int(ende*30))]
    (H/'daten'/f'{fo}.json').write_text(json.dumps(dict(folge=fo, ende=round(ende, 3), zeilen=plan, env=env), ensure_ascii=False))
    w = wave.open(f'{AUS}/{fo}.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1)*32767).astype(np.int16).tobytes()); w.close()
    print(fo, round(ende, 1), 's |', ' / '.join(gehört), flush=True)
