import * as T from './template.js?v=2';
import {THEME} from './theme.js?v=2';
import {feedback} from './feedback.js?v=2';
import * as X from './export.js?v=2';
const $=id=>document.getElementById(id), view=$('view'), stage=$('stage');
const TPL=T.TEMPLATES, KEYS=Object.keys(TPL);
const S={tpl:KEYS[0],format:'story',sound:true,out:'video',year:THEME.year,month:THEME.month,look:Object.fromEntries(KEYS.map(k=>[k,{pal:0,font:TPL[k].font||'tall'}])),
  txt:{}, snow:{}, anim:true}; // пока человек не написал свое, слова берутся из темы
let demo=[], mine=[], sel=-1, tab='s-shots', t=0, playing=!matchMedia('(prefers-reduced-motion:reduce)').matches, p, ready=false, job=null, dl=null, file=null, want=0;
window.claude?.use?.('downloads').then(d=>dl=d).catch(()=>{}); // только для просмотра внутри claude
const group=(k=S.tpl)=>TPL[k].group||'holiday', isCal=(k=S.tpl)=>group(k)==='month', isNote=(k=S.tpl)=>group(k)==='note', txt=(k=S.tpl)=>S.txt[isNote(k)?k:group(k)]??={}, look=()=>S.look[S.tpl];
const words=(k=S.tpl)=>{ const w=txt(k), m=T.MONTHS[S.month], d=isCal(k)?[m,`таким был\n${m}`]:THEME.words[k]||THEME.words[group(k)]; return {title:w.title??d[0],final:w.final??d[1]}; };
const snowy=(k=S.tpl)=>(S.snow[k]??TPL[k].snow)&&S.out==='video';
// в календаре кадры идут по дням, в остальных шаблонах по порядку добавления, и берутся первые, сколько помещается
const its=(k=S.tpl)=>{ const all=mine.length?mine:demo; if(!isCal(k)) return all.slice(0,mine.length?TPL[k].max:6); const d=T.month(S.year,S.month).days; return all.filter(i=>i.day&&i.day<=d).sort((a,b)=>a.day-b.day); };
const opts=(tpl=S.tpl)=>{ const items=its(tpl); Object.assign(T.env,{format:S.format,year:S.year,month:S.month}); const o={tpl,format:S.format,...words(tpl),words:THEME.rows,stamp:THEME.stamp,side:'итоги месяца',snow:snowy(tpl),anim:S.anim&&S.out==='video',font:S.look[tpl].font,pal:TPL[tpl].pals[S.look[tpl].pal],items}; o.plan=TPL[tpl].plan(items,o); return o; };
const el=(n,o={},...k)=>{ const e=Object.assign(document.createElement(n),o); e.append(...k); return e; };
let sayT; const say=m=>{ $('say').textContent=m; $('say').classList.add('on'); clearTimeout(sayT); sayT=setTimeout(()=>$('say').classList.remove('on'),4200); };

/* файлы */
const still=(s,w,h)=>{ const k=Math.min(1,(isCal()?1100:1500)/Math.max(w,h)), c=T.canvas(w*k,h*k); c.getContext('2d').drawImage(s,0,0,c.width,c.height); return c; };
async function photo(src,more={}){ const i=new Image(); i.src=src; await i.decode(); const c=still(i,i.naturalWidth,i.naturalHeight); return {kind:'photo',src:c,sw:c.width,sh:c.height,zoom:1,px:0,py:0,...more}; }
const on=(v,e,ms=8000)=>new Promise((r,j)=>{ const k=setTimeout(()=>j(new Error(e)),ms); v.addEventListener(e,()=>{ clearTimeout(k); r(); },{once:true}); v.addEventListener('error',()=>{ clearTimeout(k); j(new Error('video')); },{once:true}); });
async function clip(f){ const v=el('video',{muted:true,playsInline:true,preload:'auto'}); v.setAttribute('playsinline',''); v.setAttribute('muted',''); v.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; document.body.append(v);
  try{ const m=on(v,'loadedmetadata'); v.src=URL.createObjectURL(f); v.load(); await m; const it={kind:'video',file:f,video:v,dur:v.duration||1,start:0,sw:v.videoWidth,sh:v.videoHeight,zoom:1,px:0,py:0}; if(!it.sw) throw new Error('video'); await poster(it); return it; }catch(e){ v.remove(); throw e; } }
