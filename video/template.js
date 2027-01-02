// Видеошаблоны. Вся картинка зависит только от времени t, поэтому просмотр и готовый файл совпадают.
// Каждый шаблон: plan(items) раскадровка, draw(x,t,o) кадр, size(item,i) размер карточки, spots места в сторис и посте.
export const FONTS = {
  tall:  {name:'LR Sans', fam:'ny-tall', track:-.02},
  a24:   {name:'a24', fam:'ny-a24', track:0},
  roscha:{name:'roscha', fam:'ny-roscha', track:-.02},
  chava: {name:'chava', fam:'ny-chava', track:-.06},
  play:  {name:'italic', fam:'ny-playi', track:-.05},
};
export const PALS = [['#d3282c','#fff1e2'],['#ffcf99','#351711'],['#ffb4cb','#5a0f2c'],['#b5d0ff','#14265f'],['#bfe0b2','#12352a'],['#d3c2ff','#2f1b60'],['#20336f','#ffe7c4'],['#0d4637','#ffd9e6'],['#eee9e1','#1b1b1b'],['#121212','#ff5031'],['#a9a9a6','#141414'],['#d3d5d9','#1b1b1b']];
export const SIZES = {story:[1080,1920], post:[1080,1440]};
export const LIMIT=20;
const IN=.62, W=1080;

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), lerp=(a,b,k)=>a+(b-a)*k;
const out=x=>1-Math.pow(1-clamp(x),4), io=x=>{x=clamp(x);return x<.5?8*x**4:1-Math.pow(-2*x+2,4)/2;};
const back=x=>{x=clamp(x)-1;return 1+2.1*x**3+1.1*x*x;};
const rnd=n=>{const v=Math.sin(n*127.1+11.7)*43758.5453;return (v-Math.floor(v))*2-1;};
export const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:Math.round(w),height:Math.round(h)});

/* карточка: рамка из полароида, середина вытянута под вертикальное фото 3:4 */
const PW=497, WIN=[32,37,430,573], PH=734, Q=1.72;           // единицы исходной картинки и запас четкости
export const FACE=[PW*Q,PH*Q].map(Math.round), HOLE=WIN.map(v=>v*Q);
let frame, shade, snow, grain;
export async function load(){
  const img=s=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src='img/'+s+'.webp';});
  const [p,s]=await Promise.all([img('polaroid'),img('snow'),...Object.values(FONTS).map(f=>document.fonts.load(`40px "${f.fam}"`,'Год 2027')),document.fonts.load('40px "LR Sans"','год')]);
  frame=canvas(...FACE); let x=frame.getContext('2d'); x.scale(Q,Q);
  x.drawImage(p,39,25,PW,75,0,0,PW,75.5); x.drawImage(p,39,100,PW,370,0,75,PW,503.5); x.drawImage(p,39,470,PW,156,0,578,PW,156);
  shade=canvas(400,560); x=shade.getContext('2d'); x.shadowColor='#000'; x.shadowBlur=46; x.shadowOffsetX=1000; x.fillRect(-1000+50,50,300,460);
  grain=canvas(540,960); x=grain.getContext('2d'); const d=x.createImageData(540,960), n=new Float32Array(540*960); let seed=7; const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<n.length;i++) n[i]=R(); // волокна бумаги: шум, чуть размазанный по горизонтали
  for(let i=0;i<n.length;i++){ const v=228+((n[i]+(n[i-1]||0)+(n[i-2]||0)+(n[i-541]||0))/4-.5)*84; d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v; d.data[i*4+3]=255; } x.putImageData(d,0,0);
  snow=canvas(728,968); snow.getContext('2d').drawImage(s,0,0,728,968);
}
// src: картинка, видео или canvas; crop: zoom 1..3, px/py от -1 до 1
export function paint(item,tpl,i,src,sw,sh){ const T=TEMPLATES[tpl], pol=!!T.polaroid, [fw,fh]=pol?FACE:T.size(item,i).map(Math.round), key=tpl+fw+'x'+fh;
  if(item.key!==key){ if(item.face) item.face.width=0; item.face=canvas(fw,fh); item.key=key; if(pol) item.face.getContext('2d').drawImage(frame,0,0); else if(T.border){ const c=item.face.getContext('2d'); c.fillStyle='#fff'; c.fillRect(0,0,fw,fh); } }
  const x=item.face.getContext('2d'), m=T.border||0, [hx,hy,hw,hh]=pol?HOLE:[m,m,fw-2*m,fh-2*m];
  if(src&&sw&&sh){ const k=Math.max(hw/sw,hh/sh)*(item.zoom||1), w=hw/k, h=hh/k;
    x.drawImage(src,(sw-w)/2*(1+(item.px||0)),(sh-h)/2*(1+(item.py||0)),w,h,hx,hy,hw,hh); }
}
// снимок сохраняет свои пропорции, крайности подрезаются
const shape = (it,long,min=.72,max=1.34) => { const r=clamp((it.sw||3)/(it.sh||4),min,max); return r<1?[long*r,long]:[long,long/r]; };
export function caption(item,font,ink){ const f=item.face; if(!f||!item.key.startsWith('polaroid')) return; const x=f.getContext('2d'), top=HOLE[1]+HOLE[3]+2, h=FACE[1]-top;
  x.drawImage(frame,0,top,FACE[0],h,0,top,FACE[0],h); const t=(item.text||'').trim(); if(!t) return;
  const l=line(t,font), s=Math.min(FACE[0]*.8/l.w, 88/l.capH); x.fillStyle=ink; letters(x,l,s,(FACE[0]-l.w*s)/2,top+h*.47+l.capH*s/2); }

