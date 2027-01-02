// Шаблоны. draw(x,t,o) рисует кадр, plan(items,o) раскадровка, size(item,i) размер снимка в пикселях.
// pals: [фон, текст или бумага, акцент]. group: holiday слова из темы, note текст записки, month календарь.
import {W,SIZES,LIMIT,FONTS,canvas,load,live,now,clamp,lerp,rnd,step,boil,art,tint,paper,film,shadow,flakes,cover,ratio,shape,line,set,put,beat,small,write,script,sequence,film1} from './core.js?v=2';
export {SIZES,LIMIT,FONTS,canvas,load,live};
const fill=(x,c,l,t,w,h)=>{ x.fillStyle=c; x.fillRect(l,t,w,h); };
const at=(x,px,py,r,s,fn)=>{ x.save(); x.translate(px,py); x.rotate(r); if(s!==1) x.scale(s,s); fn(); x.restore(); };
const credit=(x,t,o,y,color,al='center')=>{ if(t>o.plan.end+.4) small(x,'lyubov.site',al==='center'?W/2:al==='left'?56:W-56,y,{s:25,al,color,a:.7}); };
// снимок во весь кадр с очень медленным наездом
function full(x,t,o,H,dim){ const p=o.plan, i=now(p,t), it=o.items[i]; fill(x,'#111',0,0,W,H); if(it?.face) cover(x,it.face,0,0,W,H,1+.05*clamp((t-p.shots[i].at)/4)); if(dim) fill(x,`rgb(0 0 0/${dim})`,0,0,W,H); return i; }
const bgSize=()=>[1080,SIZES[env.format][1]]; bgSize.full=true; // фон движется плавно

/* марка: фон живет своей жизнью, в марке по центру каждые полсекунды новый снимок */
let stampArt=new Map(); function stampSheet(w,h){ const key=w+'x'+h; if(stampArt.has(key)) return stampArt.get(key); const k=2, m=6, c=canvas((w+2*m)*k,(h+2*m)*k), x=c.getContext('2d'); x.scale(k,k); x.translate(m,m); fill(x,'#f7f4ed',0,0,w,h); paper(x,0,0,w,h,.8);
  x.globalCompositeOperation='destination-out'; const nx=Math.round(w/33), ny=Math.round(h/33), hole=(a,b)=>{ x.beginPath(); x.arc(a,b,9.6,0,7); x.fill(); }; for(let i=0;i<=nx;i++){ hole(i*w/nx,0); hole(i*w/nx,h); } for(let i=1;i<ny;i++){ hole(0,i*h/ny); hole(w,i*h/ny); } const r={c,m}; stampArt.set(key,r); return r; }
// надпись делится на две части: слева и справа от марки
function halves(text){ const q=text.trim().split('\n').map(s=>s.trim()).filter(Boolean); if(q.length>1){ const m=Math.ceil(q.length/2); return [q.slice(0,m).join('\n'),q.slice(m).join('\n')]; } const a=(q[0]||'').split(/\s+/); let m=1, best=1e9; for(let i=1;i<a.length;i++){ const d=Math.abs(a.slice(0,i).join(' ').length-a.slice(i).join(' ').length); if(d<best){ best=d; m=i; } } return [a.slice(0,m).join(' '),a.slice(m).join(' ')]; }
function stamp(x,t,o){ const H=SIZES[o.format][1], tall=H>1600, its=o.items, bi=full(x,t,o,H,.14); { const c=tall?H*.48:H/2, g=x.createLinearGradient(0,c-420,0,c+420); g.addColorStop(0,'rgb(0 0 0/0)'); g.addColorStop(.5,'rgb(0 0 0/.26)'); g.addColorStop(1,'rgb(0 0 0/0)'); x.fillStyle=g; x.fillRect(0,c-420,W,840); } if(o.snow) flakes(x,t,H,1,.6); film(x,t,H,.22);
  const w=tall?392:372, h=Math.round(w*1.31), cy=tall?H*.48:H/2, n=Math.floor(t/.5+1e-4), rest=its.length>1?its.filter((_,i)=>i!==bi):its, it=rest[n%rest.length], [dx,dy,r]=boil(3,t,2), S=stampSheet(w,h);
  at(x,W/2+dx*2,cy+dy*2,r*.008,1,()=>{ x.globalAlpha=.8; shadow(x,w,h,0,.4); x.globalAlpha=1; x.drawImage(S.c,-w/2-S.m,-h/2-S.m,w+2*S.m,h+2*S.m); const b=27; if(it?.face) cover(x,it.face,-w/2+b,-h/2+b,w-2*b,h-2*b); });
  const side=(W-w)/2-62, [a,b]=halves(t<o.plan.end?o.title:o.final), A=set(a,o.font,side,h,{max:128,al:'c'}), B=set(b,o.font,side,h,{max:128,al:'c'}), s=Math.min(A.rows[0]?.w?A.s:999,B.rows[0]?.w?B.s:999); x.fillStyle=o.pal[1];
  const show=beat(t<o.plan.end?99:t-o.plan.end), one=(text,px,al,from)=>{ if(!text) return; const q=set(text,o.font,side,h,{max:s,al:'c'}); put(x,q,px,cy+(.24-q.off[q.rows.length-1]/2-q.up)*q.s,{al,show:i=>show(i+from)}); return q.count; };
  const c=one(a,31+side/2,'c',0)||0; one(b,W-31-side/2,'c',c); credit(x,t,o,H-(tall?150:54),o.pal[1]); }