// заставка: первый кадр выбранного отрезка
async function poster(it){ const v=it.video, s=on(v,'seeked',3000).catch(()=>{}); v.pause(); v.currentTime=Math.min(it.dur-.05,it.start+.01); await s; if(v.readyState<2) await on(v,'loadeddata',3000).catch(()=>{}); it.src=still(v,it.sw,it.sh); }
// дата съемки: сначала из самого снимка (exif), потом дата файла
async function taken(f){ if(/jpe?g/i.test(f.type)) try{ const v=new DataView(await f.slice(0,131072).arrayBuffer()); let o=2; while(o+4<v.byteLength&&v.getUint16(o)!==0xffe1){ if((v.getUint8(o))!==0xff) throw 0; o+=2+v.getUint16(o+2); }
    const b=o+10, le=v.getUint16(b)===0x4949, u2=q=>v.getUint16(b+q,le), u4=q=>v.getUint32(b+q,le), find=(d,tag)=>{ for(let i=0,n=u2(d);i<n;i++) if(u2(d+2+i*12)===tag) return u4(d+2+i*12+8); return 0; }, e=find(u4(4),0x8769), a=e&&(find(e,0x9003)||find(e,0x9004));
    if(a){ let s=''; for(let i=0;i<10;i++) s+=String.fromCharCode(v.getUint8(b+a+i)); const [y,m,d]=s.split(':').map(Number); if(y>1990&&d) return [y,m-1,d]; } }catch{}
  const d=new Date(f.lastModified); return [d.getFullYear(),d.getMonth(),d.getDate()]; }
// каждому кадру без дня находим день: по дате съемки, иначе первый свободный после предыдущего
function settle(){ const n=T.month(S.year,S.month).days, busy=new Set(mine.filter(i=>i.day&&i.day<=n).map(i=>i.day)); let from=want||1;
  for(const it of mine){ if(it.day&&it.day<=n) continue; let d=0; if(!want&&it.date&&it.date[0]===S.year&&it.date[1]===S.month&&!busy.has(it.date[2])) d=it.date[2]; if(!d) for(let k=0;k<n;k++){ const q=(from-1+k)%n+1; if(!busy.has(q)){ d=q; break; } } it.day=d; if(d) busy.add(d); } want=0; }