/* надписи: ширина считается по краям самих букв */
const probe=canvas(8,8).getContext('2d'), memo=new Map();
function line(text,font){ const key=font+'|'+text; if(memo.has(key)) return memo.get(key);
  const f=FONTS[font], c=[...text]; probe.font=`200px "${f.fam}"`; const g=[]; let up=0,dn=0;
  c.forEach((ch,i)=>{ const m=probe.measureText(ch); g.push({ch,x:(probe.measureText(c.slice(0,i+1).join('')).width-m.width)/200+i*f.track, l:-m.actualBoundingBoxLeft/200, r:m.actualBoundingBoxRight/200}); up=Math.max(up,m.actualBoundingBoxAscent/200); if(ch!==' ')dn=Math.max(dn,m.actualBoundingBoxDescent/200); });
  const x0=g[0].x+g[0].l, last=g[g.length-1], capH=probe.measureText('н').actualBoundingBoxAscent/200;
  for(const o of g) o.x-=x0; const r={g,font:f.fam,w:last.x+last.r,up,dn,capH}; if(memo.size>300) memo.clear(); memo.set(key,r); return r; }
function letters(x,l,s,px,py,anim){ x.font=`${s}px "${l.font}"`; x.textBaseline='alphabetic'; l.g.forEach((o,i)=>{ const d=anim?anim(i,l.g.length):0; if(d!==null) x.fillText(o.ch,px+o.x*s,py+d); }); }
// перебор переносов: выбираем тот, где строки от края до края и лучше всего занимают высоту
const fits=new Map();
export function fit(text,font,w,h){ const key=[text,font,w,h].join('|'); if(fits.has(key)) return fits.get(key);
  const a=text.trim().split(/\s+/).filter(Boolean).slice(0,9), n=a.length; let best=null; if(!n) return {rows:[],h:0};
  for(let m=0;m<1<<(n-1);m++){ const rows=[[a[0]]]; for(let i=1;i<n;i++) m>>(i-1)&1?rows.push([a[i]]):rows[rows.length-1].push(a[i]);
    const gap=w*.03, ls=rows.map(r=>{ const l=line(r.join(' '),font); return {l,s:Math.min(w/l.w,h*.62/l.up)}; });
    const H=ls.reduce((v,r)=>v+(r.l.up+r.l.dn)*r.s,0)+gap*(ls.length-1), k=Math.min(1,h/H), wide=ls.reduce((v,r)=>v+r.l.w*r.s*k/w,0)/ls.length, score=Math.min(1,H/h)*wide*wide;
    if(!best||score>best.score) best={score,h:H*k,rows:ls.map(r=>({l:r.l,s:r.s*k,gap:gap*k}))}; }
  if(fits.size>200) fits.clear(); fits.set(key,best); return best; }
function block(x,b,cx,cy,w,tIn,tOut){ let y=cy-b.h/2, n=0;
  for(const r of b.rows){ const hh=(r.l.up+r.l.dn)*r.s, base=y+r.l.up*r.s, px=cx-r.l.w*r.s/2, moving=tIn<1.4||tOut>0;
    x.save(); if(moving){ x.beginPath(); x.rect(cx-w/2-60,y-4,w+120,hh+8); x.clip(); }
    letters(x,r.l,r.s,px,base,i=>{ const a=out((tIn-n*.11-i*.028)/.6), z=tOut>0?io((tOut-n*.03-i*.012)/.42):0; return a<=0||z>=1?null:(1-a)*(hh+20)-z*(hh+20); });
    x.restore(); y+=hh+r.gap; n++; } }

/* раскадровка: at когда кадр появляется, play сколько секунд в нем идет видео */
function timeline(items,intro,final,shot,clip,play,first=0){ let t=intro; const len=i=>i.kind==='video'?clip:shot, rest=items.slice(first), sum=rest.reduce((a,i)=>a+len(i),0), k=Math.min(1,(LIMIT-intro-final)/Math.max(sum,.1));
  const shots=items.map((it,i)=>{ if(i<first) return {at:0,play:1e3}; const d=len(it)*k, s={at:t,play:Math.min(play,it.kind==='video'?Math.max(d+.5,play):play)}; t+=d; return s; });
  const p={shots,end:t,total:t+final}; for(const s of shots) s.play=Math.min(s.play,p.total-s.at); return p; }
// какие снимки сейчас живые: видео в них идет, остальные замерли на последнем кадре
export const live=(p,t)=>p.shots.flatMap((s,i)=>t>=s.at&&t<s.at+s.play?[i]:[]);
const sheet=(x,bg,H)=>{ x.globalAlpha=1; x.fillStyle=bg; x.fillRect(0,0,W,H); };
const paper=(x,H,a)=>{ x.globalCompositeOperation='multiply'; x.globalAlpha=a; x.drawImage(grain,0,0,W,H); x.globalCompositeOperation='source-over'; x.globalAlpha=1; };
const credit=(x,y,fg,a)=>{ x.globalAlpha=clamp(a)*.75; x.fillStyle=fg; x.font='30px "LR Sans"'; x.textAlign='center'; x.textBaseline='alphabetic'; x.fillText('lyubov.site',W/2,y); x.textAlign='left'; x.globalAlpha=1; };
const shadow=(x,w,h,lift,a=.3)=>{ const q=1+lift*.12; x.globalAlpha=a*(1-lift*.45); x.drawImage(shade,-w*.667*q+lift*50,-h*.609*q+h*.014+lift*130,w*1.333*q,h*1.217*q); x.globalAlpha=1; };

// места в финальной раскладке: ряд над фразой и ряд под ней
function spots(n,H){ const top=Math.ceil(n/2), tall=H>1600, r=[]; 
  for(let i=0;i<n;i++){ const up=i<top, m=up?top:n-top, j=up?i:i-top, w=({1:600,2:520,3:430,4:370})[m]*(tall?1:.84), step=({1:0,2:470,3:345,4:262})[m];
    const edge=tall?400:255, zig=(m>2?(j%2?-1:1)*(tall?50:34):0)*(up?1:-1); r.push({x:W/2+(j-(m-1)/2)*step,y:(up?edge-20:H-edge+20)+zig,r:rnd(i+40)*.1+(j-(m-1)/2)*.05*(up?1:-1),s:w/FACE[0]}); } return r; }