/* елка: отпечаток настоящей ели, черные бусы, снимки плоскими кругами */
const FIR={story:{top:432,w:1470,h:1560,text:[56,196,968,215]},post:{top:232,w:1180,h:1230,text:[56,66,968,178]}};
// u поперек от ствола, v сверху вниз, d диаметр
const BALLS=[[.05,.185,.17],[-.5,.345,.19],[.5,.385,.2],[-.06,.475,.215],[-.66,.585,.215],[.6,.615,.225],[-.1,.715,.235],[-.66,.84,.235],[.52,.865,.245]], HANG=[[],[3],[1,5],[1,5,6],[1,2,4,6],[1,2,3,7,8],[0,1,2,4,5,6],[0,1,2,4,5,7,8],[0,1,2,3,4,5,7,8],[0,1,2,3,4,5,6,7,8]];
const half=v=>.02+.47*v, light=c=>{ const n=parseInt(c.slice(1),16); return (n>>16)*.3+(n>>8&255)*.59+(n&255)*.11; };
function tree(x,t,o){ const H=SIZES[o.format][1], F=FIR[o.format], [bg,fg,ac]=o.pal, q=step(t), p=o.plan, n=o.items.length, src=tint(light(fg)>light(bg)?'light':'dark',fg); fill(x,bg,0,0,W,H); if(o.snow) flakes(x,t,H,1,.5);
  // ель проступает полосами, как отпечаток
  const B=9, [dx,dy]=boil(1,t,4); for(let b=0;b<B;b++) if(q>=.25+b*.07){ const k=B-1-b, j=q<.25+b*.07+.09?rnd(b)*60:0; x.drawImage(src,0,src.height*k/B,src.width,src.height/B,W/2-F.w/2+dx*2+j,F.top+F.h*k/B+dy*2,F.w,F.h/B+.5); }
  // бусы
  x.fillStyle=ac; let c=0; const beads=Math.floor((q-1.1)*115); [[-.96,.25,.98,.31],[-1,.44,.96,.5],[-.95,.64,1,.7],[-.97,.83,.97,.9]].forEach(([u0,v0,u1,v1],s)=>{ const x0=u0*half(v0)*F.w, x1=u1*half(v1)*F.w, N=Math.round((x1-x0)/25*1.06); for(let i=0;i<=N;i++,c++){ if(c>beads) return; const k=i/N, z=Math.sin(Math.PI*((k*2.0)%1))*(s%2?1:.9), sag=F.h*(.03+.011*s); x.beginPath(); x.arc(W/2+lerp(x0,x1,k)+rnd(c)*2,F.top+lerp(v0,v1,k)*F.h+z*sag+rnd(c+9)*2,8.4,0,7); x.fill(); } });
  const list=HANG[Math.min(n,9)], big=n<3?1.5:n<5?1.25:n<7?1.1:1; list.forEach((bi,i)=>{ const it=o.items[i], a=q-p.shots[i].at; if(!it?.face||a<0) return; const [u,v,d0]=BALLS[bi], d=Math.round(W*d0*big*(H>1600?1.06:.92)), [jx,jy,jr]=boil(i+5,t,3);
    at(x,W/2+u*half(v)*F.w*.82+jx*1.5,F.top+v*F.h+jy*1.5,jr*.02,1,()=>{ x.beginPath(); x.arc(0,0,d/2*(a<.08?1.12:1),0,7); if(a<.16){ x.fillStyle=ac; x.fill(); } else{ x.save(); x.clip(); cover(x,it.face,-d/2,-d/2,d,d); x.restore(); } }); });
  paper(x,0,0,W,H,.9); film(x,t,H,.16); x.fillStyle=fg; const [l,tp,w,h]=F.text, end=t>=p.end, S=set(end?o.final:o.title,o.font,w,h,{max:150}); put(x,S,l,tp,{show:beat(end?t-p.end:t+.13)}); credit(x,t,o,tp+26,fg,'right'); }

/* архив: стопка бумаг на столе, снимки ложатся сверху, снято покадрово */
const PILE={story:{c:[532,985],k:1.16,s:[[670,650,640,.07],[320,1240,700,-.09],[775,1330,600,.1],[275,720,580,-.05],[600,1000,690,.03],[820,900,490,-.08],[310,1560,520,.06],[710,1640,520,-.06]],title:[515,870,-.1],end:[565,1020,.07]},
  post:{c:[540,735],k:.84,s:[[700,500,470,.07],[330,930,480,-.09],[780,1010,430,.1],[290,560,410,-.05],[600,770,490,.03],[830,720,350,-.08],[310,1140,380,.06],[690,1180,380,-.06]],title:[510,660,-.1],end:[560,760,.07]}};
// зажим и скрепка рисуются один раз
let clipArt; function clips(){ if(clipArt) return clipArt; const b=canvas(480,560), x=b.getContext('2d'), wire=(w,path,c)=>{ x.lineWidth=w; x.strokeStyle=c; x.beginPath(); path(); x.stroke(); }; x.scale(2,2); x.lineCap=x.lineJoin='round';
  const loop=()=>{ x.moveTo(84,112); x.bezierCurveTo(88,150,104,168,100,196); x.bezierCurveTo(96,224,144,224,140,196); x.bezierCurveTo(136,168,152,150,156,112); };
  x.save(); x.shadowColor='rgb(0 0 0/.45)'; x.shadowBlur=14; x.shadowOffsetX=6; x.shadowOffsetY=10; wire(7,loop,'#6d6e70'); x.restore(); wire(6.4,loop,'#8f9194'); wire(3,loop,'#d9dadb'); wire(1,loop,'#fff');
  const body=()=>{ x.beginPath(); x.moveTo(38,30); x.lineTo(202,30); x.lineTo(214,116); x.quadraticCurveTo(214,124,206,124); x.lineTo(34,124); x.quadraticCurveTo(26,124,26,116); x.closePath(); }; x.save(); x.shadowColor='rgb(0 0 0/.55)'; x.shadowBlur=26; x.shadowOffsetX=8; x.shadowOffsetY=16; body(); x.fillStyle='#111'; x.fill(); x.restore();
  const g=x.createLinearGradient(0,30,0,124); g.addColorStop(0,'#3a3a3b'); g.addColorStop(.14,'#101011'); g.addColorStop(.55,'#242425'); g.addColorStop(.86,'#0b0b0c'); g.addColorStop(1,'#37373a'); body(); x.fillStyle=g; x.fill(); const h=x.createLinearGradient(26,0,214,0); h.addColorStop(0,'rgb(255 255 255/0)'); h.addColorStop(.3,'rgb(255 255 255/.16)'); h.addColorStop(.42,'rgb(255 255 255/0)'); body(); x.fillStyle=h; x.fill();
  for(const px of [84,156]){ x.fillStyle='#050505'; x.fillRect(px-13,104,26,20); wire(6,()=>{ x.moveTo(px,110); x.lineTo(px,122); },'#b9babc'); }
  const p=canvas(140,400), y=p.getContext('2d'); y.scale(2,2); y.lineCap=y.lineJoin='round'; const path=()=>{ y.beginPath(); y.moveTo(46,52); y.lineTo(46,140); y.bezierCurveTo(46,166,18,166,18,140); y.lineTo(18,36); y.bezierCurveTo(18,4,58,4,58,36); y.lineTo(58,152); y.bezierCurveTo(58,190,8,190,8,152); y.lineTo(8,66); }; y.save(); y.shadowColor='rgb(0 0 0/.5)'; y.shadowBlur=8; y.shadowOffsetX=4; y.shadowOffsetY=7; path(); y.lineWidth=4; y.strokeStyle='#777'; y.stroke(); y.restore(); for(const [w,c] of [[4.2,'#77797c'],[2.6,'#c9cbcd'],[.9,'#fff']]){ path(); y.lineWidth=w; y.strokeStyle=c; y.stroke(); }
  return clipArt={binder:b,pin:p}; }