async function add(list){ const fs=[...list].filter(f=>/^(image|video)\//.test(f.type)||/\.(heic|mov|mp4|jpe?g|png|webp)$/i.test(f.name)), room=Math.max(0,(isCal()?31:Math.max(TPL[S.tpl].max,mine.length))-mine.length); if(!fs.length) return;
  if(fs.length>room) say(`в этот шаблон помещается до ${TPL[S.tpl].max} кадров, лишние не добавлены`); $('pick').textContent='добавляю'; let bad=0; const got=[];
  for(const f of fs.slice(0,room)) try{ const vid=f.type.startsWith('video')||/\.(mov|mp4)$/i.test(f.name); if(vid) got.push({...await clip(f),date:await taken(f)}); else{ const u=URL.createObjectURL(f); try{ got.push(await photo(u,{date:await taken(f)})); }finally{ URL.revokeObjectURL(u); } } }catch{ bad++; }
  mine=[...mine,...got]; settle(); if(bad) say('часть файлов браузер не смог открыть. сохраните их как jpg или mp4'); if(mine.some(i=>i.kind==='video')&&S.out==='image') S.out='video'; sel=-1; t=0; playing=true; repaint(); sync(); }

/* отрисовка */
function face(it,i,tpl=S.tpl){ T.paint(it,tpl,i,it.src,it.src.width,it.src.height); }
const repaint=()=>opts().items.forEach((it,i)=>face(it,i));
function size(){ const [w,h]=T.SIZES[S.format], cs=getComputedStyle(stage), k=Math.max(.05,Math.min((stage.clientWidth-2*parseFloat(cs.paddingLeft))/w,(stage.clientHeight-2*parseFloat(cs.paddingTop))/h)), d=Math.min(2,devicePixelRatio||1), W=Math.round(Math.min(900,w*k*d)); view.style.width=w*k+'px'; view.style.height=h*k+'px'; if(view.width!==W||view.height!==Math.round(W*h/w)){ view.width=W; view.height=Math.round(W*h/w); } }
function render(){ if(!ready||job) return; const o=opts(); p=o.plan; if(S.out==='image') t=p.total-.05; t=Math.min(t,p.total); const x=view.getContext('2d',{alpha:false}), k=view.width/1080; x.setTransform(k,0,0,k,0,0); T.draw(x,t,o);
  $('seek').value=t/p.total*1000; const f=v=>'0:'+String(Math.floor(v)).padStart(2,'0'); $('time').textContent=f(t)+' / '+f(p.total); }
function videos(run){ const o=opts(); p=o.plan; const act=new Set(T.live(p,t)); o.items.forEach((it,i)=>{ if(it.kind!=='video') return; const v=it.video;
  if(!act.has(i)){ if(!v.paused) v.pause(); if(t<p.shots[i].at&&it.moved){ it.moved=false; face(it,i); } return; }
  const want=Math.min(it.dur-.05,it.start+t-p.shots[i].at); if(run){ if(v.paused&&want<it.dur-.1){ v.currentTime=want; v.play().catch(()=>{}); } else if(Math.abs(v.currentTime-want)>.45&&!v.seeking) v.currentTime=want; } else{ if(!v.paused) v.pause(); if(Math.abs(v.currentTime-want)>.03&&!v.seeking) v.currentTime=want; }
  if(v.readyState>=2&&!v.seeking){ it.moved=true; T.paint(it,S.tpl,i,v,it.sw,it.sh); } }); }
let was=0; function loop(now){ requestAnimationFrame(loop); const d=Math.min(.1,(now-was)/1000); was=now; if(!ready||job||document.hidden||$('done').open||$('fb').open) return; if(S.out==='image'||!playing){ if(S.out==='video'&&mine.some(i=>i.kind==='video')) { videos(false); render(); } return; }
  t+=d; if(t>=p.total) t=0; videos(true); render(); }
new ResizeObserver(()=>{ size(); render(); }).observe(stage);
// миниатюры шаблонов: финальный кадр с теми же снимками
let thT; const thumbs=()=>{ clearTimeout(thT); thT=setTimeout(()=>{ if(job) return; for(const b of $('rail').children){ const tpl=b.dataset.v, c=b.firstChild, [w,h]=T.SIZES[S.format]; c.width=180; c.height=180*h/w; const copy=its(tpl).map(i=>({...i,face:null,key:null})), o={...opts(tpl),items:copy,snow:false,anim:false}; copy.forEach((it,i)=>face(it,i,tpl)); const x=c.getContext('2d'); x.scale(1/6,1/6); T.draw(x,TPL[tpl].thumb??o.plan.total-.05,o); for(const i of copy) if(i.face) i.face.width=0; } },300); };

/* панель */
const press=(box,v)=>{ for(const b of box.querySelectorAll('button')) b.setAttribute('aria-pressed',b.dataset.v===String(v)); };
const choose=(id,fn)=>$(id).addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) fn(b.dataset.v,b); });
$('rail').append(...Object.entries(T.TEMPLATES).map(([k,v])=>{ const b=el('button',{},el('canvas'),v.name); b.dataset.v=k; return b; }));
$('tabs').append(...[...document.querySelectorAll('.sec')].map(s=>{ const b=el('button',{textContent:s.dataset.name}); b.dataset.v=s.id; b.setAttribute('role','tab'); return b; }));
$('font').append(...Object.entries(T.FONTS).map(([k,f])=>{ const b=el('b',{textContent:'год'}); b.style.fontFamily=`"${f.fam}"`; const u=el('button',{},b,f.name); u.dataset.v=k; return u; }));
// у каждого шаблона свои сочетания
let palOf; const pals=()=>{ if(palOf===S.tpl) return; palOf=S.tpl; $('pal').replaceChildren(...TPL[S.tpl].pals.map(([b,f,a],i)=>{ const u=el('button',{ariaLabel:'Сочетание '+(i+1)}); u.style.background=b; for(const c of [f,a]) if(c?.[0]==='#'){ const d=el('i'); d.style.background=c; u.append(d); } u.dataset.v=i; return u; })); };
choose('rail',v=>{ for(const i of mine) i.video?.pause(); S.tpl=v; t=0; sel=-1; playing=true; if(isCal()) settle(); repaint(); sync(); }); choose('tabs',v=>{ tab=v; sync(false); $('panel').scrollTop=0; });
choose('format',v=>{ S.format=v; repaint(); size(); sync(); }); choose('font',v=>{ look().font=v; repaint(); sync(); }); choose('pal',v=>{ look().pal=+v; sync(); });
$('snow').onclick=()=>{ const on=S.snow[S.tpl]=!snowy(); if(on&&S.out==='image'){ S.out='video'; t=0; playing=true; say('со снегом это уже видео'); } sync(); };
$('anim').onclick=()=>{ S.anim=!S.anim; t=0; playing=true; sync(); };
$('sound').onclick=()=>{ S.sound=!S.sound; sync(false); };
choose('out',v=>{ if(v==='image'&&mine.some(i=>i.kind==='video')) return say('среди кадров есть видео, поэтому файл будет видео'); S.out=v; if(v==='video'){ t=0; } sync(); });
for(const id of ['title','final']) $(id).oninput=e=>{ txt()[id]=e.target.value; playing=false; p=opts().plan; t=id==='title'&&!isNote()?Math.min(1.6,p.end-.05):p.total-.1; sync(); };
const ICON={play:'M5 3.2v13.6L16.5 10z',pause:'M5 3.5h3.6v13H5zM11.4 3.5H15v13h-3.6z'};
$('toggle').onclick=()=>{ playing=!playing; if(playing&&t>=p.total-.1) t=0; if(!playing) videos(false); sync(false); };
$('seek').oninput=e=>{ playing=false; t=e.target.value/1000*p.total; videos(false); sync(false); };

