// Zeitplan kommt aus daten.js (sprechen.py). render(t) zeichnet genau ein Bild, darum läuft alles ohne Zufall.
const $=i=>document.getElementById(i), cl=x=>x<0?0:x>1?1:x, sg=(t,a,b)=>cl((t-a)/(b-a)), aus=x=>1-Math.pow(1-cl(x),3), io=x=>{x=cl(x);return x*x*(3-2*x)};
const pop=x=>{x=cl(x);const c=2.2;return x<=0?0:1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)}, S=Math.sin, C=Math.cos;
const tr=(i,s)=>$(i).setAttribute('transform',s), op=(i,o)=>$(i).setAttribute('opacity',o), z=n=>{const x=S(n*127.1)*43758.5;return x-Math.floor(x)};
const P={};PLAN.forEach(p=>P[p.id]=p.start); const E=P.i+1.95, DAUER=E+2.0; window.DAUER=DAUER;
// Szenen: von, bis
const SZ={s1:[0,P.c-.12],s2:[P.c-.12,P.d-.08],s3:[P.d-.08,P.e-.12],s4:[P.e-.12,P.f-.18],s5:[P.f-.18,P.g-.1],s6:[P.g-.1,P.h-.1],s7:[P.h-.1,P.i-.12],s8:[P.i-.12,E],s9:[E,99]};
// Klebeband-Texte: Seiten mit Zeilen [Zeit, Text]
const TX=[
 [0,P.a+1.58,[[-1,'Unsere <b>Rechnung</b>'],[-1,'vom Elektriker']]],
 [P.a+1.58,P.b-.05,[[P.a+1.58,'war in der'],[P.a+1.95,'<b>Waschmaschine.</b>']]],
 [P.b-.05,P.c-.12,[[P.b-.02,'<b>15.000 Euro.</b>'],[P.b+1.03,'Bei 40 Grad.']]],
 [P.c-.12,P.d-.08,[[P.c-.05,'Ich wollte sie nur'],[P.c+.7,'kurz <b>einstecken.</b>']]],
 [P.d+.93,P.e-.12,[[P.d+.93,'Der <b>Elektriker</b>'],[P.d+1.3,'ruft an.']]],
 [P.e-.12,P.f-.18,[[P.e,'„Haben Sie meine'],[P.e+.76,'<b>Rechnung</b> bekommen?“']]],
 [P.f-.18,P.g-.1,[[P.f,'„Ja. Sie ist …'],[P.f+1.12,'<b>sehr sauber.</b>“']]],
 [P.g-.1,P.h-.1,[[P.g,'Seitdem <b>fotografiere</b>'],[P.g+1.25,'ich jede Rechnung.']]],
 [P.h-.1,P.k-.05,[[P.h,'<b>Planory</b> liest Firma,'],[P.h+1.78,'Betrag und Datum aus.']]],
 [P.k-.05,P.i-.12,[[P.k,'Kurz prüfen.'],[P.k+1.0,'<b>Fertig.</b>']]],
 [P.i-.12,E,[[P.i,'Und die Hose darf'],[P.i+.74,'wieder in die <b>Wäsche.</b>']]]];