// лист бумаги рисуется один раз, дальше только перекладывается
const stack=new Map(); const sheet=(x,w,h,color,lift=0,a=.36)=>{ shadow(x,w,h,lift,a); const key=[Math.round(w),Math.round(h),color].join(); let c=stack.get(key); if(!c){ c=canvas(w*1.25,h*1.25); const y=c.getContext('2d'); y.scale(1.25,1.25); fill(y,color,0,0,w+1,h+1); paper(y,0,0,w+1,h+1,.9); const g=y.createLinearGradient(0,0,w,h); g.addColorStop(0,'rgb(255 255 255/.1)'); g.addColorStop(1,'rgb(0 0 0/.07)'); y.fillStyle=g; y.fillRect(0,0,w+1,h+1); if(stack.size>12) stack.clear(); stack.set(key,c); } x.drawImage(c,-w/2,-h/2,w,h); };
// вертикальный набор по краю листа
const spine=(x,text,px,py,s,font,color,a=1)=>{ x.save(); x.translate(px,py); x.rotate(Math.PI/2); small(x,text,0,0,{s,font,color,a}); x.restore(); };
function pile(x,t,o){ const H=SIZES[o.format][1], P=PILE[o.format], K=P.k, [bg,pap,ac]=o.pal, ink='#191714', q=step(t), p=o.plan, n=o.items.length, [cx,cy]=P.c, w=o.words||[], fir=tint('dark',ink); fill(x,bg,0,0,W,H); paper(x,0,0,W,H,light(bg)<40?.3:1); if(o.snow) flakes(x,t,H,1,.5);
  // каждая вещь ложится за два кадра: над столом, на месте. соседи вздрагивают
  const drops=[0,.17,.34,...p.shots.map(s=>s.at),p.end], hit=drops.filter(d=>d<=q).length, lay=(at0,px,py,r,fn,far=1)=>{ const a=q-at0; if(a<0) return; const up=a<.08, [dx,dy,dr]=[rnd(hit*7+px),rnd(hit*7+py),rnd(hit*7+px+3)]; at(x,px+(up?46*far:dx*1.6),py+(up?-38*far:dy*1.6),r+(up?.07*far:dr*.003),up?1.05:1,()=>fn(up?1:0)); };
  lay(0,cx+34*K,cy+20*K,.035,l=>{ sheet(x,820*K,1130*K,pap,l); spine(x,w[0]||'',330*K,-500*K,104*K,'type',ink); spine(x,w[1]||'',272*K,-500*K,30*K,'type',ink); spine(x,w[2]||'',236*K,-500*K,30*K,'type',ink); },0);
  lay(.17,cx-90*K,cy-10*K,-.055,l=>{ sheet(x,700*K,1010*K,pap,l); spine(x,w[3]||'',-300*K,-460*K,30*K,'type',ink); small(x,w[1]||'',-300*K,470*K,{s:30*K,color:ink}); small(x,w[2]||'',310*K,470*K,{s:30*K,al:'right',color:ink}); },.5);
  // полупрозрачная калька
  lay(.34,cx+150*K,cy+120*K,.05,l=>{ x.globalAlpha=.5; shadow(x,620*K,900*K,l,.3); x.globalAlpha=.42; fill(x,'#fff',-310*K,-450*K,620*K,900*K); x.globalAlpha=1; spine(x,w[4]||'',250*K,-400*K,30*K,'type',ink,.6); },.5);
  const last=t>=p.end, few=n<4?1.16:1, title=()=>{ const [tx,ty,tr]=P.title; lay(.5,tx,ty,tr,l=>{ const a=760*K, b=560*K; sheet(x,a,b,pap,l); const S=set(o.title,o.font,a-120*K,b-190*K,{max:170*K}); x.fillStyle=ink; put(x,S,-a/2+60*K,-b/2+66*K,{show:beat(t-.75,.16)}); x.drawImage(fir,a/2-225*K,b/2-262*K,165*K,172*K); x.fillRect(a/2-146*K,b/2-91*K,7*K,18*K); small(x,w[1]||'',-a/2+60*K,b/2-44*K,{s:28*K,color:ink}); small(x,w[2]||'',a/2-60*K,b/2-44*K,{s:28*K,al:'right',color:ink}); }); };
  title(); o.items.forEach((it,i)=>{ if(!it.face||q<p.shots[i].at) return; const [px,py,long,r]=P.s[i], f=it.face, k=long*few/Math.max(f.width,f.height), fw=f.width*k, fh=f.height*k, m=i%3===1?0:16*K; lay(p.shots[i].at,px,py,r,l=>{ shadow(x,fw+2*m,fh+2*m,l,.42); if(m) fill(x,'#f8f6f0',-fw/2-m,-fh/2-m,fw+2*m,fh+2*m); x.drawImage(f,-fw/2,-fh/2,fw,fh); }); });
  if(n>1) lay(p.shots[1].at+.25,cx-330*K,cy+430*K,.1,l=>{ sheet(x,150*K,330*K,ac,l,.3); spine(x,w[2]||'',26*K,-130*K,28*K,'type',light(ac)>150?ink:'#fff'); spine(x,w[3]||'',-16*K,-130*K,28*K,'type',light(ac)>150?ink:'#fff'); });
  const {binder,pin}=clips(); if(q>=.5){ at(x,cx+150*K,cy-545*K,.035,K,()=>x.drawImage(binder,-120,-70,240,280)); if(n>2&&q>=p.shots[2].at+.25) at(x,cx-372*K,cy-470*K,-.05,K,()=>x.drawImage(pin,-35,-90,70,200)); }
  if(last){ const [tx,ty,tr]=P.end; lay(p.end,tx,ty,tr,l=>{ const a=720*K, b=430*K; sheet(x,a,b,pap,l,.5); const S=set(o.final,o.font,a-110*K,b-160*K,{max:170*K}); x.fillStyle=ink; put(x,S,-a/2+55*K,-b/2+60*K,{}); small(x,'lyubov.site',-a/2+55*K,b/2-42*K,{s:28*K,color:ink}); }); }
  film(x,t,H,.16); }

