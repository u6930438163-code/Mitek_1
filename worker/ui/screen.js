import {shieldFetch} from '../../src/core/clientShieldSession.ts'
const $=s=>document.querySelector(s)
const feed=$('#feed'),list=$('#list'),menu=$('aside'),input=$('textarea'),notice=$('#notice')
let items=[],tab='chat',busy=false,ready=false,serial=0
function closeMenu(){menu.hidden=true;$('#more').setAttribute('aria-expanded','false')}
$('#more').onclick=()=>{menu.hidden=!menu.hidden;$('#more').setAttribute('aria-expanded',String(!menu.hidden))}
feed.onclick=closeMenu
document.onkeydown=e=>{if(e.key==='Escape'){closeMenu();focusMode(false)}}
function focusMode(value){
  const wasBottom=feed.scrollHeight-feed.scrollTop-feed.clientHeight<60
  $('main').classList.toggle('wide',value)
  $('#focus').setAttribute('aria-label',value?'Przywróć nawigację':'Rozwiń rozmowę')
  $('#focus').title=$('#focus').getAttribute('aria-label')
  $('#focus path').setAttribute('d',value?'M4 10h6V4m4 0v6h6m0 4h-6v6m-4 0v-6H4':'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6')
  if(wasBottom)feed.scrollTop=feed.scrollHeight
}
$('#focus').onclick=()=>{closeMenu();focusMode(!$('main').classList.contains('wide'))}
async function request(path,data){
  const res=await shieldFetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
  if(res.status===401){location.replace('/');throw Error('Sesja wygasła.')}
  if(!res.ok)throw Error(res.status===429?'Limit żądań. Spróbuj za minutę.':'Nie potwierdzono operacji. HTTP '+res.status)
  return res.json()
}
function row(item){
  const el=document.createElement('article'),label=document.createElement('small')
  el.className=tab==='archive'?'archive':item.role==='user'?'user':''
  label.textContent=tab==='archive'?(item.role==='user'?'Ty · archiwum':'Archiwum · niezweryfikowane'):item.source
  if(item.at&&Number.isFinite(Date.parse(item.at))){
    const time=document.createElement('time')
    time.textContent=new Date(item.at).toLocaleString('pl-PL',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
    label.append(time)
  }
  el.append(label,document.createTextNode(item.text))
  list.append(el)
  return el
}
function action(name,fn){const b=document.createElement('button');b.textContent=name;b.onclick=fn;list.append(b)}
function chat(){
  list.replaceChildren()
  if(!ready){action('Ponów odczyt historii',load);return}
  if(!items.length){
    row({source:'Mitek_1 · Odczyty ze źródeł',text:'Wybierz odczyt lub zapytaj o wdrożenie. SI dobiera źródło. Wyniki pochodzą z usług.'})
    for(const [name,q] of [['Sprawdź wersję Cloudflare','/status'],['Porównaj z GitHub main','/gh status'],['Pokaż polecenia GitHub','/gh help']])action(name,()=>send(q))
  }else items.forEach(row)
  feed.scrollTop=feed.scrollHeight
}
async function show(next){
  closeMenu(); const id=++serial
  tab=next;list.replaceChildren();notice.textContent=busy?'Oczekiwanie na wynik…':''
  document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)))
  $('footer').hidden=next!=='chat'
  if(next==='chat'){chat();return}
  const name={vm:'Maszyna VM',terminal:'Terminal Linux',archive:'Archiwum',status:'Stan aplikacji'}[next]
  row({source:name,text:'Pobieranie…'})
  try{
    const data=await request(next==='archive'?'archive':'state')
    if(id!==serial)return
    list.replaceChildren()
    if(next==='archive'){
      row({source:name,text:'Poprzednie odpowiedzi mogły zawierać symulacje. Nie są używane jako dane bieżące.'})
      data.items.forEach(row)
    }else{
      if(next==='vm'||next==='terminal')row({...data.vm,source:name+' · '+data.vm.source})
      row(data.worker)
      action('Odśwież odczyt',()=>show(next))
      const gh=await request('github/status')
      if(id===serial)row(gh)
    }
  }catch(e){if(id===serial){list.replaceChildren();row({source:name,text:e.message});action('Ponów',()=>show(next))}}
}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(b.dataset.tab))
function resize(){input.style.height='auto';input.style.height=input.scrollHeight+'px'}
input.oninput=resize
input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();$('#send').requestSubmit()}}
function lock(value){busy=value;$('#submit').disabled=value||!ready;$('#clear').disabled=value||!ready}
async function send(raw){
  const text=raw.trim()
  if(!text||busy||!ready)return
  lock(true);notice.textContent='Oczekiwanie na wynik…'
  if(!items.length)list.replaceChildren()
  row({role:'user',text,source:'Ty'});feed.scrollTop=feed.scrollHeight
  const draft=input.value
  if(draft.trim()===text){input.value='';resize()}
  try{
    const result=await request('chat/send',{text})
    items.push(result.user,result.reply)
    notice.textContent=result.saved?'':'Nie potwierdzono zapisu historii. Zachowaj wynik przed odświeżeniem.'
    if(tab==='chat'){
      const follow=feed.scrollHeight-feed.clientHeight-feed.scrollTop<80
      const r=row(result.reply)
      if(follow)r.scrollIntoView({block:'start'})
    }
  }catch(e){notice.textContent=e.message;if(!input.value)input.value=text;resize();if(tab==='chat')chat()}
  finally{lock(false)}
}
$('#send').onsubmit=e=>{e.preventDefault();send(input.value)}
$('#clear').onclick=async()=>{
  closeMenu()
  if(busy||!confirm('Wyczyścić nową historię? Archiwum pozostanie bez zmian.'))return
  lock(true)
  try{await request('chat/clear',{});items=[];await show('chat')}catch(e){notice.textContent=e.message}finally{lock(false)}
}
async function load(){
  lock(true);notice.textContent='Łączenie…'
  try{items=(await request('history')).items;ready=true;notice.textContent=''}
  catch(e){notice.textContent=e.message}
  finally{lock(false);if(tab==='chat')chat()}
}
load()
