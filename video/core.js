// Общие инструменты шаблонов: текст, бумага, зерно, тени, покадровое движение. Все зависит только от времени t.
export const W=1080, SIZES={story:[1080,1920], post:[1080,1440]}, LIMIT=20, LEAD=.9;
// track: межбуквенное, доля кегля
export const FONTS={
  tall:  {name:'LR Sans',   fam:'ny-tall',   track:-.06},
  serif: {name:'антиква',   fam:'ny-serif',  track:-.06},
  italic:{name:'курсив',    fam:'ny-italic', track:-.06},
  type:  {name:'машинка',   fam:'ny-type',   track:-.06},
  hand:  {name:'династина', fam:'ny-hand',   track:-.06},
  roscha:{name:'roscha',    fam:'ny-roscha', track:-.06},
  chava: {name:'chava',     fam:'ny-chava',  track:-.06},
  a24:   {name:'a24',       fam:'ny-a24',    track:-.06},
};
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), lerp=(a,b,k)=>a+(b-a)*k;
export const rnd=n=>{ const v=Math.sin(n*127.1+11.7)*43758.5453; return (v-Math.floor(v))*2-1; }; // от -1 до 1
export const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:Math.max(1,Math.round(w)),height:Math.max(1,Math.round(h))});
// покадровая съемка: время идет ступеньками, вещь стоит на месте и чуть дышит
export const step=(t,f=12)=>Math.floor(t*f+1e-4)/f;
export const boil=(seed,t,f=5)=>{ const n=seed*31+Math.floor(t*f+1e-4)*7; return [rnd(n),rnd(n+1),rnd(n+2)]; };

/* материалы */
export const art={}; let paperTile, filmTile, shade, snow, hand={};
const image=s=>new Promise((r,j)=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=j; i.src='img/'+s+'.webp'; });
export async function load(){
  const fonts=[...Object.values(FONTS).map(f=>`40px "${f.fam}"`),'40px "LR Sans"','400 40px "ny-inter"','700 40px "ny-inter"'];
  const [s,th,ts,h]=await Promise.all([image('snow'),image('tree-h'),image('tree-s'),fetch('hand.json').then(r=>r.json()),...fonts.flatMap(f=>[document.fonts.load(f,'Год'),document.fonts.load(f,'Hi 2027')])]);
  art.light=th; art.dark=ts; hand=h;
  let seed=7; const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
  // бумага: зерно, облачность и редкие волокна
  paperTile=canvas(540,960); let x=paperTile.getContext('2d'), d=x.createImageData(540,960); for(let i=0;i<d.data.length;i+=4){ const v=246+(R()-.5)*17; d.data[i]=d.data[i+1]=d.data[i+2]=v; d.data[i+3]=255; } x.putImageData(d,0,0);
  const c=canvas(18,32), q=c.getContext('2d'); for(let i=0;i<576;i++){ q.fillStyle=R()<.5?'#000':'#fff'; q.globalAlpha=R(); q.fillRect(i%18,Math.floor(i/18),1,1); } x.globalAlpha=.026; x.imageSmoothingQuality='high'; x.drawImage(c,-30,-30,600,1020);
  x.lineWidth=.8; for(let i=0;i<900;i++){ x.globalAlpha=.03+R()*.07; x.strokeStyle=R()<.5?'#3b3226':'#fff'; const a=R()*540, b=R()*960, k=R()*7, l=6+R()*16; x.beginPath(); x.moveTo(a,b); x.quadraticCurveTo(a+Math.cos(k)*l,b+Math.sin(k)*l,a+Math.cos(k+.7)*l*1.6,b+Math.sin(k+.7)*l*1.6); x.stroke(); }
  filmTile=canvas(512,512); x=filmTile.getContext('2d'); d=x.createImageData(512,512); for(let i=0;i<d.data.length;i+=4){ const v=R()<.5?0:255; d.data[i]=d.data[i+1]=d.data[i+2]=v; d.data[i+3]=R()*R()*96; } x.putImageData(d,0,0);
  shade=canvas(400,560); x=shade.getContext('2d'); x.shadowColor='#000'; x.shadowBlur=46; x.shadowOffsetX=1000; x.fillRect(-950,50,300,460);
  snow=canvas(728,968); snow.getContext('2d').drawImage(s,0,0,728,968);
}
export const tint=(()=>{ const memo=new Map(); return (key,color)=>{ const id=key+color; if(memo.has(id)) return memo.get(id); const s=art[key], c=canvas(s.width,s.height), x=c.getContext('2d'); x.drawImage(s,0,0); x.globalCompositeOperation='source-in'; x.fillStyle=color; x.fillRect(0,0,c.width,c.height); if(memo.size>7) memo.clear(); memo.set(id,c); return c; }; })();
// бумажная фактура поверх области
export function paper(x,l,t,w,h,a=1){ x.save(); x.beginPath(); x.rect(l,t,w,h); x.clip(); x.globalCompositeOperation='multiply'; x.globalAlpha=a; for(let yy=t;yy<t+h;yy+=1728) x.drawImage(paperTile,l,yy,972,1728); if(w>972) for(let yy=t;yy<t+h;yy+=1728) x.drawImage(paperTile,l+972,yy,972,1728); x.restore(); }
// пленочное зерно: каждую двенадцатую секунды новое
export function film(x,t,H,a=.3){ const n=Math.floor(t*12+1e-4), ox=(rnd(n)+1)*256, oy=(rnd(n+50)+1)*256; x.globalAlpha=a; for(let yy=-oy;yy<H;yy+=512) for(let xx=-ox;xx<W;xx+=512) x.drawImage(filmTile,xx,yy); x.globalAlpha=1; }
// тень листа w на h с центром в нуле: lift 0 лежит, 1 поднят
export function shadow(x,w,h,lift=0,a=.34){ const q=1+lift*.1, m=x.globalAlpha; x.globalAlpha=m*a*(1-lift*.35); x.drawImage(shade,-w*.667*q+lift*34,-h*.609*q+h*.012+lift*70,w*1.333*q,h*1.217*q); x.globalAlpha=m*a*.8; x.drawImage(shade,-w*.53+2,-h*.514+4,w*1.06,h*1.028); x.globalAlpha=m; }
export function flakes(x,t,H,k,a){ const w=W*k, h=w*968/728, y=(t*(k>1?150:70))%h, s=Math.sin(t*.7+k)*24-(w-W)/2; x.globalAlpha=a; for(let q=y-h;q<H;q+=h) x.drawImage(snow,s-20,q,w+40,h+1); x.globalAlpha=1; }