/* записка: листок поверх видео, текст пишется от руки */
const sheets=new Map(); function leaf(color,kind){ const key=color+kind; if(sheets.has(key)) return sheets.get(key); const sticky=kind==='sticky', w=sticky?690:730, h=sticky?700:880, m=90, k=1.5, c=canvas((w+2*m)*k,(h+2*m)*k), x=c.getContext('2d'); x.scale(k,k); x.translate(m,m); const off=4000;
  const path=(g=0)=>{ x.beginPath(); if(sticky){ x.moveTo(g,3+g); x.lineTo(w-2,0); x.quadraticCurveTo(w+3,h*.5,w+9-g,h-4-g); x.quadraticCurveTo(w*.5,h-26,w*.16,h-62); x.quadraticCurveTo(w*.02,h-78,-2+g,h-112); x.quadraticCurveTo(6,h*.5,g,3+g); } else{ x.moveTo(0,26); x.lineTo(w,20); x.lineTo(w+3,h); x.quadraticCurveTo(w*.5,h-5,1,h-3); } x.closePath(); };
  const cast=(dx,dy,b,a)=>{ x.save(); x.shadowColor=`rgb(0 0 0/${a})`; x.shadowBlur=b*k; x.shadowOffsetX=(off+dx)*k; x.shadowOffsetY=dy*k; x.translate(-off,0); path(); x.fill(); x.restore(); }; x.fillStyle='#000'; cast(4,10,10,.3); cast(10,sticky?40:22,46,.34);
  path(); x.save(); x.clip(); x.fillStyle=color; x.fillRect(-20,-20,w+60,h+40); paper(x,-10,-10,w+40,h+20,.55);
  if(sticky){ let g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'rgb(0 0 0/.055)'); g.addColorStop(.13,'rgb(0 0 0/.03)'); g.addColorStop(.16,'rgb(255 255 255/.07)'); g.addColorStop(.62,'rgb(255 255 255/0)'); x.fillStyle=g; x.fillRect(-20,-20,w+60,h+40); // сгиб у нижнего левого края
    g=x.createLinearGradient(w*.5,h*.6,w*.36,h*1.02); g.addColorStop(0,'rgb(0 0 0/0)'); g.addColorStop(.52,'rgb(0 0 0/.085)'); g.addColorStop(.74,'rgb(255 255 255/.22)'); g.addColorStop(1,'rgb(255 255 255/.42)'); x.fillStyle=g; x.fillRect(-20,-20,w+60,h+40); }
  else{ x.strokeStyle='rgb(70 110 170/.3)'; x.lineWidth=1.3; const s=38; for(let y=70;y<h;y+=s){ x.beginPath(); x.moveTo(-5,y); x.lineTo(w+10,y); x.stroke(); } if(kind==='grid') for(let y=26;y<w;y+=s){ x.beginPath(); x.moveTo(y,0); x.lineTo(y,h); x.stroke(); } const g=x.createLinearGradient(0,0,w,h); g.addColorStop(0,'rgb(255 255 255/.18)'); g.addColorStop(1,'rgb(0 0 0/.06)'); x.fillStyle=g; x.fillRect(-20,-20,w+60,h+40); }
  x.restore(); if(!sticky){ x.globalCompositeOperation='destination-out'; for(let y=24;y<w;y+=42){ x.beginPath(); x.arc(y,46,9,0,7); x.fill(); x.fillRect(y-3.5+rnd(y)*2,8,7,34); } x.beginPath(); x.moveTo(-5,0); for(let y=-5;y<=w+6;y+=7) x.lineTo(y,23+rnd(y)*4); x.lineTo(w+10,0); x.closePath(); x.fill(); }
  const r={c,w,h,m}; if(sheets.size>6) sheets.clear(); sheets.set(key,r); return r; }
const noteSet=o=>{ const g=o.pal[2]==='sticky'; return set(o.title,'hand',g?540:590,g?480:700,{max:g?150:138,wrap:true,lead:.9}); };
function note(x,t,o){ const H=SIZES[o.format][1], tall=H>1600; full(x,t,o,H,.05); if(o.snow) flakes(x,t,H,1,.6); film(x,t,H,.2); const L=leaf(o.pal[0],o.pal[2]), g=o.pal[2]==='sticky', S=noteSet(o);
  at(x,W/2,tall?H*.47:H/2,g?.012:-.022,tall?1:.94,()=>{ x.drawImage(L.c,-L.w/2-L.m,-L.h/2-L.m,L.w+2*L.m,L.h+2*L.m); x.fillStyle=o.pal[1]; const tt=o.anim?t-.35:99; write(x,S,-L.w/2+(g?76:66),-L.h/2+(g?92:118),tt); }); credit(x,t,o,H-(tall?150:54),'#fff'); }