// o: {items, plan, format, title, final, font, pal, snow}
function polaroids(x,t,o){
  const H=SIZES[o.format][1], {items:its,plan:p}=o, [bg,fg]=o.pal, tall=H>1600, end=p.end, n=its.length;
  sheet(x,bg,H);
  if(o.snow) flakes(x,t,H,1,.55);
  x.fillStyle=fg; const title=fit(o.title,o.font,W-56,tall?1380:1240); if(t<end+.8) block(x,title,W/2,H/2,W,t-.12,t-end);
  const g=io((t-end-.02)/.95), big=(tall?880:770)/FACE[0], sp=spots(n,H);
  for(let i=0;i<n;i++){ const s=p.shots[i], a=t-s.at; if(a<0) break; if(g===0&&p.shots[i+3]&&t>p.shots[i+3].at+.7) continue;
    const e=back(a/IN), dir=i%2?1:-1, depth=p.shots.reduce((d,q,k)=>k>i?d+out((t-q.at-.12)/.5):d,0), hit=p.shots.reduce((d,q,k)=>{const z=t-q.at-.3;return k>i&&z>0&&z<.5?d+Math.sin(z*12.6)*Math.exp(-z*9):d;},0);
    const rx=rnd(i)*26, ry=rnd(i+9)*24, rr=dir*-.035+rnd(i+3)*.03;
    let px=W/2+lerp(dir*760,rx,e)+dir*-46*Math.min(depth,2.4), py=H/2+lerp(H*.62,ry,e)-10*Math.min(depth,2)+hit*9, r=lerp(dir*.55,rr,e)+dir*-.055*Math.min(depth,2)+hit*.006, sc=big*lerp(1.28,1,out(a/IN))*(1+a*.006)*(1-.02*Math.min(depth,2));
    const d=sp[i], gg=io((t-end-.02-i*.035)/.95); const bob=Math.sin((t-end)*1.5+i*1.9)*gg;
    px=lerp(px,d.x,gg); py=lerp(py,d.y+bob*7,gg); r=lerp(r,d.r+bob*.008,gg); sc=lerp(sc,d.s,gg);
    const lift=Math.max(1-out(a/IN),Math.sin(Math.PI*gg)*.5);
    x.save(); x.translate(px,py); x.rotate(r); x.scale(sc,sc); const [fw,fh]=FACE; shadow(x,fw,fh,lift,.34);
    if(its[i].face) x.drawImage(its[i].face,-fw/2,-fh/2);
    const fl=clamp((a-.24)/.5); if(a>.0&&fl<1){ x.globalAlpha=1-fl*fl*(3-2*fl); x.fillStyle=a<.24?'#1d1a18':'#fff6e4'; x.fillRect(HOLE[0]-fw/2,HOLE[1]-fh/2,HOLE[2],HOLE[3]); x.globalAlpha=1; }
    x.restore(); }
  if(t>end+.4){ const b=fit(o.final,o.font,W-56,tall?300:280); x.fillStyle=fg; block(x,b,W/2,H/2-(tall?14:12),W,t-end-.55,0);
    credit(x,H/2+b.h/2+(tall?42:36),fg,(t-end-1.3)/.5); }
}

/* вокруг: кадр в центре на бумаге, остальные появляются по часовой стрелке, за ними бежит линия от руки */
const AROUND={ // x, y, ширина, поворот; порядок по часовой стрелке от правого верхнего угла
  story:{c:[540,950,640,800],s:[[862,500,400,.05],[948,965,270,-.06],[835,1400,410,.04],[490,1625,370,-.04],[205,1330,390,.05],[150,880,250,-.05],[235,455,400,-.04],[555,255,320,.03]]},
  post:{c:[540,720,560,700],s:[[868,305,380,.05],[968,735,230,-.06],[850,1125,390,.04],[520,1255,330,-.04],[205,1085,370,.05],[118,690,210,-.05],[225,295,380,-.04],[548,170,270,.03]]}};
