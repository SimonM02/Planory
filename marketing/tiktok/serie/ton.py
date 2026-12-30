# Ton je Folge: Stimme + selbst erzeugte Geräusche + Zupf-Musik (keine fremden Aufnahmen). python3 ton.py <wav-ordner> <ziel-ordner> [folge …]
import sys, json, wave, numpy as np
from pathlib import Path
from geraeusche import G
H=Path(__file__).parent; SR=48000; rng=np.random.default_rng(7); T=lambda d:np.arange(int(d*SR))/SR; pi=np.pi
def band(x,lo,hi):
    F=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); F*=1/(1+(lo/np.maximum(f,1))**4)/(1+(f/hi)**4); return np.fft.irfft(F,len(x))
rau=lambda d,lo,hi:(lambda x:x/np.abs(x).max())(band(rng.standard_normal(int(d*SR)),lo,hi))
def zupf(fr,d=.45):
    t=T(d); return sum(np.sin(2*pi*fr*k*t)*np.exp(-t*(7+4*k))/k**1.3 for k in range(1,7))*np.minimum(1,t*900)
def glocke(fr,d=.9):
    t=T(d); return sum(a*np.sin(2*pi*fr*r*t)*np.exp(-t*s) for r,a,s in((1,1,4),(2.76,.4,7),(5.4,.2,11)))
def bums(d=.35,f0=120,f1=45):
    t=T(d); return np.sin(2*pi*(f1*t+(f0-f1)*(1-np.exp(-t*22))/22))*np.exp(-t*11)
def plopp(f0=500):
    t=T(.13); return np.sin(2*pi*(f0*t+2600*t*t))*np.exp(-t*34)