/* заметка айфона: текст печатается */
const SF='-apple-system,BlinkMacSystemFont,"ny-inter",sans-serif', probe=canvas(8,8).getContext('2d');
function typed(text,w){ const out=[]; text.trim().split('\n').forEach((p,i)=>{ const f=i?[400,42,58]:[700,60,70], tr=i?-.012:-.022; probe.font=`${f[0]} ${f[1]}px ${SF}`; const wide=s=>probe.measureText(s).width+s.length*tr*f[1]; let cur=''; const push=()=>out.push({s:cur,f,tr,first:!i}); for(const q of p.split(/ +/)){ const nx=cur?cur+' '+q:q; if(cur&&wide(nx)>w){ push(); cur=q; } else cur=nx; } push(); }); return out; }
// неровный живой ритм набора
const keys=text=>{ let t=0; const c=[...text], k=Math.min(1,10/(c.length*.075)); return c.map((ch,i)=>t+=k*(.045+.055*Math.abs(rnd(i))+(ch==='\n'?.28:/[.,!?]/.test(ch)?.16:0))); };
function phone(x,t,o){ const H=SIZES[o.format][1], tall=H>1600, [bg,fg]=o.pal, dark=light(bg)<90; full(x,t,o,H,.05); if(o.snow) flakes(x,t,H,1,.6); const w=860, pad=56, rowsL=typed(o.title,w-2*pad), body=rowsL.reduce((a,r)=>a+r.f[2],0), h=Math.min(H-120,Math.max(tall?640:600,body+300)), l=(W-w)/2, tp=(tall?H*.47:H/2)-h/2, Y='#e0a800';
  const card=()=>{ x.beginPath(); x.roundRect(l,tp,w,h,58); }; x.save(); x.shadowColor='rgb(0 0 0/.34)'; x.shadowBlur=90*o.k; x.shadowOffsetY=34*o.k; card(); x.fillStyle=bg; x.fill(); x.restore();
  x.textBaseline='alphabetic'; x.textAlign='left'; x.fillStyle=x.strokeStyle=Y; x.lineWidth=5.5; x.lineCap=x.lineJoin='round'; const by=tp+84; x.beginPath(); x.moveTo(l+pad+14,by-27); x.lineTo(l+pad-2,by-12); x.lineTo(l+pad+14,by+3); x.stroke(); x.font=`400 39px ${SF}`; x.fillText('Заметки',l+pad+30,by); x.textAlign='right'; x.font=`700 39px ${SF}`; x.fillText('Готово',l+w-pad,by);
  const sx=l+w-pad-218; x.lineWidth=3.8; x.beginPath(); x.moveTo(sx-9,by-24); x.lineTo(sx-17,by-24); x.lineTo(sx-17,by+5); x.lineTo(sx+17,by+5); x.lineTo(sx+17,by-24); x.lineTo(sx+9,by-24); x.moveTo(sx,by-8); x.lineTo(sx,by-43); x.moveTo(sx-9,by-35); x.lineTo(sx,by-44); x.lineTo(sx+9,by-35); x.stroke();
  x.textAlign='center'; x.fillStyle=dark?'#8e8e93':'#8a8a8e'; x.font=`400 27px ${SF}`; x.fillText(o.stamp||'',W/2,tp+150); x.textAlign='left'; x.fillStyle=fg;
  const text=rowsL.map(r=>r.s).join('\n'), K=keys(text), tt=o.anim?t-.5:99, shown=K.filter(v=>v<=tt).length; let y=tp+236, c=0, cx0=l+pad, cy0=y, cf=rowsL[0].f; for(const r of rowsL){ const n=clamp(shown-c,0,r.s.length); x.font=`${r.f[0]} ${r.f[1]}px ${SF}`; let px=l+pad; const s=[...r.s]; for(let i=0;i<n;i++){ x.fillText(s[i],l+pad+x.measureText(s.slice(0,i+1).join('')).width-x.measureText(s[i]).width+i*r.tr*r.f[1],y); } px=l+pad+x.measureText(s.slice(0,n).join('')).width+n*r.tr*r.f[1]; if(shown>=c||r===rowsL[0]){ cx0=px; cy0=y; cf=r.f; } c+=r.s.length+1; y+=r.f[2]; if(r.first&&rowsL[rowsL.indexOf(r)+1]?.first===false) y+=6; }
  const busy=shown<K.length&&shown>0; if(busy||Math.floor(t*1.9)%2===0){ x.fillStyle=Y; x.beginPath(); x.roundRect(cx0+3,cy0-cf[1]*.86,5,cf[1]*1.1,2.5); x.fill(); } film(x,t,H,.1); credit(x,t,o,H-(tall?150:54),'#fff'); }

/* конверт из кальки: снимки просвечивают, потом по одному выходят на стол */
const ENV={story:{w:880,h:820,y:1650,s:[[300,470,500,-.05],[765,560,540,.045],[320,1010,500,.04],[800,1100,440,-.05],[545,760,480,.015],[170,760,330,-.03],[930,850,300,.05],[545,300,360,-.02]]},
  post:{w:700,h:480,y:1330,s:[[270,290,350,-.05],[790,330,380,.045],[330,670,340,.04],[815,720,320,-.05],[540,480,360,.015],[165,520,230,-.03],[950,540,210,.05],[540,190,260,-.02]]}};
