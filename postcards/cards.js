// Открытки: слои из дизайна, палитры и отрисовка на canvas. Единица = пункт исходного PDF.
const FONTS = {
  lr:    {name:'простой', only:'sign', fam:'LR Sans Semi', sx:1, track:-.05, k:.86},
  play:  {name:'playfair', fam:'pc-play', sx:1, track:-.07, k:.95},
  playi: {name:'italic', only:'sign', fam:'pc-playi', sx:1, track:-.055, k:.95},
  a24:   {name:'a24', only:'text', fam:'pc-a24', sx:1, track:0, k:.74, low:.45},
  chava: {name:'chava', fam:'pc-chava', sx:.92, track:-.06, k:.74},
  tall:  {name:'LR Sans', fam:'pc-tall', sx:1, track:-.02, k:1},
  roscha:{name:'roscha', only:'text', fam:'pc-roscha', sx:1, track:-.02, k:1.05}
};
const YEAR = /\b20\d\d\b/; // на открытке с дедом морозом год стоит отдельно, маленькой строкой сверху
const RU1 = 'С новым\nгодом\n2027', EN = 'Happy\nNew\nYear';
// a: поворот оттенка холодной части иллюстрации, b: теплой. t: заголовок, s: подпись
const CARDS = [
 {id:'polaroid', name:'фото', w:156, layout:'back', font:'roscha', photo:true,
  text:{ru:[RU1,'С наступающим\nновым годом\n2027'], en:['Happy\nNew Year\n2027']},
  top:{ru:'Дорогая семья,',en:'Dear family,'}, sign:{ru:'Пусть этот год\nбудет самым теплым',en:'Wishing you\na warm and bright year'},
  pal:[['#ffcf99','#351711'],['#ffb4cb','#5a0f2c'],['#b5d0ff','#14265f'],['#bfe0b2','#12352a'],['#d3c2ff','#2f1b60'],['#d3282c','#fff1e2'],['#20336f','#ffe7c4'],['#eee9e1','#1b1b1b']].map(([g,t])=>({g:[g,g],t,s:t}))},
 {id:'ball', name:'шар', drop:52, w:182, layout:'left', maxW:146, font:'play', img:'ball', at:[53.88,-25,218.25,291], tall:[26,66,268,357], hue:270,
  text:{ru:[RU1,'С наступающим\nновым годом\n2027'], en:[EN,'Happy\nNew Year\n2027']},
  sign:{ru:'Тепла, света\nи маленьких чудес',en:'Warmth, light\nand little miracles'},
  pal:[{g:['#20427d','#8ca9d6'],t:'#fff',s:'#22437d',a:0},{g:['#0d4637','#6fb09a'],t:'#fff',s:'#0d4637',a:-100},{g:['#6b1230','#cf7a94'],t:'#fff',s:'#8a1a40',a:92},{g:['#3a2780','#a596e6'],t:'#fff',s:'#4a34a0',a:24},{g:['#d64f08','#ffb984'],t:'#fff',s:'#d64f08',a:0},{g:['#d94a86','#ffbfd6'],t:'#fff',s:'#c93a76',a:78},{g:['#0a0c1a','#3b4674'],t:'#fff',s:'#141a38',a:0},{g:['#eef3ff','#c3d4f7'],t:'#2c4f96',s:'#2c4f96',a:0}]},
 {id:'tree', name:'елка', drop:20, cool:[312,338], w:182, layout:'left', maxW:128, font:'play', img:'tree', at:[-14,-85.33,344,458.67], tall:[-36,-14,408,544], tw:140, hue:292,
  text:{ru:[RU1,'С наступающим\nновым годом\n2027'], en:[EN,'Happy\nNew Year\n2027']},
  sign:{ru:'Пусть загаданное\nобязательно сбудется',en:'May all your\nwishes come true'},
  pal:[{g:['#7e5cbf','#3b2b59'],t:'#fff',s:'#ff5e00',a:0,b:0},{g:['#c4202b','#6e0d18'],t:'#fff',s:'#b01823',a:-138,b:12},{g:['#2a64c4','#12316f'],t:'#fff',s:'#1c4794',a:-32,b:0},{g:['#1a6b50','#0a3427'],t:'#fff',s:'#125240',a:-135,b:-24},{g:['#f286ae','#c63f78'],t:'#fff',s:'#c63f78',a:62,b:-20},{g:['#f36f12','#c24400'],t:'#fff',s:'#d85200',a:0,b:38},{g:['#23222e','#07070b'],t:'#fff',s:'#23222e',a:0,b:0},{g:['#f1ecff','#cdc0f4'],t:'#6a4bb5',s:'#6a4bb5',a:0,b:0}]},
 {id:'gift', name:'подарок', w:182, layout:'full', font:'play', img:'gift', at:[-.25,12,181.5,242], tall:[-14,54,210,280], drop:26, dropTall:14, hue:292,
  text:{ru:['С новым\nгодом 2027','С наступающим\nновым годом\n2027'], en:['Happy\nNew Year','Happy\nNew Year 2027']},
  sign:{ru:'Самого лучшего\nв новом году',en:'All the best\nin the new year'},
  pal:[{g:['#e15300','#ffae7e'],t:'#fff',s:'#ff5e00',a:0,b:0},{g:['#c91f2a','#f58f8a'],t:'#fff',s:'#b81a25',a:-138,b:0},{g:['#1c4aa8','#93b8f0'],t:'#fff',s:'#1c4aa8',a:-28,b:0},{g:['#0c5540','#86c9a9'],t:'#fff',s:'#0c5540',a:82,b:0},{g:['#4732a4','#b1a2f0'],t:'#fff',s:'#4732a4',a:68,b:0},{g:['#e4548e','#ffc6da'],t:'#fff',s:'#d23f7c',a:0,b:0},{g:['#12131f','#4b4a70'],t:'#fff',s:'#2b2a48',a:0,b:0},{g:['#fff6ec','#ffd9b8'],t:'#e15300',s:'#e15300',a:0,b:0}]},
 {id:'goat', name:'козочка', w:182, layout:'full', font:'play', img:'goat', mask:'goat-mask', rope:[362,-270,54.8,488], at:[11,64,160,143.2], tall:[6,101,170,152.2], hue:308, over:true,
  text:{ru:['С новым\nгодом 2027','С наступающим\nновым годом\n2027'], en:['Happy\nNew Year','Happy\nNew Year 2027']},
  sign:{ru:'Легкого пути\nв новый год',en:'A kind year\nand good news'},
  pal:[{g:['#ed4639','#a61f15'],t:'#fff',s:'#a61f15',a:0,b:0},{g:['#3a72dc','#15357f'],t:'#fff',s:'#1f4aa6',a:-14,b:0},{g:['#218060','#0b3b2b'],t:'#fff',s:'#135a42',a:70,b:0},{g:['#6d52cc','#30206f'],t:'#fff',s:'#4c36a0',a:66,b:8},{g:['#f98a2a','#cc4d00'],t:'#fff',s:'#d45500',a:0,b:-34},{g:['#f48db3','#cb4680'],t:'#fff',s:'#cb4680',a:0,b:0},{g:['#26252f','#09090d'],t:'#fff',s:'#26252f',a:0,b:0},{g:['#f3eefe','#d3c6f2'],t:'#d8392e',s:'#d8392e',a:0,b:0}]},
 {id:'santa', name:'дед мороз', w:182, layout:'low', font:'play', img:'santa', under:'santa-bg', at:[-3,-7,190,253.33], tall:[-26,-.2,213,284], hue:345, zone:'hat',
  text:{ru:['С новым годом\n2027','С наступающим\nновым годом\n2027'], en:['Happy New Year','Happy New Year\n2027']},
  sign:{ru:'Волшебства вам\nи исполнения желаний',en:'Magic, joy\nand wishes come true'},
  pal:[{g:['#ffffff','#ffffff'],t:'#7e70c9',s:'#7e70c9',a:0},{g:['#ffd9e4','#ffeef3'],t:'#c12a5c',s:'#c12a5c',a:18},{g:['#cfe0ff','#eef4ff'],t:'#2a55b0',s:'#2a55b0',a:-72},{g:['#cfe8d6','#eff8f1'],t:'#1d6b4c',s:'#1d6b4c',a:-178},{g:['#ffdcb8','#fff3e6'],t:'#d9540a',s:'#d9540a',a:46},{g:['#dcd0ff','#f4f0ff'],t:'#5b3fae',s:'#5b3fae',a:-42},{g:['#ffe58a','#fff7d6'],t:'#c8202b',s:'#c8202b',a:28}]}
];