const PICK=[[],[0],[0,4],[0,3,6],[0,2,4,6],[0,2,3,4,6],[0,1,2,4,5,6],[0,1,2,3,4,5,6]];
function around(x,t,o){ const H=SIZES[o.format][1], {items:its,plan:p}=o, [bg,fg]=o.pal, A=AROUND[o.format], [cx,cy,cw,ch]=A.c, n=its.length-1, at=PICK[Math.max(0,n)].map(i=>A.s[i]), zoom=1+.035*clamp(t/p.total);
  sheet(x,bg,H); if(o.snow) flakes(x,t,H,1,.5);
  x.save(); x.translate(cx,cy); x.scale(zoom,zoom); x.translate(-cx,-cy);
  const e=out(t/1.1); if(its[0]?.face&&e>0){ x.save(); x.translate(cx,cy); const w=cw*lerp(.5,1,e), h=ch*lerp(.34,1,e); shadow(x,w,h,0,.2*e); x.beginPath(); x.rect(-w/2,-h/2,w,h); x.clip(); const z=lerp(1.25,1,e); x.drawImage(its[0].face,-cw*z/2,-ch*z/2,cw*z,ch*z); x.fillStyle='rgb(12 10 9/.26)'; x.fillRect(-cw/2,-ch/2,cw,ch); x.restore(); }
  // линия: от кадра к кадру снаружи, с петлей посередине
  x.strokeStyle=fg; x.lineWidth=5; x.lineCap=x.lineJoin='round';
  for(let i=0;i<n-1;i++){ const k=io((t-p.shots[i+1].at-.1+Math.min(.75,p.shots[i+2].at-p.shots[i+1].at))/.75); if(k<=0) continue; const a=at[i], b=at[i+1], mx=(a[0]+b[0])/2-cx, my=(a[1]+b[1])/2-cy, l=Math.hypot(mx,my)||1, D=Math.hypot(b[0]-a[0],b[1]-a[1]), ph=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const R2=Math.min(40,D*.08), c=Math.cos(ph), sn=Math.sin(ph), sg=Math.sign(mx*sn-my*c)||1; x.beginPath();
    for(let j=0;j<=160*k;j++){ const u=j/160, v=clamp((u-.34)/.32), base=u<.34?u/.34*.4:u>.66?.6+(u-.66)/.34*.4:.4+v*.2, s=Math.sin(Math.PI*base), al=Math.sin(v*Math.PI*2)*R2*1.5, ac=(1-Math.cos(v*Math.PI*2))*R2*sg;
      x.lineTo(lerp(a[0],b[0],base)+mx/l*s*D*.13+c*al+sn*ac, lerp(a[1],b[1],base)+my/l*s*D*.13+sn*al-c*ac); } x.stroke(); }
  const big=x2=>fit(x2,o.font,cw*.8,ch*.52); x.fillStyle='#fff'; const last=p.end+.15;
  if(t<last+.9) block(x,big(o.title),cx,cy,cw*.8,t-.6,t-last); if(t>last) block(x,big(o.final),cx,cy,cw*.8,t-last-.4,0);
  for(let i=0;i<n;i++){ const it=its[i+1], a=t-p.shots[i+1].at; if(a<0) break; if(!it.face) continue; const [px,py,w,r]=at[i], f=it.face, sc=w/Math.max(f.width,f.height*.92), e=back(a/.55), ang=Math.atan2(py-cy,px-cx), far=(1-out(a/.5))*90, bob=Math.sin(t*1.1+i*2.1);
    x.save(); x.translate(px+Math.cos(ang)*far,py+Math.sin(ang)*far+bob*5); x.rotate(r+(1-e)*(i%2?-.22:.22)+bob*.006); x.scale(sc*lerp(.55,1,e),sc*lerp(.55,1,e)); x.globalAlpha=1; shadow(x,f.width,f.height,1-out(a/.55),.26); x.globalAlpha=clamp(a/.1); x.drawImage(f,-f.width/2,-f.height/2); x.restore(); }
  x.restore(); paper(x,H,.85); credit(x,H-(H>1600?40:26),fg,(t-p.end-1)/.5); }

/* россыпь: карточки с надписью и снимками летят из-за краев и ложатся как попало */
const HEAP={story:[[215,360,640,-.15],[880,470,600,.17],[205,1500,640,.13],[885,1400,620,-.1],[560,1790,600,-.2],[575,120,560,.07],[40,930,520,.2],[1060,930,500,-.2]],
  post:[[215,255,560,-.15],[880,330,540,.17],[200,1130,560,.13],[890,1060,540,-.1],[560,1370,540,-.2],[575,70,500,.07],[30,690,460,.2],[1070,700,450,-.2]]};
function card(x,text,font,w,h,t,small){ x.fillStyle='#fff'; shadow(x,w,h,0,.26); x.fillRect(-w/2,-h/2,w,h); x.fillStyle='#1b1b1b'; x.font='30px "LR Sans"'; x.textBaseline='alphabetic';
  const row=(a,y)=>a.forEach((s,i)=>{ const m=x.measureText(s).width; x.fillText(s,-w/2+38+(w-76-m)*i/(a.length-1),y); }); row(small[0],-h/2+58); row(small[1],h/2-36);
  const b=fit(text,font,w-90,h-210); block(x,b,0,0,w,t,0); }
function heap(x,t,o){ const H=SIZES[o.format][1], tall=H>1600, {items:its,plan:p}=o, [bg,fg]=o.pal, at=HEAP[o.format], jolt=[...p.shots.map(s=>s.at),p.end].reduce((v,a)=>{const z=t-a-.4;return z>0&&z<.5?v+Math.sin(z*12.6)*Math.exp(-z*9):v;},0);
  sheet(x,bg,H); if(o.snow) flakes(x,t,H,1,.6);
  const fly=(a,px,py,r,dx,dy,fn)=>{ const e=out(a/.75); if(a<=0) return; x.save(); x.translate(lerp(px+dx,px,e),lerp(py+dy,py,e)+jolt*4); x.rotate(r+(1-e)*(dx<0?-.9:.9)); const s=lerp(1.25,1,e); x.scale(s,s); fn(1-e,a); x.restore(); };
  const cy=H/2-10; fly(t+.1,W/2,cy,-.1,-200,H*.9,()=>card(x,o.title,o.font,tall?900:860,tall?820:740,t-.35,o.rows[0]));
  its.forEach((it,i)=>{ const f=it.face, a=t-p.shots[i].at; if(!f||a<0) return; const [px,py,w,r]=at[i], sc=w/Math.max(f.width,f.height*.82), dx=px-W/2, dy=py-H/2, l=Math.hypot(dx,dy)||1;
    fly(a,px,py,r,dx/l*1000,dy/l*1100,lift=>{ x.scale(sc,sc); shadow(x,f.width,f.height,lift,.3); x.drawImage(f,-f.width/2,-f.height/2); }); });
  fly(t-p.end,W/2+10,cy+10,.06,300,-H*.9,()=>card(x,o.final,o.font,tall?800:740,tall?500:450,t-p.end-.3,o.rows[1]));
  paper(x,H,.35); }