const mini=[canvas(60,48),canvas(20,16)];
function envelope(x,t,o){ const H=SIZES[o.format][1], E=ENV[o.format], [c1,c2,ac,ink]=o.pal, q=step(t), p=o.plan, n=o.items.length, {w,h}=E, fk=Math.min(w/800,h/640), l=W/2-w/2, B=E.y-(E.y-h/2-H/2)*(q>=1.34||q>=p.end?0:q>=1.25?.3:1), T=B-h, open=q>=1.25&&q<p.end-.1, few=n<3?1.4:n<5?1.14:1;
  const g=x.createLinearGradient(0,0,W*.5,H); g.addColorStop(0,c1); g.addColorStop(.42,c2); g.addColorStop(1,c1); x.fillStyle=g; x.fillRect(0,0,W,H); const r=x.createRadialGradient(W*.9,H*.25,20,W*.9,H*.25,760); r.addColorStop(0,c2); r.addColorStop(1,c2+'00'); x.fillStyle=r; x.fillRect(0,0,W,H); paper(x,0,0,W,H,.8); if(o.snow) flakes(x,t,H,1,.5);
  const print=(i,px,py,rr,s,lift)=>{ const f=o.items[i].face; if(!f) return; at(x,px,py,rr,s,()=>{ shadow(x,f.width,f.height,lift,.36); x.drawImage(f,-f.width/2,-f.height/2); }); };
  // клапан: закрыт поверх, открыт вверх
  const flap=(up)=>{ const d=up?-250*fk:210*fk, e=16; x.beginPath(); x.moveTo(l-2,T); x.lineTo(l+e*(up?2.4:1.6),T+d*.86); x.quadraticCurveTo(l+e*3.4,T+d,l+e*6,T+d); x.lineTo(l+w-e*6,T+d); x.quadraticCurveTo(l+w-e*3.4,T+d,l+w-e*(up?2.4:1.6),T+d*.86); x.lineTo(l+w+2,T); x.closePath(); };
  const sticker=(py)=>{ x.fillStyle=ac; x.globalAlpha=.93; x.beginPath(); x.arc(W/2,py,47,0,7); x.fill(); x.globalAlpha=1; };
  if(open){ flap(true); x.save(); x.shadowColor='rgb(0 0 0/.18)'; x.shadowBlur=40*o.k; x.shadowOffsetY=14*o.k; x.fillStyle='rgb(244 242 236/.5)'; x.fill(); x.restore(); flap(true); x.strokeStyle='rgb(255 255 255/.5)'; x.lineWidth=2; x.stroke(); sticker(T-250*fk+12); }
  // задняя стенка и то, что внутри
  x.save(); x.shadowColor='rgb(0 0 0/.3)'; x.shadowBlur=70*o.k; x.shadowOffsetY=30*o.k; fill(x,'rgb(238 236 230/.55)',l,T,w,h); x.restore();
  const pose=i=>{ const f=o.items[i].face, a=q-p.shots[i].at, is=Math.min(h*.84/f.height,w*.56/f.width), ix=W/2+rnd(i+2)*w*.19, iy=B-30-f.height*is/2, pull=a<0?0:a<.084?.42:a<.168?.86:1; return {ix,iy,is,ir:rnd(i+5)*.07,pull,a,f}; };
  const P=o.items.map((it)=>it.face?pose(o.items.indexOf(it)):null); for(let i=n-1;i>=0;i--){ const z=P[i]; if(!z||z.pull===1) continue; print(i,z.ix,z.iy-z.pull*h*.78,z.ir,z.is,0); }
  // передняя стенка из кальки: мутит то, что под ней
  const [m1,m2]=mini, a1=m1.getContext('2d'), a2=m2.getContext('2d'), k=o.k; a1.drawImage(x.canvas,l*k,T*k,w*k,h*k,0,0,60,48); a2.drawImage(m1,0,0,20,16); a1.globalAlpha=.55; a1.drawImage(m2,0,0,60,48); a1.globalAlpha=1;
  x.save(); x.imageSmoothingQuality='high'; x.globalAlpha=.5; x.drawImage(m1,l,T,w,h); x.globalAlpha=1; fill(x,'rgb(240 238 231/.46)',l,T,w,h); fill(x,'rgb(255 255 255/.16)',l,T,w*.085,h); fill(x,'rgb(255 255 255/.16)',l+w*.915,T,w*.085,h); fill(x,'rgb(255 255 255/.14)',l,B-h*.06,w,h*.06); paper(x,l,T,w,h,1); x.strokeStyle='rgb(255 255 255/.7)'; x.lineWidth=2; x.strokeRect(l,T,w,h); x.restore();
  if(!open){ flap(false); x.save(); x.shadowColor='rgb(0 0 0/.2)'; x.shadowBlur=18*o.k; x.shadowOffsetY=6*o.k; x.fillStyle='rgb(246 244 238/.5)'; x.fill(); x.restore(); flap(false); x.strokeStyle='rgb(255 255 255/.6)'; x.lineWidth=2; x.stroke(); sticker(T+210*fk-4); }
  o.items.forEach((it,i)=>{ const z=P[i]; if(!z||z.pull<1) return; const [px,py,long,rr]=E.s[i], [dx,dy,dr]=boil(i+3,t,1.5); print(i,px+dx*1.4,py+dy*1.4,rr+dr*.004,long*few/Math.max(z.f.width,z.f.height),z.a<.25?1:0); });
  const end=t>=p.end, S=set(end?o.final:o.title,o.font,w-120,h*(H>1600?.42:.46),{max:H>1600?132:112}); x.fillStyle=ink; put(x,S,l+56,B-52-S.h,{show:beat(end?t-p.end:t-.2)}); film(x,t,H,.24); credit(x,t,o,H-(H>1600?110:36),ink); }

/* вокруг: в центре кадр с машинописью, каждый новый сначала в центре, потом остается рядом */
const RING={story:{c:[540,930,500,640],s:[[868,520,300],[176,610,236],[880,1372,300],[226,1320,336],[548,352,236],[560,1560,250],[948,960,170],[116,962,160]],fir:[800,1010,250],ring:[800,1262,190]},
  post:{c:[540,700,430,550],s:[[850,350,260],[180,430,206],[866,1090,250],[226,1050,280],[530,205,190],[560,1225,200],[948,715,150],[118,735,140]],fir:[770,760,210],ring:[770,972,160]}};