const Cards = (() => {
  const img = {}, lab = {}, tint = {}, TH = 182*16/9;
  const load = async n => { img[n] ||= await createImageBitmap(await (await fetch(`img/${n}.webp`)).blob()); };
  const canvas = (w,h) => Object.assign(document.createElement('canvas'), {width:Math.round(w), height:Math.round(h)});
  const ready = async (onOne) => {
    const f = [...new Set(Object.values(FONTS).flatMap(f=>[f.fam,f.small||f.fam]))].map(n=>document.fonts.load(`40px "${n}"`,'НaЯ2'));
    await Promise.all([...f, ...['snow','glitter','polaroid','shadow','clip','ball','tree','gift','goat','goat-mask','rope','santa','santa-bg'].map(load)]);
  };

  /* перекраска иллюстраций в OKLab: светотень и зерно остаются, меняется только оттенок */
  const lin = new Float32Array(256).map((_,i)=>(i/=255)<=.04045?i/12.92:((i+.055)/1.055)**2.4);
  const gam = new Uint8ClampedArray(4097).map((_,i)=>{ i/=4096; return 255*(i<=.0031308?i*12.92:1.055*i**(1/2.4)-.055)+.5; });
  const g8 = v => gam[v<=0?0:v>=1?4096:(v*4096+.5)|0];
  const toLab = (r,g,b) => { r=lin[r];g=lin[g];b=lin[b];
    const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b), m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b), s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
    return [.2104542553*l+.793617785*m-.0040720468*s, 1.9779984951*l-2.428592205*m+.4505937099*s, .0259040371*l+.7827717662*m-.808675766*s]; };
  const toRgb = (L,A,B) => { const l=(L+.3963377774*A+.2158037573*B)**3, m=(L-.1055613458*A-.0638541728*B)**3, s=(L-.0894841775*A-1.291485548*B)**3;
    return [g8(4.0767416621*l-3.3077115913*m+.2309699292*s), g8(-1.2684380046*l+2.6097574011*m-.3413193965*s), g8(-.0041960863*l-.7034186147*m+1.707614701*s)]; };
  const hex = c => { c=c.replace('#',''); if(c.length===3)c=[...c].map(x=>x+x).join(''); return [0,2,4].map(i=>parseInt(c.slice(i,i+2),16)); };
  const toHex = c => '#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');
  const lch = c => { const [L,a,b]=toLab(...hex(c)); return [L,Math.hypot(a,b),(Math.atan2(b,a)*180/Math.PI+360)%360]; };
  const fromLch = (L,C,h) => toHex(toRgb(L,C*Math.cos(h*Math.PI/180),C*Math.sin(h*Math.PI/180)));
  const step = (a,b,x) => { x=Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); };

  function analyse(card){
    const i=img[card.img], c=canvas(i.width,i.height), x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(i,0,0);
    let mk; if(card.mask){ const q=canvas(c.width,c.height), z=q.getContext('2d',{willReadFrequently:true}); z.drawImage(img[card.mask],0,0); mk=z.getImageData(0,0,c.width,c.height).data; }
    const d=x.getImageData(0,0,c.width,c.height), n=c.width*c.height, o=new Float32Array(n*4), p=d.data;
    for(let k=0,q=0;k<n;k++,q+=4){ if(!p[q+3]) continue;
      const [L,a,b]=toLab(p[q],p[q+1],p[q+2]), h=(Math.atan2(b,a)*180/Math.PI+360)%360;
      const [c0,c1]=card.cool||[352,372]; let w=step(130,165,h)*(1-step(c0,c1,h<20?h+360:h)); // 1 холодная часть, 0 теплая
      if(card.zone==='hat'){ const X=k%c.width, Y=(k/c.width)|0, edge=Math.min(376, 412-.62*(X-340)+.00078*(X-340)**2); w=(1-step(edge-26,edge,Y))*step(82,92,Math.hypot(X-278,Y-254))*step(300,320,X); } // колпак без помпона и лица
      if(mk) w=1-mk[q]/255; // у козочки сбруя и полозья отделены маской, тело красится целиком
      o[q]=L;o[q+1]=a;o[q+2]=b;o[q+3]=w; }
    return lab[card.img]={d,o,c,x};
  }
  function tinted(card,a,b){
    a=Math.round(a||0); b=Math.round(b||0); if(!a&&!b) return img[card.img];
    const key=card.img+a+'/'+b, was=tint[card.img]; if(was&&was.key===key) return was.c;
    const {o,d}=lab[card.img]||analyse(card), out=was?was.c:canvas(d.width,d.height), r=out.getContext('2d'), z=new ImageData(new Uint8ClampedArray(d.data),d.width,d.height), p=z.data, R=Math.PI/180;
    const ca=Math.cos(a*R),sa=Math.sin(a*R),cb=Math.cos(b*R),sb=Math.sin(b*R), hat=card.zone==='hat', body=!!card.mask, soft=Math.min(1,Math.abs(a)/40), base=card.hue*R;
    for(let q=0;q<p.length;q+=4){ if(!p[q+3]) continue; const w=o[q+3], v=1-w, A=o[q+1], B=o[q+2];
      if(body&&w>0&&a){ // розовые рефлексы на теле подтягиваются к новому оттенку, поэтому нет пятен
        const C=Math.hypot(A,B), h0=Math.atan2(B,A); let e=h0-base; e=Math.atan2(Math.sin(e),Math.cos(e)); const h1=base+a*R+e*(1-.8*soft); const X=C*Math.cos(h1), Y=C*Math.sin(h1), m=toRgb(o[q],w*X+v*(A*cb-B*sb),w*Y+v*(A*sb+B*cb)); p[q]=m[0];p[q+1]=m[1];p[q+2]=m[2]; continue; }
      const x=w*(A*ca-B*sa)+v*(hat?A:A*cb-B*sb), y=w*(A*sa+B*ca)+v*(hat?B:A*sb+B*cb), t=toRgb(o[q],x,y); p[q]=t[0];p[q+1]=t[1];p[q+2]=t[2]; }
    r.putImageData(z,0,0); tint[card.img]={key,c:out}; return out;
  }

  /* строка текста: ширина и рисование с трекингом. cap: высота заглавной буквы */
  const probe = canvas(4,4).getContext('2d'), capOf = {};
  const fam = f => `"${f.fam}","LR Sans Semi"`;
  const capRatio = (f,small) => { const k=fam(f,small); if(!capOf[k]){ probe.font=`200px ${k}`; const v=probe.measureText('Н').actualBoundingBoxAscent/200; if(!v) return .7; capOf[k]=v; } return capOf[k]; };
  function line(ctx,str,f,size,x,y,align,mode,small){
    ctx.save(); ctx.translate(x,y); const sx=f.sx; ctx.scale(sx*size/100,size/100); ctx.font=`100px ${fam(f,small)}`; ctx.textBaseline='alphabetic';
    const tr=f.track*100, chars=f.track?[...str]:[str];
    const w=ctx.measureText(str).width+tr*([...str].length-1)*(f.track?1:0); let ox=align==='center'?-w/2:0;
    if(mode){ let pre=''; for(const ch of chars){ pre+=ch; const px=ox+ctx.measureText(pre).width-ctx.measureText(ch).width+(chars.length>1?tr*([...pre].length-1):0); mode(ch,px); } }
    ctx.restore(); return w*sx*size/100;
  }
  const width = (s,f,size,small) => line(probe,s,f,size,0,0,'left',null,small);

  // отверстие внутри буквы (просвет): центр в долях высоты заглавной, чтобы вывести из него веревочку
  const holes={};
  function hole(f,ch){ const key=f.fam+ch; if(holes[key]!==undefined) return holes[key];
    const c=canvas(300,300), x=c.getContext('2d',{willReadFrequently:true}); x.font=`200px ${fam(f)}`; x.fillText(ch,40,230); const d=x.getImageData(0,0,300,300).data, seen=new Uint8Array(90000); let best=null;
    for(let s0=0;s0<90000;s0++){ if(seen[s0]||d[s0*4+3]>90) continue; const st=[s0]; seen[s0]=1; let n=0,sx=0,sy=0,cols={}; while(st.length){ const i=st.pop(), X=i%300, Y=(i/300)|0; n++;sx+=X;sy+=Y; cols[X]=Math.min(cols[X]??300,Y); for(const [q,ok] of [[i-1,X>0],[i+1,X<299],[i-300,Y>0],[i+300,Y<299]]) if(ok&&!seen[q]&&d[q*4+3]<=90){ seen[q]=1; st.push(q); } }
      if(s0>0&&n>60&&(!best||sy/n<best.y)) best={x:sx/n,y:sy/n,top:cols[Math.round(sx/n)]??sy/n}; } // верхний просвет
    return holes[key]=best?{x:(best.x-40)/200,y:(best.y-230)/200,top:(best.top-230)/200}:null; }
  // возвращает точку, откуда выходит веревочка
  function headline(ctx,card,s,color,T,dry){
    const f=FONTS[s.font], low=card.layout==='low', full=card.layout==='full', raw=(low?s.text.replace(YEAR,''):s.text).split('\n').map(t=>t.trim()).filter(Boolean); if(!raw.length) return dry?0:[];
    const same = t => raw.join('\n').toLowerCase()===t.toLowerCase();
    ctx.fillStyle=color;
    // английская надпись ровно как в дизайне, если текст и шрифт не меняли
    if(s.font===card.font&&!T){
      const L=card.layout==='left'&&same(EN)?'hny3':full&&same('Happy\nNew Year')?'hny2':0;
      if(L){ ctx.fill(new Path2D(LETTERING[L])); return; }
    }
    const rows=raw.map(t=>f.low?t:t.toUpperCase()), gap=.115, R=capRatio(f), num=rows.map(t=>/^\d+$/.test(t)&&rows.length>1);
    const box = T&&card.layout==='left'?[card.tw||150,40,150]:{left:[card.maxW,30.6,99],full:[166,38.6,68],low:[162,40,78],back:[139,46,118]}[card.layout];
    // ширина считается по самим буквам, без пустоты по краям, поэтому отступы слева и справа равны
    const sp=rows.map(t=>{ probe.font=`100px ${fam(f)}`; const c=[...t], A=probe.measureText(c[0]), Z=probe.measureText(c.at(-1)), k=f.sx/R/100, l=-A.actualBoundingBoxLeft*k; return {l, w:width(t,f,1/R)-l-(Z.width-Z.actualBoundingBoxRight)*k}; }), w1=sp.map(o=>o.w);
    let caps=w1.map(w=>Math.min(box[1],box[0]/w));
    // строчные шрифты: расстояние считается по самим буквам, чтобы строки стояли плотно, но не задевали друг друга
    const ink=rows.map(t=>{ if(!f.low) return [1,0]; probe.font=`100px ${fam(f)}`; const m=probe.measureText(t); return [m.actualBoundingBoxAscent/100/R,m.actualBoundingBoxDescent/100/R]; });
    const pitch=i=>f.low?caps[i-1]*ink[i-1][1]*(num[i]?.12:f.low)+caps[i]*ink[i][0]+1.5:caps[i]+caps[i-1]*gap, sum=()=>caps.reduce((a,c,i)=>a+(i?pitch(i):c*ink[0][0]),0);
    if(!num.some(Boolean)) { const k=Math.min(1,box[2]/sum()); caps=caps.map(c=>c*k); }
    // все строки одной ширины: год всегда, остальные, если строка не станет слишком высокой
    const wide=Math.max(...caps.map((c,i)=>num[i]?0:c*w1[i])); caps=caps.map((c,i)=>num[i]&&wide?wide/w1[i]:Math.min(wide/w1[i],c*1.9));
    const lim=low?(T?72:50):card.layout==='back'?135:full&&num.some(Boolean)?(T?112:98):1e3, S0=sum(); if(S0>lim) caps=caps.map(c=>c*lim/S0);
    const total=sum(); if(dry) return total;
    let y = card.layout==='back' ? (T?113:119)-total/2 : low ? (T?TH-46:230)-total : T?42:10.2; const spots=[], left=card.layout==='left';
    caps.forEach((c,i)=>{ y+=i?pitch(i):c*ink[0][0]; const size=c/R, at=(left?(T?14:10):card.w/2-c*w1[i]/2)-sp[i].l*c, h=card.rope&&!i; if(num[i]&&i&&/\S\s+\S/.test(rows[i-1])) spots.year=y-c;
      line(ctx,rows[i],f,size,at,y,'left',(ch,px)=>{ ctx.fillText(ch,px,0); if(h) [...ch].forEach((q,n,all)=>{ const o=/\S/.test(q)&&hole(f,q), pre=n?ctx.measureText(all.slice(0,n+1).join('')).width-ctx.measureText(q).width:0; if(o) spots.push([at+((px+pre)/100+o.x)*size*f.sx,y+o.y*size,y+o.top*size,/В/i.test(q)]); }); }); });
    return spots;
  }
  const BEAD=250; let ropeMid; const ropeX = v => { if(!ropeMid){ const c=canvas(32,285), x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(img.rope,0,0,32,285); const d=x.getImageData(0,0,32,285).data; ropeMid=[]; for(let r=0;r<285;r++){ let a=0,m=0; for(let i=0;i<32;i++){ const q=d[(r*32+i)*4+3]; a+=q; m+=q*i; } ropeMid[r]=a>200?m/a+.5:ropeMid[r-1]; } } return ropeMid[Math.max(0,Math.min(284,Math.round(v*285)))]??16; };
  function rope(ctx,card,at,spots=[],T){ const [X,Y,w0,h0]=card.rope, k=at[2]/768, w=T?12:11.4, x=at[0]+(X+w0/2)*k-w/2, end=at[1]+(Y+h0)*k, y0=at[1]+Y*k;
    // сначала буква «В», если до нее не дотянуться, то ближайшая буква с просветом
    const near=(spots||[]).map(q=>{ const y=Math.min(y0,q[2]-2); return {q,y,dx:q[0]-x-ropeX((q[1]-y)/(end-y))/32*w}; }).filter(o=>Math.abs(o.dx)<=20&&(T||o.q[1]<60)).sort((a,b)=>b.q[3]-a.q[3]||Math.abs(a.dx)-Math.abs(b.dx))[0], y=near?near.y:y0;
    // тянется только веревочка, бусина всегда круглая
    const I=img.rope, B=BEAD, b=(I.height-B)*w/I.width; ctx.save(); if(near){ ctx.beginPath(); ctx.rect(0,near.q[2],card.w,TH); ctx.clip(); }
    const X0=x+(near?near.dx:0); ctx.drawImage(I,0,0,I.width,B,X0,y,w,end-b-y); ctx.drawImage(I,0,B,I.width,I.height-B,X0,end-b,w,b); ctx.restore(); }
  function sticker(ctx,card,s,color,T,over){
    const f=FONTS[s.signFont], rows=s.sign.split('\n').map(t=>t.trim()).filter(Boolean); if(!rows.length) return 0;
    let size=8*f.k*.708/capRatio(f,1)*(f.low?1.1:1); const wide=Math.max(...rows.map(t=>width(t,f,size,1))); if(wide>158) size*=158/wide;
    const lead=size*(f.sl||(f.low?.92:.84)), c=card.layout!=='left', x=c?91:T?14:10, y0=(over?over-6:T?TH-46:230)-(rows.length-1)*lead; if(over===0) return size+(rows.length-1)*lead+6;
    for(const pass of [0,1]) rows.forEach((t,i)=>line(ctx,t,f,size,x,y0+i*lead,c?'center':'left',(ch,px)=>{
      if(!pass){ ctx.strokeStyle='#fff'; ctx.lineJoin=ctx.lineCap='round'; ctx.lineWidth=400/size; ctx.strokeText(ch,px,0); } else { ctx.fillStyle=color; ctx.fillText(ch,px,0); } },1));
  }
  function note(ctx,str,s,color,y,up){
    const f=FONTS[s.signFont], rows=str.split('\n').map(t=>t.trim()).filter(Boolean); if(!rows.length) return;
    let size=6*f.k*.75/capRatio(f,1)*.95*(f.low?1.25:1); const wide=Math.max(...rows.map(t=>width(t,f,size,1))); if(wide>132) size*=132/wide;
    const lead=size*(f.sl||(f.low?.92:.86)); rows.forEach((t,i)=>line(ctx,t,f,size,78,up?y-(rows.length-1-i)*lead:y+i*lead,'center',(ch,px)=>{ ctx.fillStyle=color; ctx.fillText(ch,px,0); },1));
  }

  const PM=[65.7,-8.71,10.19,76.79,41.17,86.64], WIN=[70,61,432,442]; // рамка полароида и окно под фото в ее пикселях
  let blank;
  const blankPhoto = () => { if(blank) return blank; const c=canvas(864,884), x=c.getContext('2d',{willReadFrequently:true}), g=x.createLinearGradient(0,0,0,884); g.addColorStop(0,'#6f6f6f'); g.addColorStop(1,'#c9c9c9'); x.fillStyle=g; x.fillRect(0,0,864,884); x.imageSmoothingQuality='high'; x.drawImage(img.goat,-40,70,1000,895); return blank=grey(c); };
  const grey = c => { const o=canvas(c.width,c.height), x=o.getContext('2d',{willReadFrequently:true}); x.drawImage(c,0,0); const d=x.getImageData(0,0,o.width,o.height), p=d.data; for(let i=0;i<p.length;i+=4) p[i]=p[i+1]=p[i+2]=.3*p[i]+.59*p[i+1]+.11*p[i+2]; x.putImageData(d,0,0); return o; };
  // где стоит фото внутри окна; сдвиг ограничен, чтобы не было пустых краев
  function place(s,src){ const k=Math.max(WIN[2]/src.width,WIN[3]/src.height)*s.zoom/100, w=src.width*k, h=src.height*k, mx=(w-WIN[2])/2, my=(h-WIN[3])/2; s.px=Math.max(-mx,Math.min(mx,s.px)); s.py=Math.max(-my,Math.min(my,s.py)); return [WIN[0]-mx+s.px, WIN[1]-my+s.py, w, h]; }

  // полароид с фото: в сторис крупнее и ниже
  const small = (s,T) => !T&&s.text===CARDS[0].text.en[0]; // английская надпись: фото меньше и по центру
  const shot = (T,en) => { if(en) return [.8,78-79*.8,119-125*.8]; const k=T?1.24:1, x=78*(1-k), y=(T?197:129)-129*k; return [k,x,y]; };
  // T: сторис 9:16. своя раскладка, важное не попадает под кнопки инстаграма сверху и снизу
  function draw(ctx,card,s,photo,T){
    const W=card.w, H=T?W*16/9:242, p=palette(card,s); ctx.save(); ctx.beginPath(); ctx.rect(0,0,W,H); ctx.clip(); ctx.imageSmoothingEnabled=true; ctx.imageSmoothingQuality='high';
    const cover=(im,w,h)=>{ const k=T?H/h:1; ctx.drawImage(im,(W-w*k)/2,0,w*k,h*k); };
    if(card.photo){
      ctx.fillStyle=p.g[0]; ctx.fillRect(0,0,W,H); ctx.globalCompositeOperation='overlay'; cover(img.glitter,156.51,242); ctx.globalCompositeOperation='source-over';
      note(ctx,s.top,s,p.t,T?38:19); note(ctx,s.sign,s,p.t,T?H-27:228,1); const year=headline(ctx,card,s,p.t,T)?.year;
      // над годом строка из двух слов: фото опускается на цифры, чтобы слова читались целиком
      const en=small(s,T), [k,ox,oy0]=shot(T,en), oy=year&&!T&&!en?Math.max(0,Math.min(46,year+13-78)):oy0; ctx.save(); ctx.translate(ox,oy); ctx.scale(k,k); ctx.drawImage(img.shadow,33.1,67.33,90.77,104.3);
      ctx.save(); ctx.transform(PM[0]/563,PM[1]/563,PM[2]/658,PM[3]/658,PM[4],PM[5]); ctx.drawImage(img.polaroid,0,0);
      ctx.beginPath(); ctx.rect(...WIN); ctx.clip(); const src=photo?(s.bw?photo.grey:photo.color):blankPhoto(), keep=photo?s:{zoom:100,px:0,py:0}; ctx.drawImage(src,...place(keep,src)); ctx.restore();
      ctx.save(); ctx.transform(21.16/368,-.82/368,.82/368,21.16/368,41.95,81.51); ctx.globalAlpha=.8; ctx.drawImage(img.clip,0,0); ctx.restore(); ctx.restore();
      ctx.fillStyle=p.t; for(const [y,d] of [[0,T?-20:0],[121,H-242]]){ ctx.save(); ctx.translate(0,d); ctx.beginPath(); ctx.rect(0,y,W,121); ctx.clip(); ctx.fill(new Path2D(LETTERING.burst)); ctx.restore(); }
      if(s.frame) border(ctx,W,p.t,H); if(s.snow) cover(img.snow,182,242);
    } else {
      const g=ctx.createLinearGradient(0,0,0,H), low=card.layout==='low'; g.addColorStop(0,p.g[0]); g.addColorStop(1,p.g[1]);
      if(card.under){ ctx.fillStyle='#fff'; ctx.fillRect(0,0,W,H); ctx.drawImage(img[card.under],...(T?card.tall:card.at)); ctx.globalCompositeOperation='multiply'; ctx.fillStyle=g; ctx.fillRect(0,0,W,H); ctx.globalCompositeOperation='source-over'; }
      else { ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
      const L=s.text.trim().split('\n'), digits=L.some(t=>/^\s*\d+\s*$/.test(t)), year=L.length>2&&(digits||s.font!==card.font), ill=tinted(card,p.a,p.b), at=[...(T?card.tall:card.at)]; if(year) at[1]+=(T?card.dropTall:card.drop)||0;
      const hook=low||headline(ctx,card,s,p.t,T); if(card.over) sticker(ctx,card,s,p.s,T);
      // под крупный год иллюстрация немного опускается, ленточка шара при этом дотягивается до верха
      const [X,Y,W1,H1]=at; ctx.drawImage(ill,X,Y,W1,H1); if(Y>0&&card.id==='ball') ctx.drawImage(ill,0,0,768,8,X,0,W1,Y+1);
      if(low){ const top=(T?TH-46:230)-headline(ctx,card,s,p.s,T,true), up=top-sticker(ctx,card,s,p.s,T,0), f=ctx.createLinearGradient(0,up-14,0,top+4); f.addColorStop(0,'rgba(255,255,255,0)'); f.addColorStop(1,'#fff'); ctx.fillStyle=f; ctx.fillRect(0,up-14,W,H); headline(ctx,card,s,p.s,T); sticker(ctx,card,s,p.s,T,top);
        const y=s.text.match(YEAR), F=FONTS[s.font]; if(y){ ctx.fillStyle=p.y||p.t; line(ctx,y[0],F,12/capRatio(F),T?14:10,T?41:22,'left',(ch,px)=>ctx.fillText(ch,px,0)); } }
      if(card.rope) rope(ctx,card,at,hook,T); if(!card.over&&!low) sticker(ctx,card,s,p.s,T);
      if(s.frame) border(ctx,W,'#fff',H); if(s.snow) cover(img.snow,182,242);
    }
    ctx.restore();
  }
  const border = (ctx,W,c,H) => { ctx.strokeStyle=c; ctx.lineWidth=8; ctx.lineJoin='miter'; ctx.strokeRect(0,0,W,H); };

  /* свой цвет: фон, текст и оттенок иллюстрации подбираются к нему сами */
  function palette(card,s){
    let p=card.pal[s.pal]||card.pal[0];
    if(s.pal===-1){ const [L,C0,h]=lch(s.color), C=C0<.03?0:C0, light=L>.76, near=(a,b)=>Math.abs((a-b+540)%360-180);
      // шар и колпак идут в тон фону, остальные иллюстрации остаются сиреневыми и розовеют только на сиреневом
      const a=!C?0:card.img==='ball'?(h>15&&h<115?0:h-card.hue):card.under?h-card.hue:near(h,card.hue)<32?66:0;
      if(card.photo){ const t=L>.6?fromLch(.27,Math.min(.09,C),h):fromLch(.95,C?.03:0,h); p={g:[s.color,s.color],t,s:t}; }
      else if(card.under) { const t=L>.62?fromLch(.42,C&&Math.max(.09,Math.min(.17,C)),h):'#fff'; p={y:L>.62&&L<.8?fromLch(.26,Math.min(C,.09),h):0, g:[s.color,fromLch(Math.min(.97,L+.08),C*.5,h)],t,s:L>.62?t:s.color,a}; }
      else { const t=light?fromLch(.42,C&&Math.max(.08,C),h):'#fff'; p={g:[s.color,fromLch(light?L-.1:Math.min(.86,L+.17),C*.85,h)],t,s:light?t:s.color,a,b:0}; } }
    return s.hue==null?p:{...p,a:s.hue-card.hue};
  }
  const toned = (card,h) => fromLch(.66,.15,h);
  return {ready,draw,grey,canvas,palette,place,toned,WIN,PM,shot,small};
})();