/* папка: полупрозрачная, открывается, кадры вынимают по одному и раскладывают вокруг */
const FOLDER={story:{w:900,h:660,y:1690,hero:[540,640,900],s:[[225,390,430,-.08],[560,275,410,.05],[868,410,420,.1],[285,800,420,.06],[805,815,410,-.07],[545,620,430,-.02],[120,1010,300,-.12],[965,1030,300,.1]]},
  post:{w:780,h:480,y:1345,hero:[540,500,740],s:[[205,270,360,-.08],[545,205,340,.05],[875,290,350,.1],[255,640,370,.06],[830,660,360,-.07],[540,470,370,-.02],[90,860,230,-.12],[1000,880,230,.1]]}};
const mini=[canvas(56,42),canvas(28,21)], label=canvas(880,640);
function folder(x,t,o){ const H=SIZES[o.format][1], {items:its,plan:p}=o, [bg,fg]=o.pal, F=FOLDER[o.format], {w,h,y:by}=F, n=its.length, L=W/2-w/2, rise=(1-back(t/.9))*900, B=by+rise, few=n<=3?1.2:1;
  const th=1.02*(io((t-1.25)/.8)-io((t-p.end+.1)/.8)), fh=h*Math.cos(th), wide=1+Math.sin(th)*.13, top=B-fh, last=p.end+.05;
  sheet(x,bg,H); if(o.snow) flakes(x,t,H,1,.5);
  // задняя стенка с язычком
  const wall=(c,a)=>{ x.globalAlpha=a; x.fillStyle=c; x.beginPath(); const T=B-h-26, q=26; x.moveTo(L,B-q); x.lineTo(L,T+q-54); x.quadraticCurveTo(L,T-54,L+q,T-54); x.lineTo(L+w*.3,T-54); x.bezierCurveTo(L+w*.35,T-54,L+w*.35,T,L+w*.41,T); x.lineTo(L+w-q,T); x.quadraticCurveTo(L+w,T,L+w,T+q); x.lineTo(L+w,B-q); x.quadraticCurveTo(L+w,B,L+w-q,B); x.lineTo(L+q,B); x.quadraticCurveTo(L,B,L,B-q); x.closePath(); x.fill(); };
  x.save(); x.shadowColor='rgb(0 0 0/.22)'; x.shadowBlur=60*o.k; x.shadowOffsetY=26*o.k; wall('#fff',.42); x.restore(); wall(fg,.07); x.globalAlpha=.8; x.strokeStyle='#fff'; x.lineWidth=3; x.stroke(); x.globalAlpha=1;
  const one=(i,px,py,r,s,lift,a=.26)=>{ const f=its[i].face; if(!f) return; x.save(); x.translate(px,py); x.rotate(r); x.scale(s,s); shadow(x,f.width,f.height,lift,a); x.drawImage(f,-f.width/2,-f.height/2); x.restore(); };
  const pose=i=>{ const f=its[i].face||FACE, a=t-p.shots[i].at, hs=Math.min(F.hero[2]/f.height,(W-150)/f.width), is=Math.min(h*.96/f.height,w*.72/f.width), ix=W/2+rnd(i+2)*w*.13, peek=(i%3)*34+Math.sin(t*2+i)*5*(1-clamp(a)), iy=B-h-40-peek+f.height*is/2, u=io(a/.72), nx=p.shots[i+1]?p.shots[i+1].at:p.end-.15, v=io((t-nx-.02)/.7), d=F.s[i];
    const px=lerp(lerp(ix,F.hero[0],u),d[0],v), py=lerp(lerp(iy,F.hero[1],u),d[1],v)+Math.sin((t-nx)*1.4+i*2)*5*v, r=lerp(lerp(rnd(i+5)*.09,rnd(i+21)*.03,u),d[3],v), s=lerp(lerp(is,hs,u),d[2]*few/Math.max(f.width,f.height*.82),v); return {px,py,r,s,out:a>.72||u>.985,v}; };
  const P=its.map((_,i)=>pose(i)); for(let i=n-1;i>=0;i--) if(!P[i].out) one(i,P[i].px,P[i].py,P[i].r,P[i].s,0,.2);
  // передняя стенка: матовый пластик, сквозь него видно размытое содержимое
  const face=()=>{ const q=26, k=w*(wide-1)/2; x.beginPath(); x.moveTo(L+q,B); x.lineTo(L+w-q,B); x.quadraticCurveTo(L+w,B,L+w+k*.05,B-q); x.lineTo(L+w+k,top+q); x.quadraticCurveTo(L+w+k,top,L+w+k-q,top); x.lineTo(L-k+q,top); x.quadraticCurveTo(L-k,top,L-k,top+q); x.lineTo(L-k*.05,B-q); x.quadraticCurveTo(L,B,L+q,B); x.closePath(); };
  const [m1,m2]=mini, c1=m1.getContext('2d'), c2=m2.getContext('2d'), k=o.k, bx=Math.max(0,L-70), bw=W-2*bx, yy=Math.max(0,top-20), bh=Math.min(H,B+20)-yy;
  if(bh>40){ c1.drawImage(x.canvas,bx*k,yy*k,bw*k,bh*k,0,0,56,42); c2.drawImage(m1,0,0,28,21); c1.drawImage(m2,0,0,56,42);
    x.save(); x.shadowColor='rgb(0 0 0/.2)'; x.shadowBlur=40*k; x.shadowOffsetY=-6*k; face(); x.fillStyle=bg; x.fill(); x.restore();
    x.save(); face(); x.clip(); x.imageSmoothingQuality='high'; x.drawImage(m1,bx,yy,bw,bh); const g=x.createLinearGradient(L,top,L+w*.5,B); g.addColorStop(0,'rgb(255 255 255/.62)'); g.addColorStop(.5,'rgb(255 255 255/.36)'); g.addColorStop(1,'rgb(255 255 255/.5)'); x.fillStyle=g; x.fillRect(0,top,W,fh); x.restore();
    face(); x.strokeStyle='rgb(255 255 255/.9)'; x.lineWidth=3; x.stroke(); }
  // надпись напечатана на пластике и наклоняется вместе с ним
  const z=label.getContext('2d'); z.clearRect(0,0,880,640); z.fillStyle=fg; if(t<last+.5) block(z,fit(o.title,o.font,w-110,h-150),w/2,h/2,w-110,t-.55,t-last); if(t>last) block(z,fit(o.final,o.font,w-110,h-240),w/2,h*.6,w-110,t-last-.35,0);
  const N=th>.01?64:1; for(let i=0;i<N;i++){ const u=i/N, ww=w*lerp(wide,1,u); x.drawImage(label,0,u*h,w,h/N,W/2-ww/2,top+u*fh,ww,fh/N+(N>1?.6:0)); }
  for(let i=0;i<n;i++) if(P[i].out) one(i,P[i].px,P[i].py,P[i].r,P[i].s,Math.sin(Math.PI*P[i].v)*.6);
  credit(x,H-(H>1600?60:30),fg,(t-p.end-1)/.5); }