function around(x,t,o){ const H=SIZES[o.format][1], R=RING[o.format], [bg,ink]=o.pal, q=step(t), p=o.plan, its=o.items, i=now(p,q), [cx,cy,cw,ch]=R.c; fill(x,bg,0,0,W,H); paper(x,0,0,W,H,1); if(o.snow) flakes(x,t,H,1,.5);
  const end=t>=p.end, cur=its[i], a=q-p.shots[i].at, z=a<.084&&i?1.06:1; if(cur?.face){ x.save(); x.globalAlpha=.35; at(x,cx,cy,0,1,()=>shadow(x,cw,ch,0,.3)); x.restore(); cover(x,cur.face,cx-cw/2,cy-ch/2,cw,ch,z); fill(x,'rgb(0 0 0/.14)',cx-cw/2,cy-ch/2,cw,ch); }
  // каток и ели, как линогравюра
  const [rx,ry,rw]=R.ring, [fx,fy,fw]=R.fir, fir=tint('dark',ink), [dx,dy]=boil(2,t,4); x.strokeStyle=ink; x.lineCap='round'; for(const [s,w] of [[1,6],[.8,3.4]]){ x.lineWidth=w; x.beginPath(); for(let k=0;k<=60;k++){ const g=k/60*6.0+s*2, n=1+Math.sin(g*3+s*5)*.035+dx*.01; x.lineTo(rx+Math.cos(g)*rw*s*n,ry+Math.sin(g)*rw*.2*s*n+dy*2); } x.stroke(); } x.drawImage(fir,fx-fw/2+dx*2,fy+dy*1.5,fw,fw*1.06); x.fillRect(fx-6+dx*2,fy+fw*1.05,12,fw*.13);
  its.forEach((it,k)=>{ if(!it.face||k>=R.s.length||k===i||q<p.shots[k].at) return; const [px,py,w]=R.s[k], rr=ratio(it), sw=rr<1?w*Math.sqrt(rr)*1.06:w, sh=sw/rr, left=p.shots[k+1]?q-p.shots[k+1].at:q-p.end, [jx,jy]=boil(k+9,t,2); at(x,px+jx,py+jy,0,left<.084?1.1:1,()=>{ cover(x,it.face,-sw/2,-sh/2,sw,sh); small(x,`(${k+1})`,px>W/2?sw/2:-sw/2,sh/2+34,{s:26,al:px>W/2?'right':'left',color:ink}); }); });
  const S=set(end?o.final:o.title,o.font,cw-70,ch*.5,{max:o.font==='type'?66:120,al:'c'}); x.fillStyle='#fff'; put(x,S,cx,cy-ch/2+44,{al:'c',show:beat(end?t-p.end:t-.1,.14)}); film(x,t,H,.2); credit(x,t,o,H-(H>1600?130:40),ink,'left'); }

/* календарь: сетка, в которой снимок сначала занимает несколько клеток, потом встает в свой день */
export const MONTHS=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const DOW=['пн','вт','ср','чт','пт','сб','вс'];
export function month(y,m){ const first=(new Date(y,m,1).getDay()+6)%7, days=new Date(y,m+1,0).getDate(); return {first,days,rows:Math.ceil((first+days)/7)}; }
export const env={format:'story',year:2027,month:0};
const GRID={story:{x:40,y:640,h:1090,text:[196,330]},post:{x:40,y:410,h:960,text:[64,248]}};
const cell=()=>{ const G=GRID[env.format], m=month(env.year,env.month); return {...G,...m,cw:(W-2*G.x)/7,ch:G.h/m.rows}; };
function calendar(x,t,o){ const H=SIZES[o.format][1], [bg,fg,ac]=o.pal, C=cell(), {cw,ch}=C, q=step(t), p=o.plan, GW=cw*7, end=t>=p.end; fill(x,bg,0,0,W,H); paper(x,0,0,W,H,light(bg)<60?.35:.9); if(o.snow) flakes(x,t,H,1,.5); x.fillStyle=fg;
  const [ty,tm]=C.text, S=set(end?o.final:o.title,o.font,GW,tm-46,{max:tm*1.42}); put(x,S,C.x-2,C.y-70-S.h+(S.rows[S.rows.length-1]?.dn||0)*S.s*.0,{show:beat(end?t-p.end:t+.13)}); if(C.y-70-S.h>ty+40){ small(x,String(env.year),C.x,ty+20,{s:30,color:fg}); small(x,o.side||'',W-C.x,ty+20,{s:30,al:'right',color:fg}); }
  x.fillStyle=fg; for(let r=0;r<=C.rows;r++) if(q>=.1+r*.05) x.fillRect(C.x,C.y+r*ch-1,GW,2); x.globalAlpha=.3; for(let c=1;c<7;c++) if(q>=.1+c*.05) x.fillRect(C.x+c*cw-1,C.y,2,C.h); x.globalAlpha=1;
  DOW.forEach((d,c)=>small(x,d,C.x+c*cw+(c?10:0),C.y-16,{s:26,color:c>4?ac:fg}));
  const spot=d=>{ const k=C.first+d-1; return [C.x+(k%7)*cw,C.y+Math.floor(k/7)*ch,k%7,Math.floor(k/7)]; }, has=new Map(o.items.map((it,i)=>[it.day,i])), num=(d,l,tp,s,color)=>small(x,String(d),l,tp+line(String(d),'tall').up*s,{s,font:'tall',color});
  const Z=Math.min(50,cw*.34); for(let d=1;d<=C.days;d++){ const [l,tp,c,r]=spot(d); if(q<.35+(c+r)*.04) continue; const i=has.get(d); if(i!==undefined&&q>=p.shots[i].at) continue; num(d,l+11,tp+12,Z,c>4?ac:fg); }
  // крупно: четыре клетки на две или три
  const bigC=4, bigR=Math.min(C.rows,Math.max(2,Math.round(cw*bigC*1.28/ch))); let top=null; o.items.forEach((it,i)=>{ const a=q-p.shots[i].at; if(a<0||!it.face||it.day>C.days) return; const [l,tp,c,r]=spot(it.day), nx=p.shots[i+1]?.at??p.end, hold=Math.max(.17,(nx-p.shots[i].at)*.62); if(a<hold){ top=[it,c,r,a]; return; } cover(x,it.face,l,tp,cw,ch); const g=x.createLinearGradient(0,tp,0,tp+96); g.addColorStop(0,'rgb(0 0 0/.5)'); g.addColorStop(1,'rgb(0 0 0/0)'); x.fillStyle=g; x.fillRect(l,tp,cw,96); num(it.day,l+11,tp+12,Z,'#fff'); });
  if(top){ const [it,c,r,a]=top, c0=clamp(c-1,0,7-bigC), r0=clamp(r-1,0,C.rows-bigR), l=C.x+c0*cw, tp=C.y+r0*ch, w=cw*bigC, h=ch*bigR; cover(x,it.face,l,tp,w,h,a<.084?1.08:1); const g=x.createLinearGradient(0,tp,0,tp+260); g.addColorStop(0,'rgb(0 0 0/.42)'); g.addColorStop(1,'rgb(0 0 0/0)'); x.fillStyle=g; x.fillRect(l,tp,w,260); num(it.day,l+24,tp+26,190,'#fff'); }
  film(x,t,H,.16); credit(x,t,o,H-(H>1600?130:22),fg); }