/* выбранный кадр */
const cur=()=>mine.length?its()[sel]:undefined;
function show(i){ sel=i; if(i<0) return sync(false); playing=false; t=Math.min(p.total,p.shots[i].at+1); videos(false); sync(false); }
function move(d){ const list=its(), it=cur(); if(isCal()){ const n=T.month(S.year,S.month).days, to=it.day+d; if(to<1||to>n) return; const other=list.find(i=>i.day===to); if(other) other.day=it.day; it.day=to; }
  else{ const o=list[sel+d]; if(!o) return; const a=mine.indexOf(it), b=mine.indexOf(o); [mine[a],mine[b]]=[mine[b],mine[a]]; } repaint(); sync(); show(its().indexOf(it)); }
$('prev').onclick=()=>move(-1); $('next').onclick=()=>move(1);
$('del').onclick=()=>{ const [it]=mine.splice(mine.indexOf(cur()),1); if(it.video){ it.video.pause(); URL.revokeObjectURL(it.video.src); it.video.remove(); } sel=-1; t=0; repaint(); sync(); };
$('zoom').oninput=e=>{ cur().zoom=e.target.value/100; face(cur(),sel); render(); thumbs(); };
let fromT; $('from').oninput=e=>{ const it=cur(); it.start=e.target.value/1000*Math.max(0,it.dur-1.5); clearTimeout(fromT); fromT=setTimeout(async()=>{ await poster(it); face(it,its().indexOf(it)); render(); thumbs(); strip(); },160); };
let drag=null; view.addEventListener('pointerdown',e=>{ if(!cur()) return; drag=[e.clientX,e.clientY]; view.setPointerCapture(e.pointerId); });
view.addEventListener('pointermove',e=>{ if(!drag) return; const it=cur(), k=320/view.clientWidth*.012/(it.zoom||1); for(const [a,i,v] of [['px',0,e.clientX],['py',1,e.clientY]]){ it[a]=Math.max(-1,Math.min(1,it[a]-(v-drag[i])*k)); drag[i]=v; } face(it,sel); render(); });
for(const n of ['pointerup','pointercancel']) view.addEventListener(n,()=>{ if(drag){ drag=null; thumbs(); } else if(!cur()&&n==='pointerup'&&ready&&S.out==='video') $('toggle').click(); });