/* снимки */
// вписать снимок в прямоугольник с обрезкой
export function cover(x,src,l,t,w,h,z=1){ const sw=src.width, sh=src.height, k=Math.max(w/sw,h/sh)*z, a=w/k, b=h/k; x.drawImage(src,(sw-a)/2,(sh-b)/2,a,b,l,t,w,h); }
export const ratio=(it,min=.72,max=1.34)=>clamp((it.sw||3)/(it.sh||4),min,max);
export const shape=(it,long,min,max)=>{ const r=ratio(it,min,max); return r<1?[long*r,long]:[long,long/r]; };

/* текст: строка меряется по краям самих букв */
const probe=canvas(8,8).getContext('2d'), memo=new Map();
export function line(text,font){ const key=font+'|'+text; if(memo.has(key)) return memo.get(key);
  const f=FONTS[font], c=[...(font==='hand'?text.replace(/Ё/g,'Е').replace(/[–—]/g,'-'):text)], g=[]; probe.font=`200px "${f.fam}"`; let up=0, dn=0, wd=0;
  c.forEach((ch,i)=>{ const m=probe.measureText(ch), sp=/\s/.test(ch); if(sp) wd++; g.push({ch,wd,sp,x:(probe.measureText(c.slice(0,i+1).join('')).width-m.width)/200+i*f.track,l:-m.actualBoundingBoxLeft/200,r:m.actualBoundingBoxRight/200,a:m.actualBoundingBoxAscent/200,d:m.actualBoundingBoxDescent/200}); if(!sp){ up=Math.max(up,m.actualBoundingBoxAscent/200); dn=Math.max(dn,m.actualBoundingBoxDescent/200); } });
  const ink=g.filter(o=>!o.sp); let r={g:[],fam:f.fam,w:0,up:0,dn:0,words:0}; if(ink.length){ const x0=ink[0].x+ink[0].l, z=ink[ink.length-1]; for(const o of g) o.x-=x0; r={g,fam:f.fam,w:z.x+z.r,up,dn,words:wd+1}; }
  if(memo.size>1500) memo.clear(); memo.set(key,r); return r; }
