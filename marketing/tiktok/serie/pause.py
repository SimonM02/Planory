# Kurze Atempause nach der Pointe (vor dem Schluss) einfügen: python3 pause.py <wav-ordner>. Nur einmal je Aufnahme (Merker „pause“ in daten/).
import sys, json, wave, glob, numpy as np
for f in sorted(glob.glob('daten/*.json')):
    d=json.load(open(f))
    if d.get('pause'): continue
    p=.65 if d['folge'].startswith('18') else .32; w=wave.open(f"{sys.argv[1]}/{d['folge']}.wav"); r=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16); w.close()
    z=d['zeilen'][-1]; t=z['start']-.03; i=int(t*r); x=np.concatenate([x[:i],np.zeros(int(p*r),np.int16),x[i:]]); k=int(t*30); d['env']=d['env'][:k]+[0]*round(p*30)+d['env'][k:]
    z['start']=round(z['start']+p,3); d['ende']=round(len(x)/r,3); d['pause']=p
    w=wave.open(f"{sys.argv[1]}/{d['folge']}.wav",'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(r); w.writeframes(x.tobytes()); w.close(); json.dump(d,open(f,'w'),ensure_ascii=False)
