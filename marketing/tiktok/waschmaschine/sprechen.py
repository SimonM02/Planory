import sys, wave, json, re, numpy as np, warnings; warnings.filterwarnings('ignore')
from piper import PiperVoice, SynthesisConfig
E={'amused':0,'angry':1,'disgusted':2,'drunk':3,'neutral':4,'sleepy':5,'surprised':6,'whisper':7}
Z=[ # (id, Stimme, Tempo, Tonhöhe-Faktor, Pause danach, gesprochen, Einblendung)
 ('a','surprised',.92,1.0,.12,'Unsere Rechnung vom Elektriker war in der Waschmaschine.','Unsere Rechnung vom Elektriker war in der Waschmaschine.'),
 ('b','neutral',.92,1.0,.22,'Fünfzehntausend Euro. Bei vierzig Grad.','15.000 Euro. Bei 40 Grad.'),
 ('c','amused',.92,1.0,.18,'Ich wollte sie nur kurz einstecken.','Ich wollte sie nur kurz einstecken.'),
 ('d','neutral',.9,1.0,.15,'Drei Wochen später ruft der Elektriker an.','3 Wochen später ruft der Elektriker an.'),
 ('e','angry',.95,.86,.3,'Haben Sie meine Rechnung bekommen?','Haben Sie meine Rechnung bekommen?'),
 ('f','whisper',1.0,1.0,.4,'Ja. Sie ist sehr sauber.','Ja. Sie ist … sehr sauber.'),
 ('g','neutral',.92,1.0,.15,'Seitdem fotografiere ich jede Rechnung sofort.','Seitdem fotografiere ich jede Rechnung sofort.'),
 ('h','neutral',.98,1.0,.12,'Planori liest die Firma, den Betrag und das Datum aus.','Planory liest Firma, Betrag und Datum aus.'),
 ('k','neutral',1.0,1.0,.3,'Kurz prüfen, und fertig.','Kurz prüfen. Fertig.'),
 ('i','amused',.95,1.0,.1,'Und die Hose darf wieder in die Wäsche.','Und die Hose darf wieder in die Wäsche.'),
]
v=PiperVoice.load('stimme/de_DE-thorsten_emotional-medium.onnx'); SR=v.config.sample_rate
from faster_whisper import WhisperModel
m=WhisperModel('small',device='cpu',compute_type='int8',download_root='../whisper')
t=.15; plan=[]; ton=[np.zeros(int(t*SR),np.float32)]
for k,st,tempo,hoch,pause,sag,zeig in Z:
    a=np.concatenate([c.audio_float_array for c in v.synthesize(sag,syn_config=SynthesisConfig(speaker_id=E[st],length_scale=tempo*(1/hoch if hoch!=1 else 1)*(hoch if hoch!=1 else 1)))]).astype(np.float32)
    if hoch!=1: a=np.interp(np.arange(0,len(a),hoch),np.arange(len(a)),a).astype(np.float32)
    lauf=np.where(np.abs(a)>.012)[0]; a=a[max(0,lauf[0]-int(.06*SR)):lauf[-1]+int(.06*SR)]
    a=a/np.sqrt(np.mean(a[np.abs(a)>.02]**2))*(.085 if st=='whisper' else .1)
    b=np.interp(np.arange(0,len(a),SR/16000),np.arange(len(a)),a).astype(np.float32)
    seg=list(m.transcribe(b,language='de',word_timestamps=True)[0]); w=[(x.start,x.end,x.word.strip()) for s in seg for x in s.words]
    print(k,st,round(len(a)/SR,2),'gehört:',' '.join(x[2] for x in w))
    plan.append(dict(id=k,start=round(t,3),dauer=round(len(a)/SR,3),text=zeig,worte=[(round(p,2),round(q,2),r) for p,q,r in w]))
    ton+= [a,np.zeros(int(pause*SR),np.float32)]; t+=len(a)/SR+pause
x=np.concatenate(ton); json.dump(dict(ende=round(t,3),zeilen=plan),open('plan.json','w'),ensure_ascii=False,indent=1)
env=[round(float(np.sqrt(np.mean(x[int(i/30*SR):int((i+1)/30*SR)]**2)))*9,3) for i in range(int(len(x)/SR*30))]
open('daten.js','w').write('window.PLAN='+json.dumps(plan,ensure_ascii=False)+';window.ENV='+json.dumps(env)+';window.ENDE='+str(round(t,3))+';')
w=wave.open('sprache.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x,-1,1)*32767).astype(np.int16).tobytes()); w.close(); print('gesamt',round(t,2),'s Spitze',round(float(np.abs(x).max()),2))