// короткие слова не остаются в конце строки
const glue=p=>p.trim().replace(/(^|\s)(\S{1,2})\s+(?=\S)/g,'$1$2\u00a0').split(/ +/).filter(Boolean);
function rows(paras,font,limit){ const out=[]; for(const p of paras){ let cur=''; for(const w of p){ const nx=cur?cur+' '+w:w; if(cur&&line(nx,font).w>limit){ out.push(cur); cur=w; } else cur=nx; } out.push(cur); } return out; }
// расстояние между строками: 90% кегля, чуть больше только там, где буквы столкнулись бы (хвост «р» над цифрой)
function drop(a,b,font,lead,al){ if(font==='hand'||!a.g.length||!b.g.length) return lead; let m=lead; const sa=al==='c'?-a.w/2:0, sb=al==='c'?-b.w/2:0; for(const p of a.g) if(!p.sp) for(const q of b.g) if(!q.sp&&sa+p.x+p.l<sb+q.x+q.r+.02&&sb+q.x+q.l<sa+p.x+p.r+.02) m=Math.max(m,Math.max(0,p.d)+q.a+.035); return m; }
// набор одним кеглем: самый крупный, при котором текст помещается в w на h. свои переносы (shift+enter) сохраняются
const sets=new Map();
export function set(text,font,w,h,{max=400,wrap=false,lead=LEAD,al='l'}={}){ const key=[text,font,w,h,max,wrap,lead,al].join('|'); if(sets.has(key)) return sets.get(key);
  const own=text.trim().split('\n'), paras=own.map(glue), free=wrap||own.length<2; let s=max, list=[];
  const size=()=>{ const ls=list.map(r=>line(r,font)), first=ls[0], last=ls[ls.length-1]; return {ls,w:Math.max(0,...ls.map(l=>l.w))*s,off:(()=>{ let y=0; return ls.map((l,i)=>y+=i?drop(ls[i-1],l,font,lead,al):0); })(),get h(){ return ((first?.up||0)+this.off[ls.length-1]+Math.min(.22,last?.dn||0))*s; }}; };
  if(wrap&&own.length>1){ const z=set(text,font,w,h,{max,lead,al}); if(z.s>max*.6){ sets.set(key,z); return z; } }
  for(;s>12;s*=.97){ list=free?rows(paras,font,w/s):paras.map(p=>p.join(' ')); const z=size(); if(z.w<=w+.5&&z.h<=h) break; }
  if(free&&own.length<2&&list.length>1){ const n=list.length; for(let lim=w/s;lim>.5;lim*=.97){ const q=rows(paras,font,lim); if(q.length!==n) break; list=q; } }
  const z=size(), r={rows:z.ls,w:z.w,h:z.h,s,off:z.off,up:z.ls[0]?.up||0,count:z.ls.reduce((a,l)=>a+l.words,0)}; if(sets.size>300) sets.clear(); sets.set(key,r); return r; }
// py верх прописных первой строки; show(номер слова) решает, видно ли слово
export function put(x,S,px,py,{al='l',show}={}){ x.font=`${S.s}px "${S.rows[0]?.fam}"`; x.textBaseline='alphabetic'; x.textAlign='left'; let n=0;
  S.rows.forEach((l,i)=>{ const y=py+(S.up+S.off[i])*S.s, lx=al==='l'?px:al==='c'?px-l.w*S.s/2:px-l.w*S.s; for(const o of l.g) if(!o.sp&&(!show||show(n+o.wd))) x.fillText(o.ch,lx+o.x*S.s,y); n+=l.words; }); }
// слова встают по одному склейкой
export const beat=(t,gap=.12)=>n=>t>=n*gap;
// мелкая служебная строка
export function small(x,text,px,py,{s=30,al='left',font='type',a=1,color}={}){ const f=FONTS[font]; const l=line(text,font); x.save(); if(color) x.fillStyle=color; x.globalAlpha*=a; x.font=`${s}px "${f.fam}"`; x.textBaseline='alphabetic'; const lx=al==='left'?px:al==='center'?px-l.w*s/2:px-l.w*s; for(const o of l.g) if(!o.sp) x.fillText(o.ch,lx+o.x*s,py); x.restore(); }

