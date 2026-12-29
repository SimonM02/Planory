# Ton zum Film: Stimme + selbst erzeugte Geräusche und Zupf-Musik (keine fremden Aufnahmen). python3 ton.py sprache.wav ton.wav
import sys, json, wave, numpy as np
SR=48000; rng=np.random.default_rng(7); P={z['id']:z['start'] for z in json.load(open('plan.json'))['zeilen']}
E=P['i']+1.95; N=int((E+2.0)*SR); mus=np.zeros(N); fx=np.zeros(N)
def put(b,t,x,g=1):
    i=int(t*SR); x=x[:max(0,N-i)]; b[i:i+len(x)]+=x*g
T=lambda d:np.arange(int(d*SR))/SR
def band(x,lo,hi):
    F=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); F*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); return np.fft.irfft(F,len(x))
rau=lambda d,lo,hi:(lambda x:x/np.abs(x).max())(band(rng.standard_normal(int(d*SR)),lo,hi))
def zupf(fr,d=.45):
    t=T(d); return sum(np.sin(2*np.pi*fr*k*t)*np.exp(-t*(7+4*k))/k**1.3 for k in range(1,7))*np.minimum(1,t*900)
glocke=lambda fr,d=.9:(lambda t:sum(a*np.sin(2*np.pi*fr*r*t)*np.exp(-t*s) for r,a,s in((1,1,4),(2.76,.4,7),(5.4,.2,11))))(T(d))
bums=lambda d=.35,f0=120,f1=45:(lambda t:np.sin(2*np.pi*(f1*t+(f0-f1)*(1-np.exp(-t*22))/22))*np.exp(-t*11))(T(d))
plopp=lambda f0=500:(lambda t:np.sin(2*np.pi*(f0*t+2600*t*t))*np.exp(-t*34))(T(.13))
wusch=lambda d=.3:(lambda t:rau(d,500,4500)*np.sin(np.pi*t/d)**2)(T(d))
# Waschmaschine
d=P['c']-.12; t=T(d); w=rau(d,40,170)*(.6+.4*np.sin(2*np.pi*2.4*t))+.35*rau(d,350,1600)*np.maximum(0,np.sin(2*np.pi*1.2*t))**2
for k in range(int(d/.42)): put(fx,k*.42,bums(.2,90,55),.16+.16*(k*.42>1.5))
put(fx,0,w*np.minimum(1,(d-t)*12),.17)
put(fx,P['b']+.06,bums(.5),.8); put(fx,P['b']+.08,glocke(1568,.7),.16); put(fx,P['b']+.2,glocke(2093,.8),.16)
for k in(0,.17): put(fx,P['b']+1.1+k,np.sin(2*np.pi*1900*T(.09))*.5,.22)
# Hosentasche
put(fx,P['c']-.1,wusch(.22),.2); put(fx,P['c']+.05,rau(.55,1800,8000)*np.abs(np.sin(2*np.pi*9*T(.55))),.12)
for a in(1.03,1.33): put(fx,P['c']+a,bums(.16,170,80),.5)
# drei Wochen später, Anruf
put(fx,P['d']-.08,bums(.5),.7); put(fx,P['d']-.08,wusch(.25),.2)
for k in range(6):
    a=P['d']+.93+k*(2/4.4)
    if a<P['e']-.2: x=T(.225); put(fx,a,np.sign(np.sin(2*np.pi*88*x))*.22+.3*np.sin(2*np.pi*(1050 if k%2 else 1320)*x)*np.minimum(1,(.225-x)*60),.33)
put(fx,P['e']-.15,plopp(300),.3)
# Stille: Grillen und Schweißtropfen
for a in(.3,.62,1.75,2.05):
    x=T(.2); put(fx,P['f']-.1+a,np.sin(2*np.pi*4300*x)*np.maximum(0,np.sin(2*np.pi*30*x))*np.sin(np.pi*x/.2),.06)
put(fx,P['f']+.45,plopp(900),.16)
# Kamera
for k in(P['g']+.5,P['g']+1.2,P['g']+1.85): put(fx,k-.02,rau(.05,1500,9000)*np.exp(-T(.05)*60),.6); put(fx,k+.05,rau(.06,900,6000)*np.exp(-T(.06)*50),.45)
# App
put(fx,P['h']-.1,wusch(.3),.22)
for a in(.92,1.82,2.72): put(fx,P['h']+a,plopp(520),.4)
for a in(1.42,2.4): put(fx,P['h']+a,wusch(.26),.16)
put(fx,P['k']-.05,wusch(.24),.16); put(fx,P['k']+.55,plopp(700),.3)
for n,fr in enumerate((1047,1319,1568)): put(fx,P['k']+1.02+n*.07,glocke(fr),.17)
# Wäscheleine, Schluss
for a in(.15,.32,.95,1.1): x=T(.1); put(fx,P['i']+a,np.sin(2*np.pi*(3100*x+6000*x*x))*np.sin(np.pi*x/.1),.07)
put(fx,E,plopp(350),.4)
for n,fr in enumerate((523,659,784,1047)): put(fx,E+.05+n*.05,zupf(fr,1.2),.13)
# Zupf-Musik: erst schleichend, bei der Antwort still, danach fröhlich
b=60/126/2; no=lambda m:440*2**((m-69)/12)
def lauf(von,bis,muster,bass,g):
    k=0
    while von+k*b<bis-.05:
        m=muster[k%len(muster)]
        if m: put(mus,von+k*b,zupf(no(m)),g)
        if k%4==0: put(mus,von+k*b,zupf(no(bass[(k//4)%len(bass)]),.6),g*1.5)
        k+=1
lauf(.05,P['f']-.22,[57,0,60,0,64,63,0,60,57,0,60,0,65,64,0,59],[45,45,41,40],.085)
lauf(P['g']-.08,E,[67,0,72,76,0,72,79,0,69,0,72,77,0,76,74,72],[48,48,53,55],.085)
r=wave.open(sys.argv[1]); s=np.frombuffer(r.readframes(r.getnframes()),np.int16)/32768; q=r.getframerate()
st=np.interp(np.arange(0,len(s)*SR/q)/SR*q,np.arange(len(s)),s); voc=np.zeros(N); voc[:min(N,len(st))]=st[:N]
env=np.convolve(np.abs(voc),np.ones(4800)/4800,'same'); du=1-.5*np.minimum(1,env/.03)
mix=voc*2.6+fx*(1-.35*np.minimum(1,env/.03))*.8+mus*du*1.15
mix=np.tanh(mix*.95); o=(np.clip(mix,-1,1)*30000).astype(np.int16)
w=wave.open(sys.argv[2],'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(o.tobytes()); w.close(); print('Dauer',round(N/SR,2),'Spitze',round(np.abs(mix).max(),2))