const pic=(it,w,h)=>{ const c=T.canvas(w,h), k=Math.max(w/it.src.width,h/it.src.height); c.getContext('2d').drawImage(it.src,(w-it.src.width*k)/2,(h-it.src.height*k)/2,it.src.width*k,it.src.height*k); return c; };
// календарь в панели: пустой день открывает выбор файла, занятый выбирает кадр
function grid(){ const m=T.month(S.year,S.month), list=mine.length?its():[]; $('m-name').textContent=`${T.MONTHS[S.month]} ${S.year}`;
  $('days').replaceChildren(...Array.from({length:m.first},()=>el('span')),...Array.from({length:m.days},(_,k)=>{ const i=list.findIndex(x=>x.day===k+1), b=el('button',{ariaLabel:`${k+1}, `+(i<0?'добавить':'выбрать кадр')},...(i<0?[]:[pic(list[i],96,112)]),el('b',{textContent:k+1})); b.dataset.v=k+1; b.setAttribute('aria-pressed',i>=0&&i===sel); return b; })); }
choose('days',v=>{ const i=mine.length?its().findIndex(x=>x.day===+v):-1; if(i>=0) return show(i===sel?-1:i); want=+v; $('file').click(); });
const turn=d=>{ const k=S.year*12+S.month+d, y=Math.floor(k/12); if(y<2026||y>2027) return; S.year=y; S.month=k%12; sel=-1; t=0; playing=true; settle(); repaint(); sync(); };
$('m-prev').onclick=()=>turn(-1); $('m-next').onclick=()=>turn(1);
function strip(){ const cal=isCal(); $('cal').hidden=!cal; if(cal) grid(); $('shots').replaceChildren(...(cal||!mine.length?[]:its()).map((it,i)=>{ const c=pic(it,116,154), b=el('button',{ariaLabel:`Кадр ${i+1}`},c); if(it.kind==='video') b.append(el('i',{textContent:'видео'})); b.dataset.v=i; b.setAttribute('aria-pressed',i===sel); return b; })); $('shots').hidden=cal||!mine.length; }
choose('shots',v=>show(+v===sel?-1:+v));
function sync(redo=true){ const it=cur();
  for(const x of document.querySelectorAll('.sec')) x.classList.toggle('on',x.id===tab); for(const b of $('tabs').children) b.setAttribute('aria-selected',b.dataset.v===tab);
  press($('rail'),S.tpl); $('l-final').hidden=$('anim').hidden=$('font').hidden=false; if(isNote()) $('l-final').hidden=$('font').hidden=true; else $('anim').hidden=true; $('t-title').textContent=isNote()?'текст':'в начале'; $('title').maxLength=isNote()?220:60; $('title').rows=isNote()?6:2; $('anim').textContent=TPL[S.tpl].hand?'пишется от руки':'печатается'; press($('format'),S.format); press($('font'),look().font); pals(); press($('pal'),look().pal); press($('out'),S.out);
  $('snow').setAttribute('aria-pressed',snowy()); $('anim').setAttribute('aria-pressed',S.anim); $('sound').setAttribute('aria-pressed',S.sound);
  { const q=words(); for(const id of ['title','final']){ const v=q[id]; if($(id).value!==v) $(id).value=v; } }
  $('pick').textContent=mine.length?'добавить еще':'добавить фото и видео'; $('pick').hidden=mine.length>=TPL[S.tpl].max; $('prev').textContent=isCal()?'день раньше':'раньше'; $('next').textContent=isCal()?'день позже':'позже'; strip();
  $('one').hidden=!it; $('one').style.display=it?'grid':'none'; if(it){ $('prev').disabled=isCal()?it.day===1:!sel; $('next').disabled=isCal()?it.day===T.month(S.year,S.month).days:sel===its().length-1; $('zoom').value=it.zoom*100; $('l-from').hidden=it.kind!=='video'||it.dur<2; $('l-from').style.display=$('l-from').hidden?'none':''; $('from').value=it.start/Math.max(.01,it.dur-1.5)*1000; }
  const max=TPL[S.tpl].max; $('hint').textContent=it?'двигайте кадр пальцем или мышкой прямо на ролике':!mine.length?(isCal()?'нажмите на день или добавьте все сразу: снимки встанут на свои даты. ':`до ${max} штук. `)+'сейчас показаны примеры. файлы остаются на вашем устройстве и никуда не отправляются':mine.length>max?`в этом шаблоне видны первые ${max} кадров`:isCal()?'нажмите на кадр, чтобы сдвинуть или перенести на другой день':'нажмите на кадр, чтобы сдвинуть, увеличить или поменять порядок';
  $('h-out').textContent=S.out==='image'?'готовый кадр без движения. включите снег, и получится видео':'ролик до 20 секунд, в хорошем качестве. музыку удобнее наложить уже в соцсети';
  view.classList.toggle('grab',!!it); $('icon').setAttribute('d',playing&&S.out==='video'?ICON.pause:ICON.play); $('toggle').setAttribute('aria-label',playing?'Пауза':'Смотреть'); document.querySelector('.play').style.visibility=S.out==='image'?'hidden':'';
  $('save').textContent=S.out==='image'?'скачать картинку':'собрать видео'; render(); if(redo) thumbs(); }

