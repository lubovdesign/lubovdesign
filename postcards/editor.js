{
const $ = id => document.getElementById(id), KEY='postcards-2027-4';
const fresh = (c,l) => ({text:c.text[l][0], top:c.top?c.top[l]:'', sign:c.sign[l], font:c.font, signFont:'lr', pal:0, color:c.pal[0].g[0], hue:null, snow:!c.photo, frame:true, zoom:100, px:0, py:0, bw:true});
let S={lang:'ru', on:'polaroid', format:'card', st:{}}, photo=null, loaded=false, tab='', dl=null;
try{ const o=JSON.parse(localStorage.getItem(KEY)); if(o&&o.st) S={...S,...o}; }catch{}
for(const c of CARDS) S.st[c.id]={...fresh(c,S.lang),...S.st[c.id]};
if(S.st.polaroid.text==='Happy\nNew\nYear') S.st.polaroid.text=CARDS[0].text.en[0]; // этого варианта на открытке с фото больше нет
const card = () => CARDS.find(c=>c.id===S.on)||CARDS[0], st = () => S.st[card().id];
const thumbs={}, view=$('view'), stage=$('stage');
const dlReady=window.claude?.use?.('downloads').then(d=>dl=d).catch(()=>{}); // только для просмотра внутри claude, на сайте не используется

const el = (t,p={},...k) => { const e=Object.assign(document.createElement(t),p); e.append(...k); return e; };
let sayT; const say = t => { $('say').textContent=t; $('say').classList.add('on'); clearTimeout(sayT); sayT=setTimeout(()=>$('say').classList.remove('on'),3200); };

/* отрисовка */
let raf=0, thumbT; const dirty = () => { if(!raf) raf=requestAnimationFrame(()=>{ raf=0; render(); }); clearTimeout(thumbT); thumbT=setTimeout(()=>{ thumb(card()); keep(); },220); };
const keep = () => { try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch{} };
function paint(cv,c,w,h,tall){ w=Math.round(w);h=Math.round(h); if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;} const x=cv.getContext('2d'); x.setTransform(w/c.w,0,0,tall?w/c.w:h/242,0,0); Cards.draw(x,c,S.st[c.id],photo,tall); }
function render(){ if(!loaded) return; const c=card(), cs=getComputedStyle(stage), W=stage.clientWidth-2*parseFloat(cs.paddingLeft), H=stage.clientHeight-2*parseFloat(cs.paddingTop);
  const story=S.format==='story', w=story?1080:c.w, h=story?1920:242, k=Math.max(.05,Math.min(W/w,H/h)), d=Math.min(2,devicePixelRatio||1); view.style.width=w*k+'px'; view.style.height=h*k+'px';
  paint(view,c,w*k*d,h*k*d,story); }
const thumb = c => loaded&&paint(thumbs[c.id],c,c.w*1.3,242*1.3);
new ResizeObserver(dirty).observe(stage);