/* елка: отпечаток краской, растет ярусами снизу вверх, вместо игрушек круглые снимки */
const TREE={story:{top:500,h:1110,w:960,text:[345,210]},post:{top:275,h:950,w:860,text:[150,165]}}, grown=new Map();
function seeded(n){ let s=n; return ()=>(s=(s*16807)%2147483647)/2147483647; }
// ярусы рисуются один раз и дальше только масштабируются от ствола
function tiers(format,fg,bg){ const key=format+fg+bg; if(grown.has(key)) return grown.get(key); const {h,w}=TREE[format], R=seeded(4211), N=15, list=[];
  for(let i=0;i<N;i++){ const u=i/(N-1), L=w/2*(.1+.9*Math.pow(u,.86))*(.9+R()*.16), y=h*(.045+.86*u), th=h*.17*(.45+.75*u), c=canvas(L*2.3+60,th*2.1+80), x=c.getContext('2d'), cx=c.width/2, cy=40+th*.35; x.strokeStyle=x.fillStyle=fg; x.lineCap='round';
    const B=7+Math.round(u*9); // ветки яруса: дуга вниз с приподнятым кончиком, от нее веточки с иголками
    for(let b=0;b<B;b++){ const sd=b%2?1:-1, k=Math.pow(1-(b>>1)/(B/2+.5),.8), l=L*(.28+.78*k)*(.88+R()*.2), dy=th*(.3+.8*(1-k))*(.8+R()*.4), up=th*(.16+R()*.14), P=v=>[cx+sd*l*v, cy+(b>>1)*th*.05+dy*Math.sin(v*1.75)-up*v*v*1.15];
      const S=Math.round(16+l/11); let q=P(0); for(let j=1;j<=S;j++){ const v=j/S, e=P(v); x.lineWidth=lerp(9+u*7,2.2,v); x.beginPath(); x.moveTo(...q); x.lineTo(...e); x.stroke(); q=e; if(R()<.13) continue; // просветы
        const tw=(18+44*u)*(1-v*.62)*(.55+R()*.75); for(const z of [-1,1]){ const an=Math.atan2(-up*.5,sd*l)+z*sd*(.62+R()*.55)+(z*sd>0?.1:0), tx=e[0]+Math.cos(an)*tw*(sd>0?1:1), ty=e[1]+Math.sin(an)*tw*.9; x.lineWidth=2+2.6*(1-v); x.beginPath(); x.moveTo(...e); x.lineTo(tx,ty); x.stroke();
          const M=3+Math.round(tw/8); for(let m=1;m<=M;m++){ const g=m/M, nx=lerp(e[0],tx,g), ny=lerp(e[1],ty,g), nl=(7+9*u)*(1.1-g*.5); x.lineWidth=1.7+u; for(const y2 of [-.75,.75]){ x.beginPath(); x.moveTo(nx,ny); x.lineTo(nx+Math.cos(an+y2)*nl,ny+Math.sin(an+y2)*nl); x.stroke(); } } } } }
    // непропечатанные места и брызги краски
    x.globalCompositeOperation='destination-out'; for(let j=0;j<60+u*260;j++){ const r=R()*R()*(3+u*5); x.beginPath(); x.ellipse(cx+(R()-.5)*c.width*.8,R()*c.height,r*(1+R()*2),r*.7,R()*3,0,7); x.fill(); }
    x.globalCompositeOperation='source-over'; for(let j=0;j<16+u*26;j++){ x.beginPath(); x.arc(cx+(R()-.5)*c.width*.94,cy+R()*th*1.25,.8+R()*1.9,0,7); x.fill(); }
    list.push({c,y:y-cy,cy}); }
  // тот же ярус цветом фона: подложенный со сдвигом вниз, он отделяет ветки друг от друга, как на гравюре
  for(const q of list){ q.gap=canvas(q.c.width,q.c.height); const x=q.gap.getContext('2d'); x.drawImage(q.c,0,0); x.globalCompositeOperation='source-in'; x.fillStyle=bg; x.fillRect(0,0,q.c.width,q.c.height); }
  if(grown.size>4) grown.clear(); grown.set(key,list); return list; }
