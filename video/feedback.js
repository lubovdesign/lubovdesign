// Отзывы. INBOX: адрес посредника (Google Apps Script), который пересылает отзыв в Telegram. Пока он пуст, открывается личный чат с готовым текстом.
// Токен бота сюда класть нельзя: этот файл видят все посетители.
const INBOX='', CHAT='https://t.me/lyuba_rusanova';
export function feedback(about,say){
  const $=id=>document.getElementById(id), box=$('fb'), text=$('fb-text'), who=$('fb-who'), send=$('fb-send'), direct=$('fb-tg'); let busy=false;
  const body=()=>[text.value.trim(),who.value.trim()&&'ответить: '+who.value.trim()].filter(Boolean).join('\n\n');
  const link=()=>{ direct.href=CHAT+'?text='+encodeURIComponent('отзыв о конструкторе видео: '+body()); const ok=text.value.trim().length>2; send.disabled=!ok||busy; direct.toggleAttribute('inert',!ok&&!INBOX); direct.style.opacity=ok||INBOX?'':.45; };
  const mode=fail=>{ send.hidden=!INBOX; direct.hidden=!!INBOX&&!fail; direct.className=INBOX?'big':'cta'; $('fb-l').hidden=!INBOX; $('fb-note').textContent=fail?'не получилось отправить. текст сохранился, его можно прислать в telegram':INBOX?'вместе с отзывом придет название шаблона и ваш браузер. фото и видео не отправляются':'откроется чат в telegram, текст уже будет вставлен'; link(); };
  for(const b of document.querySelectorAll('[data-fb]')) b.addEventListener('click',()=>{ $('done').close(); mode(); box.showModal(); text.focus(); });
  text.oninput=who.oninput=link; $('fb-shut').onclick=()=>box.close(); box.addEventListener('click',e=>{ if(e.target===box) box.close(); });
  direct.addEventListener('click',()=>setTimeout(()=>{ if(!INBOX) box.close(); },300));
  send.onclick=async()=>{ busy=true; send.textContent='отправляю'; link(); const ctl=new AbortController(), k=setTimeout(()=>ctl.abort(),15000);
    try{ // text/plain: иначе браузер спросит у посредника разрешение, а Apps Script на такой вопрос не отвечает
      const r=await fetch(INBOX,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({text:text.value.trim(),who:who.value.trim(),about:about(),site:$('fb-site').value}),signal:ctl.signal}); if(!(await r.json()).ok) throw 0;
      text.value=who.value=''; box.close(); say('спасибо, отзыв отправлен'); }
    catch{ mode(true); } finally{ clearTimeout(k); busy=false; send.textContent='отправить отзыв'; link(); } };
}