$('pick').onclick=()=>$('file').click(); $('file').onchange=async e=>{ await add(e.target.files); e.target.value=''; };
addEventListener('dragover',e=>{ e.preventDefault(); stage.classList.add('over'); }); addEventListener('dragleave',e=>{ if(!e.relatedTarget) stage.classList.remove('over'); });
addEventListener('drop',e=>{ e.preventDefault(); stage.classList.remove('over'); if(!job) add(e.dataTransfer.files); });

/* готовый файл */
$('save').onclick=async()=>{ if(job){ job.abort(); return; } if(!mine.length) { tab='s-shots'; sync(false); return say('сначала добавьте свои фото или видео'); }
  const o=opts(), ctl=new AbortController(); for(const it of mine) it.video?.pause(); job=ctl; let lock; document.querySelector('.ed').classList.add('busy'); $('panel').inert=$('rail').inert=$('format').inert=document.querySelector('.play').inert=true;
  try{ lock=await navigator.wakeLock?.request('screen').catch(()=>{}); o.items.forEach((it,i)=>face(it,i)); let r; if(S.out==='image') r=await X.image(o); else{ const x=view.getContext('2d'); r=await X.video(o,{sound:S.sound,signal:ctl.signal,tick:(k,c)=>{ $('save').textContent=`собираю ${Math.round(k*100)}%, отменить`; x.setTransform(1,0,0,1,0,0); x.drawImage(c,0,0,view.width,view.height); }}); }
    finish(r); if(r.mute) say('звук на этом устройстве записать не получилось, ролик без звука');
  }catch(e){ if(e?.name!=='AbortError'){ console.error(e); say(e?.message==='old'?'этот браузер не умеет собирать видео. откройте страницу в свежем safari или chrome':'не получилось собрать видео. попробуйте меньше кадров или видео покороче'); } }
  finally{ lock?.release?.(); job=null; $('panel').inert=$('rail').inert=$('format').inert=document.querySelector('.play').inert=false; repaint(); sync(false); } };
let url; function finish({blob,ext}){ file=new File([blob],`${isCal()?'kalendar':'novyy-god'}-${S.format}.${ext}`,{type:blob.type}); if(url) URL.revokeObjectURL(url); url=URL.createObjectURL(blob);
  $('res').replaceChildren(ext==='png'?el('img',{src:url,alt:'Готовая картинка'}):el('video',{src:url,controls:true,playsInline:true,loop:true,autoplay:true,muted:true}));
  const can=!dl&&matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}); $('share').hidden=!can; $('dload').className=can?'big':'cta'; $('d-say').textContent=`готово, ${(blob.size/1048576).toFixed(1).replace('.',',')} мб`; $('done').showModal(); }
$('share').onclick=()=>navigator.share({files:[file]}).catch(e=>{ if(e?.name!=='AbortError') $('dload').click(); });
$('dload').onclick=async()=>{ if(dl) return dl.save({filename:file.name,data:file}).catch(()=>say('не получилось сохранить')); el('a',{href:url,download:file.name}).click(); };
$('shut').onclick=()=>$('done').close(); $('done').addEventListener('close',()=>{ $('res').replaceChildren(); was=performance.now(); });

feedback(()=>`${TPL[S.tpl].name}, ${S.format==='story'?'сторис':'пост'}, кадров: ${mine.length}\n${navigator.userAgent}`,say);

try{ await T.load(); demo=await Promise.all(Array.from({length:THEME.demo},(_,i)=>photo(`img/demo${i+1}.webp`,{day:THEME.days[i]}))); ready=true; $('wait').hidden=true; view.hidden=false; $('save').disabled=false; p=opts().plan; repaint(); size(); sync(); requestAnimationFrame(loop); }
catch(e){ console.error(e); $('wait').textContent='не получилось открыть шаблоны. обновите страницу'; }