/* панель */
const press = (box,v) => { for(const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed',b.dataset.v===String(v)); };
const choose = (id,fn) => $(id).addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) fn(b.dataset.v); });
for(const id of ['font','signFont']){ $(id).append(...Object.entries(FONTS).filter(([,f])=>!f.only||f.only===(id==='font'?'text':'sign')).map(([k,f])=>{ const b=el('b',{textContent:'Год'}); b.style.fontFamily=`"${f.fam}"`; const u=el('button',{},b,f.name); u.dataset.v=k; return u; })); choose(id,v=>{ all(id,v); sync(); others(); }); }
$('rail').append(...CARDS.map(c=>{ const cv=thumbs[c.id]=Cards.canvas(c.w,242), b=el('button',{ariaLabel:'Открытка: '+c.name},cv); b.dataset.v=c.id; return b; }));
choose('rail',v=>{ S.on=v; sync(); });
$('tabs').append(...[...document.querySelectorAll('.sec')].map(s=>{ const b=el('button',{textContent:s.dataset.name}); b.dataset.v=s.id; b.setAttribute('role','tab'); return b; }));
choose('tabs',v=>{ tab=v; sync(); $('panel').scrollTop=0; });
// выбранная настройка сразу действует на все открытки
const all = (k,v) => { for(const c of CARDS) S.st[c.id][k]=v; };
const flat = t => t.replace(/\n/g,' ');
let hsv=[0,0,0]; const hex = ([h,s,v]) => '#'+[5,3,1].map(n=>{ const k=(n+h/60)%6; return Math.round(255*(v-v*s*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0'); }).join('');
function mark(c){ c=c.toLowerCase(); if(hex(hsv)!==c){ const [r,g,b]=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255), m=Math.max(r,g,b), d=m-Math.min(r,g,b); hsv=[d?((m===r?(g-b)/d:m===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360:hsv[0],m?d/m:0,m]; }
  $('dot').style.background=$('at').style.background=c; $('sv').style.setProperty('--h',`hsl(${hsv[0]} 100% 50%)`); $('at').style.left=hsv[1]*100+'%'; $('at').style.top=(1-hsv[2])*100+'%'; $('spec').value=hsv[0]; }
function sync(){ const c=card(), s=st();
  if(!c.photo&&tab==='s-photo'||!tab) tab=c.photo?'s-photo':'s-text';
  for(const x of document.querySelectorAll('.sec')){ x.classList.toggle('on',x.id===tab); x.hidden=x.id==='s-photo'&&!c.photo; }
  for(const b of $('tabs').children){ b.setAttribute('aria-selected',b.dataset.v===tab); b.hidden=b.dataset.v==='s-photo'&&!c.photo; }
  press($('rail'),c.id); press($('lang'),S.lang); press($('font'),s.font); press($('signFont'),s.signFont); press($('bw'),s.bw?1:''); press($('format'),S.format);
  $('says').replaceChildren(...c.text[S.lang].map((t,i)=>{ const b=el('button',{textContent:flat(t).toLowerCase()}); b.dataset.v=i; b.setAttribute('aria-pressed',s.text===t); return b; }));
  for(const [id,v] of [['text',s.text],['sign',s.sign],['topline',s.top],['zoom',s.zoom]]) if($(id).value!==String(v)) $(id).value=v;
  $('l-top').hidden=!c.photo; $('l-sign').textContent=c.photo?'снизу':'ваши слова';
  $('pal').replaceChildren(...c.pal.map((p,i)=>{ const b=el('button',{ariaLabel:'Сочетание '+(i+1)}), d=el('i'); b.style.background=`linear-gradient(${p.g[0]},${p.g[1]})`; d.style.background=c.photo?p.t:Cards.toned(c,c.hue+(p.a||0)); b.append(d); b.dataset.v=i; b.setAttribute('aria-pressed',s.pal===i&&s.hue==null); return b; }));
  $('own').classList.toggle('on',s.pal===-1); mark(s.pal===-1?s.color:c.pal[s.pal].g[0]);
  $('l-hue').hidden=!!c.photo; $('hue-name').textContent=c.zone?'колпак':'рисунок'; $('hue').value=s.hue??Math.round((c.hue+(Cards.palette(c,s).a||0)+720)%360);
  $('snow').setAttribute('aria-pressed',s.snow); $('frame').setAttribute('aria-pressed',s.frame);
  $('loupe').hidden=!loaded; $('add').hidden=!loaded||!c.photo||!!photo; $('tune').hidden=!photo; $('pick').textContent=photo?'заменить фото':'выбрать фото';
  $('p-hint').textContent=(photo?'двигайте фото прямо на открытке. оно':'фото')+' остается на вашем устройстве и никуда не отправляется';
  view.classList.toggle('grab',!!c.photo&&!!photo); dirty();
}
// надпись и свои слова в подписи общие для всех открыток, переносы строк у каждой свои
const share = () => { const t=st().text, k=flat(t).trim().toLowerCase(), ready=card().text[S.lang].includes(t); for(const c of CARDS) if(c!==card()) S.st[c.id].text=c.text[S.lang].find(x=>flat(x).toLowerCase()===k)??(ready&&c.text[S.lang].length===1?c.text[S.lang][0]:t); };
const shareSign = () => { const t=st().sign, own=t!==card().sign[S.lang]; for(const c of CARDS) if(c!==card()) S.st[c.id].sign=own?t:c.sign[S.lang]; };
let allT; const others = () => { clearTimeout(allT); allT=setTimeout(()=>CARDS.forEach(thumb),260); };
choose('says',v=>{ st().text=card().text[S.lang][v]; share(); sync(); others(); });
// язык меняет все открытки, но не трогает то, что человек написал сам
choose('lang',v=>{ const was=S.lang; if(v===was) return; S.lang=v; for(const c of CARDS){ const s=S.st[c.id], i=c.text[was].indexOf(s.text); if(i>=0) s.text=c.text[v][i]??c.text[v][0]; if(s.sign===c.sign[was]) s.sign=c.sign[v]; if(c.top&&s.top===c.top[was]) s.top=c.top[v]; } share(); sync(); others(); });
choose('bw',v=>{ st().bw=!!v; sync(); }); choose('format',v=>{ S.format=v; sync(); });
choose('pal',v=>{ Object.assign(st(),{pal:+v,hue:null}); sync(); });
/* свой цвет: квадрат (насыщенность и светлота) и полоса спектра, одинаково на компьютере и телефоне */
$('own').addEventListener('click',()=>{ const o=$('mix').hidden; $('mix').hidden=!o; $('own').setAttribute('aria-expanded',o); if(o) $('mix').scrollIntoView({block:'nearest',behavior:'smooth'}); });
const setHsv = () => { const c=hex(hsv); Object.assign(st(),{pal:-1,color:c,hue:null}); sync(); };
const pickAt = e => { const r=$('sv').getBoundingClientRect(); hsv[1]=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)); hsv[2]=1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height)); setHsv(); };
$('sv').addEventListener('pointerdown',e=>{ $('sv').setPointerCapture(e.pointerId); pickAt(e); }); $('sv').addEventListener('pointermove',e=>{ if($('sv').hasPointerCapture(e.pointerId)) pickAt(e); });
$('sv').addEventListener('keydown',e=>{ const d={ArrowLeft:[1,-.03],ArrowRight:[1,.03],ArrowUp:[2,.03],ArrowDown:[2,-.03]}[e.key]; if(!d) return; e.preventDefault(); hsv[d[0]]=Math.max(0,Math.min(1,hsv[d[0]]+d[1])); setHsv(); });
$('spec').addEventListener('input',e=>{ hsv[0]=+e.target.value; if(hsv[1]<.05) hsv[1]=.7; if(hsv[2]<.1) hsv[2]=.7; setHsv(); });
$('hue').addEventListener('input',e=>{ st().hue=+e.target.value; dirty(); }); $('hue').addEventListener('change',sync);
$('text').addEventListener('input',e=>{ st().text=e.target.value; share(); sync(); others(); }); $('sign').addEventListener('input',e=>{ st().sign=e.target.value; shareSign(); dirty(); others(); }); $('topline').addEventListener('input',e=>{ st().top=e.target.value; dirty(); });
for(const id of ['zoom']) $(id).addEventListener('input',e=>{ st()[id]=+e.target.value; dirty(); });
for(const id of ['snow','frame']) $(id).addEventListener('click',()=>{ all(id,!st()[id]); sync(); others(); });
$('reset').addEventListener('click',()=>{ S.st[card().id]=fresh(card(),S.lang); share(); shareSign(); sync(); others(); });

/* фото */
const open = () => $('file').click(); $('pick').addEventListener('click',open); $('add').addEventListener('click',open);
async function take(file){ if(!file) return; if(!/^image\//.test(file.type)&&!/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name||'')) return say('это не фото. подойдет jpg или png');
  try{ let b; try{ b=await createImageBitmap(file); }catch{ b=new Image(); b.src=URL.createObjectURL(file); await b.decode(); }
    const w=b.naturalWidth||b.width, h=b.naturalHeight||b.height, k=Math.min(1,1800/Math.max(w,h)), c=Cards.canvas(w*k,h*k), x=c.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(b,0,0,c.width,c.height); if(b.src) URL.revokeObjectURL(b.src);
    photo={color:c,grey:Cards.grey(c)}; S.on='polaroid'; tab='s-photo'; Object.assign(st(),{zoom:100,px:0,py:0}); sync();
  }catch{ say('не получилось открыть это фото. сохраните его как jpg и попробуйте еще раз'); } }
$('file').addEventListener('change',e=>{ take(e.target.files[0]); e.target.value=''; });
stage.addEventListener('dragover',e=>{ e.preventDefault(); stage.classList.add('over'); }); stage.addEventListener('dragleave',()=>stage.classList.remove('over'));
stage.addEventListener('drop',e=>{ e.preventDefault(); stage.classList.remove('over'); take(e.dataTransfer.files[0]); });
addEventListener('paste',e=>{ const f=[...e.clipboardData?.files||[]].find(f=>/^image\//.test(f.type)); if(f) take(f); });
const pts=new Map(); let pinch=0;
const moving = () => card().photo&&photo;
let from=[0,0], moved=false; view.addEventListener('click',()=>{ if(!moved) look(); });
view.addEventListener('pointerdown',e=>{ if(e.isPrimary){ from=[e.clientX,e.clientY]; moved=false; } else moved=true; if(!moving()) return; view.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]); pinch=0; });
view.addEventListener('pointermove',e=>{ if(Math.hypot(e.clientX-from[0],e.clientY-from[1])>6&&e.buttons) moved=true; const a=pts.get(e.pointerId); if(!a||!moving()||!moved) return; const s=st();
  if(pts.size===2){ pts.set(e.pointerId,[e.clientX,e.clientY]); const [p,q]=[...pts.values()], d=Math.hypot(p[0]-q[0],p[1]-q[1]); if(pinch) s.zoom=Math.max(100,Math.min(300,s.zoom*d/pinch)); pinch=d; $('zoom').value=s.zoom; }
  else { const T=S.format==='story', k=card().w/view.clientWidth/Cards.shot(T,Cards.small(s,T))[0], dx=(e.clientX-a[0])*k, dy=(e.clientY-a[1])*k, M=Cards.PM, A=M[0]/563,B=M[1]/563,C=M[2]/658,D=M[3]/658, z=A*D-B*C; s.px+=(D*dx-C*dy)/z; s.py+=(A*dy-B*dx)/z; pts.set(e.pointerId,[e.clientX,e.clientY]); }
  if(moved) dirty(); });
for(const n of ['pointerup','pointercancel']) view.addEventListener(n,e=>{ pts.delete(e.pointerId); pinch=0; });
view.addEventListener('wheel',e=>{ if(!moving()) return; e.preventDefault(); const s=st(); s.zoom=Math.max(100,Math.min(300,s.zoom-e.deltaY*.25)); $('zoom').value=s.zoom; dirty(); },{passive:false});

/* просмотр крупно: сначала открытка во весь экран, второе нажатие приближает место, куда нажали */
const big=$('big'), pan=$('pan');
function fit(x2){ const W=pan.clientWidth-24, H=pan.clientHeight-24, k=Math.min(W/big.width,H/big.height)*(x2?2.2:1); big.classList.toggle('x2',!!x2); big.style.width=big.width*k+'px'; big.style.height=big.height*k+'px'; }
function look(){ if(!loaded) return; const c=card(); if(S.format==='story') paint(big,c,1080,1920,true); else paint(big,c,c.w*10,2420); $('zoomed').showModal(); fit(); }
$('loupe').addEventListener('click',look); $('shut').addEventListener('click',()=>$('zoomed').close()); pan.addEventListener('click',e=>{ if(e.target===pan) $('zoomed').close(); });
big.addEventListener('click',e=>{ const r=big.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height, x2=!big.classList.contains('x2'); fit(x2); if(x2) pan.scrollTo(x*big.offsetWidth+12-pan.clientWidth/2,y*big.offsetHeight+12-pan.clientHeight/2); });
addEventListener('resize',()=>{ if($('zoomed').open) fit(big.classList.contains('x2')); });

/* готовая картинка */
function make(){ const c=card(), o=Cards.canvas(1,1); if(S.format==='story') paint(o,c,1080,1920,true); else paint(o,c,c.w*10,2420); return o; }
$('save').addEventListener('click',async()=>{ const b=$('save'); b.disabled=true; b.textContent='собираю';
  try{ const blob=await new Promise((r,j)=>make().toBlob(v=>v?r(v):j(),'image/png')), name=S.format==='story'?'otkrytka-2027-story.png':'otkrytka-2027.png';
    if(dlReady) await dlReady;
    if(dl) await dl.save({filename:name,data:blob});
    else { const f=new File([blob],name,{type:'image/png'});
      let sent=false; // на телефоне системное меню «сохранить или отправить», если оно не открылось, обычная загрузка
      if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})) try{ await navigator.share({files:[f]}); sent=true; }catch(e){ if(e?.name==='AbortError') sent=true; }
      if(!sent) { const a=el('a',{href:URL.createObjectURL(blob),download:name}); document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),20000); say('открытка сохранена в загрузки'); } }
  }catch(e){ if(e?.name!=='AbortError') say('не получилось сохранить. попробуйте еще раз'); }
  b.disabled=false; b.textContent='скачать'; });

sync();
Cards.ready().then(()=>{ loaded=true; $('wait').remove(); view.hidden=false; $('save').disabled=false; sync(); let i=0; const next=()=>{ if(i<CARDS.length){ thumb(CARDS[i++]); setTimeout(next); } }; next(); }).catch(()=>{ $('wait').textContent='не получилось загрузить открытки. обновите страницу'; });
}