const BALLS=[[0,.17,.17],[-.24,.35,.19],[.26,.4,.19],[-.02,.54,.2],[-.5,.6,.2],[.5,.64,.2],[-.24,.79,.21],[.25,.83,.21],[-.72,.86,.18]], HANG=[[],[3],[1,5],[1,5,6],[0,2,4,7],[0,2,4,5,6],[0,1,2,4,5,7],[0,1,2,4,5,6,7],[0,1,2,3,4,5,6,7],[0,1,2,3,4,5,6,7,8]];
function tree(x,t,o){ const H=SIZES[o.format][1], {items:its,plan:p}=o, [bg,fg]=o.pal, A=TREE[o.format], n=its.length, T=tiers(o.format,fg,bg), N=T.length, last=p.end+.05;
  sheet(x,bg,H); if(o.snow) flakes(x,t,H,1,.45);
  x.fillStyle=fg; const [ty,tm]=A.text; if(t<last+.8) block(x,fit(o.title,o.font,W-72,tm),W/2,ty,W-72,t-.1,t-last); if(t>last) block(x,fit(o.final,o.font,W-72,tm),W/2,ty,W-72,t-last-.4,0);
  const base=A.top+A.h*1.13, g=out((t-.35)/1); x.fillRect(W/2-A.w*.022,base-A.h*.24*g,A.w*.044,A.h*.24*g);
  const sway=Math.sin(t*1.3)*.004; // ярусы раскрываются снизу вверх
  for(let i=N-1;i>=0;i--){ const e=back((t-.5-(N-1-i)*.06)/.75); if(t<.5+(N-1-i)*.06) continue; const q=T[i], k=Math.max(0,e); x.save(); x.translate(W/2,A.top+q.y+q.cy); x.rotate(sway*(N-i)*.5); x.scale(k,lerp(.3,1,k)); x.drawImage(q.gap,-q.c.width/2*1.02,-q.cy+12+i*1.3,q.c.width*1.02,q.c.height); x.drawImage(q.c,-q.c.width/2,-q.cy); x.restore(); }
  const st=back((t-1.45)/.6); if(t>1.45){ x.save(); x.translate(W/2,A.top+A.h*.03); x.rotate((1-st)*2+Math.sin(t*1.3)*.05); x.scale(st,st); x.fillStyle=fg; x.beginPath(); for(let i=0;i<16;i++){ const r=i%2?9:i%4?34:58, a=i*Math.PI/8-Math.PI/2; x.lineTo(Math.cos(a)*r,Math.sin(a)*r); } x.closePath(); x.fill(); x.restore(); }
  HANG[Math.min(n,9)].forEach((bi,i)=>{ const it=its[i], a=t-p.shots[i].at; if(!it?.face||a<0) return; const [bx,by,bd]=BALLS[bi], few=n<4?1.4:n<5?1.25:n<7?1.1:1, d=A.w*bd*few*1.12, px=W/2+bx*A.w/2, py=A.top+by*A.h, e=back(a/.6), sw=Math.sin(a*5.2)*Math.exp(-a*1.5)*.34*(i%2?1:-1)+Math.sin(t*1.5+i*1.7)*.022, hook=d*.72;
    x.save(); x.translate(px,py-hook); x.rotate(sw); x.strokeStyle=bg; x.lineWidth=3; x.beginPath(); x.moveTo(0,0); x.lineTo(0,hook-d/2); x.stroke(); x.translate(0,hook); const s=Math.max(0,lerp(.2,1,e)); x.scale(s,s);
    x.globalAlpha=.3; x.drawImage(shade,-d*.74,-d*.68+d*.04,d*1.48,d*1.48); x.globalAlpha=1; x.fillStyle=bg; x.beginPath(); x.arc(0,0,d/2+7,0,7); x.fill(); x.save(); x.beginPath(); x.arc(0,0,d/2,0,7); x.clip(); x.drawImage(it.face,-d/2,-d/2,d,d); x.restore(); x.fillStyle=fg; x.beginPath(); x.arc(0,-d/2-6,8,0,7); x.fill(); x.restore(); });
  paper(x,H,.45); credit(x,H-(H>1600?60:24),fg,(t-p.end-1)/.5); }