let seite=-1;
function texte(t){
  const n=TX.findIndex(s=>t>=s[0]&&t<s[1]);
  if(n!==seite){seite=n;$('cap').innerHTML=n<0?'':TX[n][2].map(z=>`<div class="kl">${z[1]}</div>`).join('')}
  if(n<0)return;
  [...$('cap').children].forEach((e,i)=>{const p=pop(sg(t,TX[n][2][i][0],TX[n][2][i][0]+.2)),r=(i?1.6:-2)*(n%2?1:-1);
    const f=Math.min(1,1000/e.offsetWidth);e.style.transform=`rotate(${r}deg) scale(${p*f})`;e.style.opacity=p>0?1:0});
}
const BL=[...Array(16)].map((_,i)=>({x:120+z(i)*840,s:.6+z(i+40)*.9,r:16+z(i+80)*40,o:z(i+9)}));
$('blasen').innerHTML=BL.map(b=>`<circle r="${b.r}"/>`).join(''); $('schaum').innerHTML=[...Array(12)].map((_,i)=>`<circle r="${22+z(i+5)*26}"/>`).join('');
$('str').innerHTML=[0,1].map(k=>[...Array(8)].map((_,i)=>`<path d="M${150+i*98} ${k?1190:850}l44-30h44l-44 30z" fill="#16191F"/>`).join('')).join('');
const BT=['15.168','4.320','1.180'];
$('tr').querySelectorAll('path').forEach((e,i)=>e.id='tr'+i);
$('blaetter').innerHTML=[[300,1010,-9],[780,1090,7],[520,1500,-3]].map((b,i)=>`<g id="bl${i}" transform="translate(${b[0]} ${b[1]}) rotate(${b[2]})">${$('rg').innerHTML.replace('15.168',BT[i])}</g>`).join('');
$('innen').innerHTML=BT.map((b,i)=>`<g id="in${i}" transform="scale(.98) translate(0 -46)">${$('rg').innerHTML.replace('15.168',b)}</g>`).join('');
fetch('../../Marketing_Assets/1_Branding/Planory_Logo.svg').then(r=>r.text()).then(s=>{$('lgi').innerHTML=s.replace('<svg ','<svg x="-150" y="-150" width="300" height="300" style="position:static" ');bereit()});
const KL=[P.g+.5,P.g+1.2,P.g+1.85], KP=[[300,1010,-9],[780,1090,7],[520,1330,-3]];
function render(t){
  let sz='s9';for(const k in SZ){const an=t>=SZ[k][0]&&t<SZ[k][1];$(k).style.display=an?'':'none';if(an)sz=k}
  const u=t-SZ[sz][0]; texte(t); let bl=0;
  if(sz==='s1'){
    const kr=1+1.4*sg(t,1.5,2.4), zo=1.1-.1*aus(t/.5)+.05*pop(sg(t,P.b,P.b+.25)), d=[S(t*61)*7*kr,C(t*47)*5*kr];
    tr('wm',`translate(${540+d[0]} ${1185+d[1]}) rotate(${S(t*38)*.8*kr}) scale(${zo}) translate(-540 -1130)`);
    tr('dreh',`translate(540 1210) rotate(${t*430})`);
    let w='M260 1480V'+(1230+S(t*9)*10);for(let x=260;x<=830;x+=30)w+=`L${x} ${1235+S(x*.03+t*13)*20}`;$('wa').setAttribute('d',w+'V1480z');
    [...$('schaum').children].forEach((c,i)=>{c.setAttribute('cx',285+i*46+S(t*5+i)*12);c.setAttribute('cy',1232+S(t*13+i*1.4)*20)});
    const px=C(t*7.5)*24,py=S(t*7.5)*24;tr('p1',`translate(${px} ${py})`);tr('p2',`translate(${px} ${py})`);tr('br',`translate(0 ${S(t*20)*5-14*sg(t,P.b,P.b+.2)})`);
    $('disp').textContent=t<P.b+1.1?['RUMS','PLOP'][Math.floor(t*3)%2]:(Math.floor(t*7)%2?'40 °C':'');
    const e=pop(sg(t,P.b+.02,P.b+.24));tr('etik',`translate(530 ${1245}) rotate(-9) scale(${e*(1+.03*S(t*30))})`);op('etik',e>0?1:0);
    [...$('blasen').children].forEach((c,i)=>{const b=BL[i],y=((t*b.s*.42+b.o)%1);c.setAttribute('cx',b.x+S(t*4+i)*22);c.setAttribute('cy',1700-y*1250);c.setAttribute('opacity',y<.92?1:0)});
  }
  if(sz==='s2'){const r=io(sg(u,.05,.75)),pt=[.95,1.25].map(a=>{const x=sg(t,P.c+a,P.c+a+.22);return S(x*Math.PI)}),pp=pt[0]+pt[1];
    tr('hose',`scale(1 ${1})`);tr('ein',`translate(${825-60*(1-r)} ${620+570*r}) rotate(${-14*(1-r)}) scale(${1-.02*r})`);
    tr('h2',u<.85?`translate(${835-60*(1-r)} ${505+560*r}) rotate(${172+8*(1-r)}) scale(1.2)`:`translate(850 ${1330-90*(1-pp)}) rotate(176) scale(1.25)`);op('pat',pp>.35?1:0)}
  if(sz==='s3'){const a=t<P.d+.93;$('tafel').style.display=a?'':'none';$('tel').style.display=a?'none':'';const p=pop(sg(u,0,.22));tr('tafel',`translate(540 1005) rotate(${-5+S(u*18)*1.2*Math.exp(-u*4)}) scale(${p*1.08}) translate(-540 -1005)`);
    const v=t-(P.d+.93),br=Math.floor(v*4.4)%2===0?1:.15;tr('tel',`translate(${540+S(v*95)*11*br} ${1195+C(v*83)*7*br}) rotate(${S(v*88)*2.6*br}) scale(${.9+.1*pop(sg(v,0,.2))}) translate(-540 -1195)`);op('wel',br>.5?1:0)}
  if(sz==='s4'){const e=ENV[Math.floor(t*30)]||0;$('mu4').setAttribute('ry',12+58*Math.min(1,e));tr('ele',`translate(540 ${1300+S(t*26)*5*e}) rotate(${S(t*9)*1.6}) scale(${1+.09*aus(u/.25)+.03*e}) translate(-540 -1250)`);op('wut',(Math.floor(t*9)%2)?1:.25)}
  if(sz==='s5'){const e=ENV[Math.floor(t*30)]||0,k=1+.2*io(u/2.6);$('mu5').setAttribute('ry',6+44*Math.min(1,e));tr('ich',`translate(540 1200) scale(${k}) translate(-540 -1200)`);
    const bk=io(sg(u,.55,.85))-io(sg(u,1.55,1.75));tr('a1',`translate(${-20*bk} ${24*bk})`);tr('a2',`translate(${-20*bk} ${24*bk})`);tr('fet',`translate(${240} ${1980-560*aus(sg(u,.35,.75))}) rotate(${-6+S(t*3)*2}) scale(1.25)`);
    [0,1].forEach(i=>{const f=((u*.7+i*.45)%1);tr('tr'+i,`translate(0 ${f*230})`);op('tr'+i,f<.85?1:0)})}
  if(sz==='s6'){let i=KL.findIndex(k=>t<k+.12);if(i<0)i=2;const v=i?io(sg(t,KL[i-1]+.12,KL[i]-.14)):io(sg(u,0,.35)),A=i?KP[i-1]:[540,2300,0],B=KP[i],m=j=>A[j]+(B[j]-A[j])*v;
    const kl=Math.max(...KL.map(k=>t>=k?Math.exp(-(t-k)*16):0));tr('kam',`translate(${m(0)} ${m(1)+90}) rotate(${m(2)*.8}) scale(${1.12-.06*kl})`);$('aus').setAttribute('r',44-14*kl);op('innen',v>.6?1:.25);BT.forEach((_,n)=>$('in'+n).style.display=n===i?'':'none');bl=kl*.95;if(kl<.05)bl=0}
  if(sz==='s7'){const h=P.h,k=P.k,s1=io(sg(t,h+1.42,h+1.72))-io(sg(t,h+2.4,h+2.66)),s2=io(sg(t,k-.05,k+.22)),H=1489,f=t>=k+.98;
    const y5=502-309-s1*(1180+0)-s2*1180, y5b=(s2>0?502+1180*(1-s2)-309*s2:502+1180*(1-s1));
    tr('ph',`translate(540 1092) scale(${.9+.1*aus(u/.3)}) translate(-540 ${-1092+260*(1-aus(u/.3))})`);
    $('b5').setAttribute('y',y5);$('b5b').setAttribute('y',y5b);$('b5b').style.display=(s1>0||s2>0)?'':'none';$('b5').style.display=s2>=1?'none':'';$('b6').setAttribute('y',502-309);$('b6').style.display=f?'':'none';if(f){$('b5b').style.display='none'}
    const ri=(i,x,y,rx,ry,a,b)=>{const e=$(i),p=aus(sg(t,a,a+.24)),an=t>=a&&t<b;e.style.display=an?'':'none';e.setAttribute('d',`M${x+rx*.9} ${y-ry*.55}C${x+rx*.4} ${y-ry*1.35} ${x-rx*1.1} ${y-ry*1.2} ${x-rx} ${y}C${x-rx*.95} ${y+ry*1.3} ${x+rx*1.05} ${y+ry*1.25} ${x+rx} ${y-ry*.1}C${x+rx*.98} ${y-ry*.7} ${x+rx*.6} ${y-ry} ${x+rx*.2} ${y-ry*1.02}`);const L=e.getTotalLength();e.style.strokeDasharray=L;e.style.strokeDashoffset=L*(1-p)};
    ri('r1',500,1372,300,70,h+.92,h+1.45);ri('r2',420,768,210,68,h+1.82,h+2.42);ri('r3',400,1506,220,68,h+2.72,k-.06);
    if(t>=k+.5&&t<k+.98)ri('r1',709,1503,130,60,k+.5,k+.98);
    const g=pop(sg(t,k+1.02,k+1.26));tr('hk',`translate(800 760) rotate(${8-20*(1-g)}) scale(${g*1.15})`);op('hk',g>0?1:0)}
  if(sz==='s8'){tr('lh',`translate(540 ${805+S(t*5)*6}) rotate(${S(t*4.2)*7}) scale(1.08)`);tr('son',`translate(${0} 0) rotate(${t*20} 860 640) scale(1)`)}
  if(sz==='s9'){const p=pop(u/.32);tr('logo',`translate(540 730) scale(${p*1.1})`);['ln','lt','lu'].forEach((i,n)=>{const q=aus(sg(u,.18+n*.13,.45+n*.13));op(i,q);tr(i,`translate(0 ${(1-q)*40})`)});const q=pop(sg(u,.5,.8));tr('lk',`translate(540 1258) scale(${q*(1+.025*S(u*7))})`)}
  $('blitz').style.opacity=bl;
}
window.render=render;
function bereit(){Promise.all([document.fonts.load('800 80px A'),document.fonts.load('60px M'),...['b5','b5b','b6'].map(i=>$(i).decode?.().catch(()=>{}))]).then(()=>{render(0);setTimeout(()=>window.READY=true,400)})}