const shot=(p,v)=>i=>i.kind==='video'?v:p;
export const TEMPLATES={
  stamp:{name:'марка', thumb:0.6, max:10, font:'serif', snow:true, pals:[['#8fa3b5','#ffffff'],['#2b2b2b','#ffe9c9'],['#5b0f18','#ffd3da']], draw:stamp, size:bgSize, plan:its=>film1(its,{tail:2.2,min:7,len:shot(1.5,2.6)})},
  tree:{name:'елка', max:9, font:'tall', snow:false, pals:[['#4a5023','#efe5cd','#0e0e0c'],['#e9e7e2','#24211e','#b39a5f'],['#7c1220','#f6d6d9','#0e0b0b'],['#c5d5ea','#14234b','#f04e2b'],['#0f0f0f','#f1eee6','#ff5031'],['#f3b9c8','#3a0c1b','#e2371f']], draw:tree, size:()=>[560,560], plan:its=>sequence(its,{intro:1.9,tail:2.6,len:shot(.5,1.5),play:5})},
  pile:{name:'архив', max:8, font:'type', snow:false, pals:[['#0d0c0b','#efebe0','#2e6fae'],['#8d8d8a','#f2efe7','#ff5031'],['#581019','#f1eadd','#e9b9c2'],['#1d3225','#f0ecdf','#d9c36a'],['#c9bfae','#f7f4ec','#1b1a18']], draw:pile, size:it=>shape(it,900), plan:its=>sequence(its,{intro:2,tail:2.8,len:shot(.75,1.8),play:5})},
  note:{name:'записка', thumb:3.6, max:8, group:'note', hand:true, snow:false, pals:[['#f4ec9a','#1b1a16','sticky'],['#f6c3d0','#2a1219','sticky'],['#bcd6ee','#131d33','sticky'],['#cfe0a6','#1c2410','sticky'],['#f6f4ec','#1d2f6b','grid'],['#f4f1e6','#1a1917','lines']], draw:note, size:bgSize, plan:(its,o)=>film1(its,{tail:1.2,min:Math.max(6,(o.anim?script(noteSet(o)).total+.35:2)+2.4),len:shot(1.7,3)})},
  phone:{name:'заметка', thumb:2, max:8, group:'note', hand:false, snow:false, pals:[['#ffffff','#111111'],['#1c1c1e','#ffffff'],['#fdf7dc','#1a1710']], draw:phone, size:bgSize, plan:(its,o)=>{ const k=keys(typed(o.title,748).map(r=>r.s).join('\n')); return film1(its,{tail:1.2,min:Math.max(6,(o.anim?k[k.length-1]+.5:2)+2.2),len:shot(1.7,3)}); }},
  envelope:{name:'конверт', max:8, font:'serif', snow:false, pals:[['#a7888b','#d9c7c8','#e7a9b4','#2b2022'],['#7f93a8','#cdd9e4','#ff5031','#16202c'],['#5c6a52','#b9c2a6','#efe3c0','#1b2117'],['#8e1b2a','#c9515a','#f6e6d6','#2b070c'],['#b9b6b0','#e4e2dd','#1a1a1a','#1a1a1a']], draw:envelope, size:it=>shape(it,760), plan:its=>sequence(its,{intro:1.6,tail:2.6,len:shot(.7,1.8),play:5})},
  around:{name:'вокруг', max:8, font:'type', snow:false, pals:[['#a3a3a1','#141312'],['#e8e5de','#171614'],['#c8b9a4','#1c1712'],['#9fb0c4','#101a2a'],['#b43a33','#170504']], draw:around, size:it=>shape(it,1000), plan:its=>sequence(its,{tail:2.6,len:shot(.85,2),play:5})},
  calendar:{name:'календарь', max:31, group:'month', font:'tall', snow:false, pals:[['#eceae4','#141312','#ff5031'],['#0f0f0f','#f1efe9','#ff5031'],['#ff5031','#140a07','#ffffff'],['#c9bdf0','#120e1e','#ffffff'],['#c4d3e6','#0f1a30','#e2431f']], draw:calendar, size:()=>{ const c=cell(); return [600,Math.round(600*(c.ch*Math.round(c.cw*4*1.28/c.ch))/(c.cw*4))]; }, plan:its=>{ const n=its.length; return sequence(its,{intro:1.2,tail:2.4,len:shot(n>8?.5:.75,n>8?1.2:1.8),play:n>14?1.6:4}); }},
};
// кадр снимка: src картинка, видео или canvas; zoom 1..3, px/py от -1 до 1
export function paint(item,tpl,i,src,sw,sh){ const [fw,fh]=TEMPLATES[tpl].size(item,i).map(Math.round), key=tpl+fw+'x'+fh;
  if(item.key!==key){ if(item.face) item.face.width=0; item.face=canvas(fw,fh); item.key=key; }
  if(src&&sw&&sh){ const k=Math.max(fw/sw,fh/sh)*(item.zoom||1), w=fw/k, h=fh/k; item.face.getContext('2d').drawImage(src,(sw-w)/2*(1+(item.px||0)),(sh-h)/2*(1+(item.py||0)),w,h,0,0,fw,fh); } }
// покадровые шаблоны меняются 12 раз в секунду: при сборке файла повторяющийся кадр не перерисовывается (o.last)
export function draw(x,t,o){ if(o.last&&!o.snow&&!TEMPLATES[o.tpl].size.full){ const key=Math.floor(t*12+1e-4); if(key===o.last.key&&!live(o.plan,t).some(i=>o.items[i].kind==='video')) return; o.last.key=key; }
  x.globalAlpha=1; TEMPLATES[o.tpl].draw(x,t,{...o,k:x.canvas.width/W}); if(o.snow) flakes(x,t,SIZES[o.format][1],1.9,.85); }