/* календарь: любой месяц, снимки по очереди показываются крупно и встают в свой день, дата остается на снимке */
export const MONTHS=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const DOW=['пн','вт','ср','чт','пт','сб','вс'], DAYS=['понедельник','вторник','среда','четверг','пятница','суббота','воскресенье'];
export function month(y,m){ const first=(new Date(y,m,1).getDay()+6)%7, days=new Date(y,m+1,0).getDate(); return {first,days,rows:Math.ceil((first+days)/7)}; }
export const env={format:'story',year:2027,month:0}; // размер клетки зависит от месяца и формата
const GRID={story:{x:36,y:600,h:1130,top:185,text:[385,270]},post:{x:36,y:372,h:1012,top:62,text:[207,210]}};
const cell=()=>{ const G=GRID[env.format], m=month(env.year,env.month); return {...G,...m,cw:(W-2*G.x)/7,ch:G.h/m.rows}; };
function calendar(x,t,o){ const H=SIZES[o.format][1], {items:its,plan:p}=o, [bg,fg]=o.pal, C=cell(), {cw,ch}=C, last=p.end+.15, GW=cw*7;
  sheet(x,bg,H); if(o.snow) flakes(x,t,H,1,.5); x.fillStyle=x.strokeStyle=fg;
  const small=(s,px,py,al,a)=>{ x.globalAlpha=clamp(a); x.textAlign=al; x.fillText(s,px,py); x.textAlign='left'; x.globalAlpha=1; }; x.textBaseline='alphabetic'; x.font='32px "LR Sans"';
  small(String(env.year),C.x,C.top,'left',t/.4); small(o.side||'',W-C.x,C.top,'right',t/.4);
  const [ty,tm]=C.text; if(t<last+.8) block(x,fit(o.title,o.font,GW,tm),W/2,ty,GW,t-.05,t-last); if(t>last) block(x,fit(o.final,o.font,GW,tm),W/2,ty,GW,t-last-.4,0);
  // сетка прочерчивается, числа проступают по диагонали
  x.lineWidth=2; for(let r=0;r<=C.rows;r++){ const e=io((t-.35-r*.07)/.7); x.fillStyle=fg; x.fillRect(C.x,C.y+r*ch-1,GW*e,2); }
  for(let c=1;c<7;c++){ const e=io((t-.55-c*.05)/.8); x.globalAlpha=.28; x.fillRect(C.x+c*cw-1,C.y,2,C.h*e); } x.globalAlpha=1;
  x.font='26px "LR Sans"'; DOW.forEach((d,c)=>small(d,C.x+c*cw+(c?12:0),C.y-18,'left',(t-.4-c*.05)/.3*(c>4?1:1)));
  const at=d=>{ const k=C.first+d-1; return [C.x+(k%7)*cw,C.y+Math.floor(k/7)*ch,k%7]; }, num=(d,s)=>{ x.font=`${s}px "ny-tall"`; x.fillText(String(d),12,14+s*.74); }, S=Math.min(58,cw*.4);
  const has=new Map(its.map((it,i)=>[it.day,i]));
  for(let d=1;d<=C.days;d++){ const [px,py,c]=at(d), a=(t-.7-(c+Math.floor((C.first+d-1)/7))*.05)/.35; if(a<=0) continue; const i=has.get(d), gone=i!==undefined&&t>p.shots[i].at+.5; if(gone) continue; x.save(); x.translate(px,py+(1-out(a))*16); x.globalAlpha=clamp(a)*(c>4?.5:1); x.fillStyle=fg; num(d,S); x.restore(); }
  const big=Math.min(W*.6,GRID[o.format].h*.8*cw/ch)/cw, mx=W/2, my=C.y+C.h/2, pace=p.shots[1]?p.shots[1].at-p.shots[0].at:1, tin=Math.min(.4,pace*.6), tout=Math.min(.5,pace*.9);
  const one=(i)=>{ const it=its[i], a=t-p.shots[i].at; if(a<0||!it.face||it.day>C.days) return; const [px,py,c]=at(it.day), nx=p.shots[i+1]?p.shots[i+1].at:p.end-.3, v=io((t-nx+.06)/tout), e=out(a/tin), X=px+cw/2, Y=py+ch/2, s=lerp(lerp(.35,big,e),1,v), r=(1-e)*(i%2?.12:-.12), lift=1-v;
    x.save(); x.translate(lerp(lerp(X,mx,e),X,v),lerp(lerp(Y,my,e),Y,v)); x.rotate(r); x.scale(s,s); if(lift>.01) shadow(x,cw,ch,0,.34*lift*e); x.globalAlpha=clamp(a/.1); x.drawImage(it.face,-cw/2,-ch/2,cw,ch);
    const g=x.createLinearGradient(0,-ch/2,0,-ch/2+Math.min(ch*.6,130)); g.addColorStop(0,'rgb(0 0 0/.55)'); g.addColorStop(1,'rgb(0 0 0/0)'); x.fillStyle=g; x.fillRect(-cw/2,-ch/2,cw,ch*.6); x.translate(-cw/2,-ch/2); x.fillStyle='#fff'; num(it.day,S);
    if(lift>.02){ x.globalAlpha=lift*clamp((a-.1)/.2); x.font='9.5px "LR Sans"'; x.textAlign='right'; x.fillText(DAYS[c],cw-10,14+S*.74); x.textAlign='left'; } x.restore(); };
  const up=i=>{ const nx=p.shots[i+1]?p.shots[i+1].at:p.end-.3; return t<nx-.06+tout; }; its.forEach((_,i)=>{ if(!up(i)) one(i); }); its.forEach((_,i)=>{ if(up(i)) one(i); });
  credit(x,H-(H>1600?70:22),fg,(t-p.end-1)/.5); }

// group: праздничные шаблоны берут слова из темы (theme.js), календарь живет сам по себе
export const TEMPLATES={
  tree:{name:'елка', max:9, pal:7, font:'a24', draw:tree, size:()=>[560,560], plan:its=>timeline(its,2.5,3.2,.85,1.7,4)},
  around:{name:'вокруг', max:8, pal:10, font:'tall', draw:around, size:(it,i)=>i?shape(it,620):[960,1200], plan:its=>timeline(its,2,3.4,.95,1.9,4,1)},
  folder:{name:'папка', max:8, pal:3, font:'tall', draw:folder, size:it=>shape(it,960), plan:its=>timeline(its,2.05,3.2,1.25,2.4,4)},
  heap:{name:'россыпь', max:8, pal:11, font:'play', border:22, draw:heap, size:it=>shape(it,960), plan:its=>timeline(its,2.2,3.2,.9,1.9,4)},
  polaroid:{name:'полароиды', max:8, pal:0, font:'tall', polaroid:true, draw:polaroids, plan:its=>timeline(its,2,3.4,1.5,3,3)},
  calendar:{name:'календарь', max:31, group:'month', pal:8, font:'tall', draw:calendar, size:()=>{ const c=cell(), w=Math.min(620,(SIZES[env.format][1]*.6)*c.cw/c.ch); return [w,w*c.ch/c.cw]; },
    plan:its=>{ const n=its.length; return timeline(its,1.8,2.9,n>8?.8:1.05,n>8?1.3:2,n>14?1.6:n>8?2.4:3.5); }},
};
export function draw(x,t,o){ TEMPLATES[o.tpl].draw(x,t,{...o,k:x.canvas.width/W}); if(o.snow) flakes(x,t,SIZES[o.format][1],1.9,.85); }
function flakes(x,t,H,k,a){ const w=W*k, h=w*968/728, y=(t*(k>1?150:70))%h, s=Math.sin(t*.7+k)*24-(w-W)/2; x.globalAlpha=a; for(let q=y-h;q<H;q+=h) x.drawImage(snow,s-20,q,w+40,h+1); x.globalAlpha=1; }
