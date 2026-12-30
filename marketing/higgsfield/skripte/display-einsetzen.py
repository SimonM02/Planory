import numpy as np, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
def bild(name, cx, y1, y2, crop, ziel, rand):
    f=Image.open(name).convert('RGB'); w,h=f.size; G=np.asarray(f).astype(int).mean(2)
    mitte=(y1+y2)//2; yy=range(y1+110,y2-110,10)
    def kante(y,ri):
        x=cx
        while 0<x<w-1 and G[y][x]>=110: x+=ri
        return x-ri*.5
    l=np.array([kante(y,-1) for y in yy]); q=np.array([kante(y,1) for y in yy])
    def fit(u,v):
        u=np.array(u,float); v=np.array(v,float); med=np.median(v); g=np.abs(v-med)<14; p=np.polyfit(u[g],v[g],1); r=np.abs(np.polyval(p,u)-v)<2.5; return np.polyfit(u[r],v[r],1)
    fl,fq=fit(yy,l),fit(yy,q); xx=range(int(np.median(l))+110,int(np.median(q))-110,10)
    def kv(x,ri):
        y=mitte
        while G[y][x]>=110: y+=ri
        return y-ri*.5
    ft,fb=fit(xx,[kv(x,-1) for x in xx]),fit(xx,[kv(x,1) for x in xx])
    ec=lambda v,o:((v[0]*o[1]+v[1])/(1-v[0]*o[0]),o[0]*(v[0]*o[1]+v[1])/(1-v[0]*o[0])+o[1]); E=np.array([ec(fl,ft),ec(fq,ft),ec(fq,fb),ec(fl,fb)]); print(name,E.round(1).tolist())
    # Bildschirm in voller Auflösung zeichnen
    app=Image.open('/home/user/Planory/marketing/Marketing_Assets/2_Screenshots/07_Budgetuebersicht.png').convert('RGB'); W=1170; Hh=round(W*(E[3][1]-E[0][1])/(E[1][0]-E[0][0])); ST=150
    S=Image.new('RGB',(W,Hh),app.getpixel((600,40))); S.paste(app,(0,ST)); d=ImageDraw.Draw(S); fo=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-SemiBold.otf',50); d.text((150,64),'10:24',font=fo,fill='#111',anchor='lt')
    d.rounded_rectangle((W/2-185,36,W/2+185,142),53,fill='#000'); d.ellipse((W/2+104,66,W/2+150,112),fill='#0b0d16'); d.ellipse((W/2+118,78,W/2+134,94),fill='#1b2340')
    for i,b in enumerate((16,24,32,40)): d.rounded_rectangle((868+i*17,104-b,879+i*17,104),4,fill='#111')
    for r,wi in ((34,8),(21,8)): d.arc((968-r,96-r,968+r,96+r),225,315,fill='#111',width=wi)
    d.ellipse((961,88,975,102),fill='#111'); d.rounded_rectangle((1016,68,1086,104),11,outline='#777',width=4); d.rounded_rectangle((1022,74,1068,98),6,fill='#111'); d.rounded_rectangle((1090,79,1095,93),2,fill='#777')
    x0,y0,b=crop; hc=b*1.25; OW,OH=ziel; k=OW/b; ss=2; P=[((x-x0)*k*ss,(y-y0)*k*ss) for x,y in E]
    def homo(src,dst):
        M=[];v=[]
        for (x,y),(u,z) in zip(dst,src): M+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-z*x,-z*y]]; v+=[u,z]
        return np.linalg.solve(np.array(M,float),np.array(v,float))
    pad=80; gr=(W+2*pad,Hh+2*pad); H_=homo([(pad,pad),(W+pad,pad),(W+pad,Hh+pad),(pad,Hh+pad)],P); warp=lambda im:im.transform((OW*ss,OH*ss),Image.PERSPECTIVE,H_,Image.BICUBIC).resize((OW,OH),Image.LANCZOS)
    big=Image.new('RGB',gr,'#050608'); big.paste(S,(pad,pad)); m=Image.new('L',gr,0); R=142; ImageDraw.Draw(m).rounded_rectangle((pad,pad,W+pad-1,Hh+pad-1),R,fill=255)
    be=Image.new('L',gr,0); ImageDraw.Draw(be).rounded_rectangle((pad-rand,pad-rand,W+pad+rand,Hh+pad+rand),R+rand,fill=255)
    base=f.crop((x0,y0,x0+b,y0+round(hc))).resize((OW,OH),Image.LANCZOS); base=base.filter(ImageFilter.UnsharpMask(2.2,70,2)); A=np.asarray(base).astype(np.float32)
    s=np.asarray(warp(big)).astype(np.float32); sm=np.asarray(warp(m)).astype(np.float32)[...,None]/255; bm=np.asarray(warp(be)).astype(np.float32)[...,None]/255
    yy_=np.linspace(0,1,OH)[:,None,None]; licht=1.0-.02*yy_; schirm=(s*np.array([.985,.985,.98]))*licht
    O=A*(1-bm)+np.array([6,7,9],np.float32)*bm; O=O*(1-sm)+schirm*sm
    rng=np.random.default_rng(3); ko=np.asarray(Image.fromarray(rng.normal(128,20,(OH,OW)).clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1))).astype(np.float32)[...,None]-128
    O=O+ko*.3*(1-bm); return Image.fromarray(O.clip(0,255).astype(np.uint8))
Z='/home/user/Planory/marketing/higgsfield/bilder/'
a=bild('a.png',int(400/800*1817),575,1700,(255,330,1390),(2160,2700),26); a.save(Z+'baustelle-budget-hand-4x5.jpg',quality=94,subsampling=0)
b=bild('b.png',905,670,1620,(170,300,1420),(2160,2700),30); b.save(Z+'baustelle-budget-4x5.jpg',quality=94,subsampling=0)
c=Image.new('RGB',(1610,1005)); c.paste(a.resize((800,1000),Image.LANCZOS),(0,2)); c.paste(b.resize((800,1000),Image.LANCZOS),(808,2)); c.save('ab2.jpg',quality=92)
a.crop((560,330,1660,1430)).resize((900,900),Image.LANCZOS).save('na.jpg',quality=92)