def wusch(d=.3,lo=500,hi=4500): return rau(d,lo,hi)*np.sin(pi*T(d)/d)**2
def huel(x,a=.03,b=.08):
    n=len(x); h=np.ones(n); i=min(n//2,int(a*SR)); j=min(n//2,int(b*SR)); h[:i]*=np.linspace(0,1,i); h[n-j:]*=np.linspace(1,0,j); return x*h
def saege(fr,d): t=T(d); return 2*((fr*t)%1)-1
def summe(*p):
    n=max(int(a*SR)+len(x) for a,x,g in p); o=np.zeros(n)
    for a,x,g in p: i=int(a*SR); o[i:i+len(x)]+=x*g
    return o
# Geräusche: Name → Funktion(Dauer)
K={
 'bohrer':lambda d:huel(band(saege(118,d)*.6+saege(121,d)*.5+rau(d,1200,6000)*.5,120,5500)*(1+.25*np.sin(2*pi*13*T(d))),.05,.05)*.5,
 'wasser':lambda d:huel(rau(d,500,7000)*(.8+.2*np.sin(2*pi*5*T(d))),.04,.2)*.5, 'tropfen':lambda d:summe(*[(a,np.sin(2*pi*(700*T(.09)+5200*T(.09)**2))*np.exp(-T(.09)*40),.6) for a in np.arange(0,d,.42)]),
 'motor':lambda d:huel(band(saege(46,d)+saege(47.3,d)*.7+rau(d,60,300)*.8,35,420)*(1+.3*np.sin(2*pi*11*T(d))),.1,.3)*.55, 'piep':lambda d:summe(*[(a,np.sign(np.sin(2*pi*1100*T(.22)))*.4,.35) for a in np.arange(0,d,.5)]),
 'hupe':lambda d:huel(band(saege(311,d)+saege(392,d),200,2500),.02,.06)*.35, 'bums':lambda d:bums(.5), 'klopf':lambda d:bums(.16,170,80), 'plopp':lambda d:plopp(520), 'plopps':lambda d:summe(*[(i*.27,plopp(420+i*70),.8) for i in range(max(1,int(d/.27)))]),
 'wusch':lambda d:wusch(.3), 'glocke':lambda d:glocke(1568,.9), 'kling':lambda d:summe((0,glocke(1319,.8),.6),(.09,glocke(1760,.9),.6)), 'kasse':lambda d:summe((0,rau(.05,1500,9000),.6),(.07,glocke(2093,1.0),.7),(.1,glocke(2637,1.0),.5)),
 'fanfare':lambda d:summe(*[(i*.11,huel(band(saege(f,.3 if i<3 else .7)+saege(f*1.004,.3 if i<3 else .7),200,3200),.01,.12),.3) for i,f in enumerate((392,523,659,784))]),
 'traurig':lambda d:summe(*[(i*.24,huel(band(saege(f*(1+.012*np.sin(0)),.26 if i<2 else .7),150,1500),.02,.12),.4) for i,f in enumerate((294,277,247))]),
 'grille':lambda d:summe(*[(a,np.sin(2*pi*4300*T(.2))*np.maximum(0,np.sin(2*pi*30*T(.2)))*np.sin(pi*T(.2)/.2),.14) for a in np.arange(.1,d,.46)]), 'brutzel':lambda d:huel(rau(d,2500,9000)*(.35+.65*np.convolve(rng.random(int(d*SR))>.9994,np.exp(-np.arange(900)/200),'same').clip(0,1)),.05,.2)*.5,
 'regen':lambda d:huel(rau(d,900,7500),.1,.3)*.3, 'donner':lambda d:huel(rau(1.3,30,130)*np.exp(-T(1.3)*2.2),.02,.3), 'fax':lambda d:huel(summe((0,np.sin(2*pi*1100*T(.22)),.35),(.25,np.sin(2*pi*2100*T(.2)),.35),(.47,(np.sin(2*pi*1650*T(max(.1,d-.47)))+rau(max(.1,d-.47),800,3400))*np.sign(np.sin(2*pi*31*T(max(.1,d-.47)))),.25)),.01,.05),
 'drucker':lambda d:huel(summe(*[(a,rau(.07,700,5000),.35) for a in np.arange(0,d-.08,.12)]),.01,.02), 'papier':lambda d:rau(.5,1800,8500)*np.abs(np.sin(2*pi*7*T(.5)))*np.exp(-T(.5)*2)*.6, 'klick':lambda d:summe((0,rau(.03,1800,9000),.8),(.05,rau(.03,900,6000),.5)), 'licht':lambda d:summe((0,rau(.03,1000,7000),.9),(.03,glocke(2349,.8),.35)),
 'tippen':lambda d:summe(*[(a+z*.05,rau(.025,1500,7000),.45) for a,z in zip(np.arange(0,d,.11),rng.random(99))]), 'schnarch':lambda d:summe(*[(a,huel(band(saege(72,.6),50,900)*np.sin(pi*T(.6)/.6),.05,.1),.6) for a in np.arange(0,d-.5,1.05)]), 'telefon':lambda d:summe(*[(a,huel(.3*np.sin(2*pi*(1320 if i%2 else 1050)*T(.2))+.2*np.sign(np.sin(2*pi*88*T(.2))),.01,.03),.8) for i,a in enumerate(np.arange(0,d-.1,.42))]),
 'kratz':lambda d:rau(.35,1500,9000)*np.sin(2*pi*(9*T(.35)+20*T(.35)**2))*np.exp(-T(.35)*4)*.8, 'eis':lambda d:huel(rau(d,2500,8000)*np.abs(np.sin(2*pi*.7*T(d))),.05,.1)*.35, 'jubel':lambda d:huel(rau(d,500,3200)*(.6+.4*np.sin(2*pi*6*T(d))),.1,.4)*.45, 'zisch':lambda d:rau(.4,2500,10000)*np.exp(-T(.4)*9), 'quietsch':lambda d:np.sin(2*pi*(900*T(.3)+900*T(.3)**2))*np.sin(pi*T(.3)/.3)*.3, 'schrill':lambda d:summe((0,bums(.5),.9),(0,huel(band(saege(233,.7)+saege(247,.7)+saege(311,.7),150,3000),.005,.35),.3)),
 'ticken':lambda d:summe(*[(a,rau(.02,2500,8000),.6) for a in np.arange(0,d,.1)]), 'zikade':lambda d:huel(np.sin(2*pi*5200*T(d))*(np.sin(2*pi*52*T(d))>0)*.12,.1,.2), 'schritt':lambda d:summe(*[(a,bums(.14,150,70),.6) for a in np.arange(0,d,.3)]), 'kuss':lambda d:summe((0,rau(.05,2000,7000),.4),(.05,plopp(900),.6)), 'maschine':lambda d:huel(rau(d,40,170)*(.6+.4*np.sin(2*pi*2.4*T(d))),.02,.1)}
# Musik: je Folge andere Tonart und Muster, damit die Serie nicht eintönig klingt
SCHLEICH=[([0,0,3,0,7,6,0,3,0,0,3,0,8,7,0,2],[-12,-12,-16,-17]),([0,7,0,3,0,7,2,0,0,7,0,3,5,3,2,0],[-12,-9,-14,-12]),([0,0,0,3,5,0,6,7,0,0,0,3,5,6,5,3],[-12,-12,-7,-5])]
FROH=[([7,0,12,16,0,12,19,0,9,0,12,17,0,16,14,12],[-12,-12,-7,-5]),([0,4,7,0,12,0,7,4,5,9,12,0,14,12,11,7],[-12,-8,-7,-5]),([12,0,7,0,9,7,4,0,5,0,9,12,11,0,7,0],[-12,-5,-7,-5])]
def folge(fo,von,zu):
    d=json.load(open(H/'daten'/f'{fo}.json')); P={z['id']:z['start'] for z in d['zeilen']}; nr=int(fo[:2]); N=int(d['ende']*SR); mus=np.zeros(N); fx=np.zeros(N)
    def put(b,t,x,g=1):
        i=max(0,int(t*SR)); x=x[:max(0,N-i)]; b[i:i+len(x)]+=x*g
    ids=list(P)
    an={z['id']:z.get('anker') or [[0,0],[9,9]] for z in d['zeilen']}; neu=lambda k,o:o if o<.1 else .1+float(np.interp(o-.1,[q[1] for q in an[k]],[q[0] for q in an[k]]))
    for k,o,name,dau,g in G[fo]:
        o=neu(k,o); put(fx,P[k]-.1+o,K[name](dau or max(.3,P[ids[ids.index(k)+1]]-P[k]-o)),g)
    for i in ids[1:]:
        if i not in 'xgz': put(fx,P[i]-.14,wusch(.2),.13)
    x=P['x']-.1; put(fx,x,K['motor'](.9),.16); put(fx,x+.62,bums(.4),.5); put(fx,x+.72,glocke(1047,.9),.16)
    for i in range(4): put(fx,x+1.1+i*.17,plopp(460+i*80),.34)
    put(fx,P['g']-.1,wusch(.28),.2); q=P['z']-.1
    for n,fr in enumerate((523,659,784,1047)): put(fx,q+.05+n*.05,zupf(fr,1.2),.15)
    put(fx,q+.05,plopp(350),.35); put(fx,q+.85,K['kling'](0),.14)
    no=lambda m:440*2**((m-69)/12); b=60/(118+nr*5%17)/2; ton=57+(nr*5)%7
    def lauf(a,e,mu,g,base):
        m,ba=mu; k=0
        while a+k*b<e-.05:
            v=m[k%16]
            if v or k%16==0: put(mus,a+k*b,zupf(no(base+v)),g)
            if k%4==0: put(mus,a+k*b,zupf(no(base+ba[k//4%4]),.6),g*1.5)
            k+=1
    still=P[ids[ids.index('x')-1]]-.15; lauf(.05,still,SCHLEICH[nr%3],.085,ton); lauf(P['x']+.55,d['ende']-.5,FROH[nr%3],.082,ton+3)
    r=wave.open(f'{von}/{fo}.wav'); s=np.frombuffer(r.readframes(r.getnframes()),np.int16)/32768; f=r.getframerate(); st=np.interp(np.arange(0,len(s)*SR/f)/SR*f,np.arange(len(s)),s); voc=np.zeros(N); n=min(N,len(st)); voc[:n]=st[:n]
    env=np.convolve(np.abs(voc),np.ones(4800)/4800,'same'); a=np.minimum(1,env/.03); mix=np.tanh((voc*2.6+fx*(1-.45*a)*.75+mus*(1-.5*a)*1.1)*.95)
    w=wave.open(f'{zu}/{fo}.wav','wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix,-1,1)*30000).astype(np.int16).tobytes()); w.close(); print(fo,round(N/SR,2),round(float(np.abs(mix).max()),2))
if __name__=='__main__':
    for fo in sys.argv[3:] or list(G): folge(fo,sys.argv[1],sys.argv[2])