/* рукописный текст: буква проявляется по своим штрихам, в том порядке, в каком ее ведет рука */
const plans=new WeakMap();
export function script(S){ if(plans.has(S)) return plans.get(S); const g=[]; let t=0;
  S.rows.forEach((l,i)=>{ l.g.forEach((o,j)=>{ if(o.sp){ t+=.07; return; } const src=hand[o.ch], p=(src?.slice(1)||[]).map(a=>{ let len=0; for(let k=2;k<a.length;k+=2) len+=Math.hypot(a[k]-a[k-2],a[k+1]-a[k-1]); return {a,len,at:0,to:0}; }); const from=t;
      for(const q of p){ q.at=t; t+=.02+q.len/15*(.85+.3*Math.abs(rnd(j+i*17))); q.to=t; t+=.018; } if(!p.length) t+=.05; g.push({i,o,p,wide:(src?.[0]||.1),from,to:t}); t+=.012; }); t+=.16; });
  const cap=9, k=t>cap?cap/t:1; if(k<1) for(const q of g){ q.from*=k; q.to*=k; for(const r of q.p){ r.at*=k; r.to*=k; } }
  const r={g,total:t*k}; plans.set(S,r); return r; }
let nib; export function write(x,S,px,py,t,al='l'){ const P=script(S), m=x.getTransform(), k=Math.hypot(m.a,m.b)||1, ink=x.fillStyle; x.font=`${S.s}px "ny-hand"`; x.textBaseline='alphabetic'; x.textAlign='left';
  for(const q of P.g){ if(t<q.from) break; const l=S.rows[q.i], gx=(al==='c'?px-l.w*S.s/2:px)+q.o.x*S.s, gy=py+(S.up+S.off[q.i])*S.s; if(t>=q.to||!q.p.length){ x.fillText(q.o.ch,gx,gy); continue; }
    const z=S.s*k, side=Math.ceil(z*2.6); if(!nib||nib.width<side) nib=canvas(side,side); const c=nib.getContext('2d'); c.setTransform(1,0,0,1,0,0); c.globalCompositeOperation='source-over'; c.clearRect(0,0,nib.width,nib.height); c.setTransform(k,0,0,k,z*.8,z*1.5); c.lineCap=c.lineJoin='round'; c.lineWidth=q.wide*S.s; c.strokeStyle='#000';
    for(const r of q.p){ if(t<=r.at) break; let left=r.len*clamp((t-r.at)/(r.to-r.at)); const a=r.a; c.beginPath(); c.moveTo(a[0]*S.s,a[1]*S.s); c.lineTo(a[0]*S.s+.01,a[1]*S.s); for(let n=2;n<a.length&&left>0;n+=2){ const d=Math.hypot(a[n]-a[n-2],a[n+1]-a[n-1])||1e-6, f=Math.min(1,left/d); c.lineTo(lerp(a[n-2],a[n],f)*S.s,lerp(a[n-1],a[n+1],f)*S.s); left-=d; } c.stroke(); }
    c.globalCompositeOperation='source-in'; c.fillStyle=ink; c.font=`${S.s}px "ny-hand"`; c.fillText(q.o.ch,0,0); x.drawImage(nib,gx-S.s*.8,gy-S.s*1.5,nib.width/k,nib.height/k); } }

/* раскадровка */
// кадры идут друг за другом; len(item) длина кадра, tail хвост с финальной надписью, min минимальная длина ролика
export function sequence(items,{intro=0,tail,len,play=99,min=0}){ const d=items.map(len), sum=Math.max(.1,d.reduce((a,b)=>a+b,0)), k=Math.min((LIMIT-intro-tail)/sum,Math.max(1,(min-intro-tail)/sum)); let t=intro;
  const shots=d.map(v=>{ const s={at:t,play}; t+=v*k; return s; }), total=t+tail; for(const s of shots) s.play=Math.min(s.play,total-s.at); return {shots,end:t,total}; }
// полноэкранный фон: в каждый момент живет один кадр
export function film1(items,o){ const p=sequence(items,o); p.shots.forEach((s,i)=>{ s.play=(p.shots[i+1]?.at??p.total)-s.at; }); return p; }
export const live=(p,t)=>p.shots.flatMap((s,i)=>t>=s.at&&t<s.at+s.play?[i]:[]);
export const now=(p,t)=>{ let i=0; p.shots.forEach((s,k)=>{ if(t>=s.at) i=k; }); return i; };
