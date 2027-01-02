// Сборка файла прямо в браузере: кадр за кадром рисуем шаблон и кодируем в mp4. Ничего никуда не отправляется.
import * as T from './template.js?v=2';
const FPS=30;
const seek=(v,t)=>new Promise(r=>{ const end=()=>{ clearTimeout(k); v.removeEventListener('seeked',end); r(); }, k=setTimeout(end,1500); v.addEventListener('seeked',end); v.currentTime=t; });

// кадры одного видео по очереди; если формат не читается напрямую, перематываем обычный плеер
async function frames(M,it,times){
  try{ const input=new M.Input({source:new M.BlobSource(it.file),formats:M.ALL_FORMATS}), tr=await input.getPrimaryVideoTrack();
    if(!tr||!(await tr.canDecode())) throw 0; const t0=await tr.getFirstTimestamp(), k=Math.min(1,1400/Math.max(it.sw,it.sh));
    const sink=new M.CanvasSink(tr,{width:Math.round(it.sw*k/2)*2,poolSize:2}), g=sink.canvasesAtTimestamps(times.map(t=>t+t0));
    return {next:async()=>(await g.next()).value?.canvas, stop:async()=>{ await g.return?.(); input.dispose?.(); }};
  }catch{ let i=0; it.video.pause(); return {next:async()=>{ await seek(it.video,Math.min(times[i++],it.dur-.05)); return it.video; }, stop:async()=>{}}; }
}
async function mix(M,items,p){
  const ctx=new OfflineAudioContext(2,Math.ceil(p.total*48000),48000); let any=false;
  for(const [i,it] of items.entries()){ if(it.kind!=='video'||!it.file) continue;
    try{ const input=new M.Input({source:new M.BlobSource(it.file),formats:M.ALL_FORMATS}), tr=await input.getPrimaryAudioTrack(); if(!tr||!(await tr.canDecode())) continue;
      const s=p.shots[i], a=it.start||0, len=Math.min(s.play,it.dur-a), t0=await tr.getFirstTimestamp(), g=ctx.createGain(); g.connect(ctx.destination);
      g.gain.setValueAtTime(0,s.at); g.gain.linearRampToValueAtTime(.9,s.at+.15); g.gain.setValueAtTime(.9,Math.max(s.at+.2,s.at+len-.4)); g.gain.linearRampToValueAtTime(0,s.at+len);
      for await(const {buffer,timestamp} of new M.AudioBufferSink(tr).buffers(a+t0,a+t0+len)){ const n=ctx.createBufferSource(), at=s.at+timestamp-t0-a; n.buffer=buffer; n.connect(g); n.start(Math.max(0,at),at<0?-at:0); any=true; }
      input.dispose?.();
    }catch(e){ console.warn('звук не прочитан',e); } }
  return any?ctx.startRendering():null;
}
export async function video(o,{sound,tick,signal}){
  if(!window.VideoEncoder) throw new Error('old');
  const M=await import('./lib/mediabunny.js'), [W,H]=T.SIZES[o.format], p=o.plan, bitrate=12e6, size={width:W,height:H,bitrate};
  const mp4=await M.canEncodeVideo('avc',size), codec=mp4?'avc':await M.canEncodeVideo('vp9',size)?'vp9':null; if(!codec) throw new Error('old');
  const out=new M.Output({format:mp4?new M.Mp4OutputFormat({fastStart:'in-memory'}):new M.WebMOutputFormat(),target:new M.BufferTarget()});
  const cv=T.canvas(W,H), x=cv.getContext('2d',{alpha:false}), vs=new M.CanvasSource(cv,{codec,bitrate,keyFrameInterval:2}); out.addVideoTrack(vs,{frameRate:FPS});
  let as=null, buf=null, mute=false; if(sound) try{ buf=await mix(M,o.items,p); if(buf){ const ac=mp4?'aac':'opus', q={numberOfChannels:2,sampleRate:48000,bitrate:160e3};
      if(mp4&&!(await M.canEncodeAudio(ac,q))) (await import('./lib/aac.js')).registerAacEncoder(); // на старых iPhone и части Android своего кодировщика нет
      if(!(await M.canEncodeAudio(ac,q))) throw 0; as=new M.AudioBufferSource({codec:ac,bitrate:160e3}); out.addAudioTrack(as); } }catch(e){ console.warn(e); as=null; mute=true; }
  await out.start(); if(as){ await as.add(buf); as.close(); }
  const N=Math.round(p.total*FPS), open=new Map(); o={...o,last:{}};
  try{ for(let f=0;f<N;f++){ if(signal.aborted) throw new DOMException('','AbortError'); const t=f/FPS, on=new Set(T.live(p,t));
      for(const i of on){ const it=o.items[i]; if(it.kind!=='video') continue;
        if(!open.has(i)){ const ts=[]; for(let g=f;g<N&&g/FPS<p.shots[i].at+p.shots[i].play;g++) ts.push(Math.min(it.dur-.04,(it.start||0)+g/FPS-p.shots[i].at)); open.set(i,await frames(M,it,ts)); }
        const c=await open.get(i).next(); if(c) T.paint(it,o.tpl,i,c,c.videoWidth||c.width,c.videoHeight||c.height); }
      for(const [i,g] of open) if(!on.has(i)){ await g.stop(); open.delete(i); }
      T.draw(x,t,o); await vs.add(t,1/FPS); if(f%4===0){ tick(f/N,cv); await new Promise(r=>setTimeout(r)); } }
    await out.finalize(); }
  catch(e){ await out.cancel().catch(()=>{}); throw e; } finally{ for(const g of open.values()) await g.stop().catch(()=>{}); }
  return {blob:new Blob([out.target.buffer],{type:mp4?'video/mp4':'video/webm'}),ext:mp4?'mp4':'webm',mute};
}
export async function image(o){ const [W,H]=T.SIZES[o.format], cv=T.canvas(W*2,H*2), x=cv.getContext('2d',{alpha:false}); x.scale(2,2); T.draw(x,o.plan.total-.05,o);
  return {blob:await new Promise((r,j)=>cv.toBlob(b=>b?r(b):j(new Error('old')),'image/png')),ext:'png'}; }
