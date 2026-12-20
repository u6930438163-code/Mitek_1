import {github,ask} from './github.mjs'
const repo='u6930438163-code/Mitek_1'
const stamp=()=>new Date().toISOString()
const packet=(source,text)=>({source,text,at:stamp()})
const noVM=()=>packet('Konfiguracja Workera','Brak połączenia z maszyną Linux. Nie ma odczytów procesora, pamięci, dysków, pozycji ani prędkości. Nie wykonano poleceń.')
const unknown=()=>packet('Brak źródła','Nie mam potwierdzonych danych do tej odpowiedzi. Mogę sprawdzić wdrożenie Cloudflare, stan GitHuba i dostępność VM.')
function deployment(env){
  return packet('Cloudflare Workers',[
    'Wersja wdrożona: '+(env.DEPLOY_SHA || 'brak identyfikatora'),
    'Magazyn KV: '+(env.SHADOW_STATE_KV?'skonfigurowany':'brak'),
    'Workers AI: '+(env.AI?'skonfigurowany do wyboru źródła i edycji kodu':'brak'),
    'Token GitHub: '+(env.GITHUB_TOKEN?'ustawiony, uprawnienia wymagają sprawdzenia':'brak'),
    'VM i terminal: brak połączenia'
  ].join('\n'))
}
async function repository(env){
  try{
    const headers={'User-Agent':'Mitek-1-Worker',Accept:'application/vnd.github+json'}
    if(env.GITHUB_TOKEN) headers.Authorization='Bearer '+env.GITHUB_TOKEN
    const response=await fetch('https://api.github.com/repos/'+repo+'/commits/main',{headers,redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(8000)})
    if(!response.ok) return packet('GitHub API','Nie udało się odczytać main. HTTP '+response.status)
    const {sha}=await response.json()
    if(!/^[a-f0-9]{40}$/.test(sha)) throw Error()
    return packet('GitHub API · Cloudflare',repo+'\nmain: '+sha+'\nWdrożenie: '+(env.DEPLOY_SHA||'brak danych')+'\n'+(!env.DEPLOY_SHA?'Nie można porównać wersji.':sha===env.DEPLOY_SHA?'Wersje są zgodne.':'Wersje się różnią.')+'\n'+(env.GITHUB_TOKEN?'Odczyt z tokenem udany. Nie sprawdzono zapisu.':'Odczyt publiczny. Brak tokenu do zapisu.'))
  }catch{return packet('GitHub API','Brak potwierdzonego odczytu main.')}
}
export async function answer(env,text){
  if(/^\/(?:gh|github)\s+(status|sync)\s*$/i.test(text))return repository(env)
  if(/^\/(gh|github)\b/i.test(text)){
    if(/^\/(gh|github)\s+ai\b/i.test(text))return packet('Propozycja AI · bez wykonania',await github(env,text))
    return packet('Polecenie GitHub',await github(env,text))
  }
  if(/^\/root\b/i.test(text)||/\b(vm|linux|terminal|cpu|ram|ssh|telemetri\p{L}*|orbita|flota|statek|statku|trajektori\p{L}*|prędkość|mars|ganymede)\b/iu.test(text))return noVM()
  if(text==='/status'||text==='/worker')return deployment(env)
  if(text==='/help')return packet('Pomoc','/status — wdrożenie\n/gh status — porównaj main z Cloudflare\n/gh help — operacje na repozytorium\n/vm — dostępność telemetrii')
  if(text==='/vm')return noVM()
  // The model can only select a read-only source. Never execute its output.
  if(!env.AI)return unknown()
  try{
    const choice=(await ask(env,text,'Wybierz dokładnie jeden identyfikator odczytu odpowiadający pytaniu: DEPLOY (wersja lub konfiguracja aplikacji), MAIN (czy GitHub main jest wdrożony), VM (stan maszyny), HELP (pomoc lub powitanie), NONE (brak pasującego odczytu). Zwróć sam identyfikator.')).trim()
    if(choice==='DEPLOY')return deployment(env)
    if(choice==='MAIN')return repository(env)
    if(choice==='VM')return noVM()
    if(choice==='HELP')return answer(env,'/help')
  }catch{}
  return unknown()
}
const historyKey='mitek:observations:v1'
export async function live(req,env){
  const path=new URL(req.url).pathname
  const kv=env.SHADOW_STATE_KV
  const json=(value,status=200)=>Response.json(value,{status})
  if(req.method==='GET'){
    if(['/api/health','/api/state'].includes(path))return json({worker:deployment(env),vm:noVM()})
    if(path==='/api/github/status')return json(await repository(env))
    if(path==='/api/history')return json({items:await kv.get(historyKey,'json')||[]})
    if(path==='/api/archive'){
      const old=await kv.get('shadow:lambda_os:vm_state:v1','json')
      return json({items:(old?.chatMessages||[]).map(m=>({role:m.role==='user'?'user':'archive',text:String(m.text||m.content||''),at:m.ts||m.timestamp,source:'Archiwum · niezweryfikowane'}))})
    }
  }
  if(req.method==='POST'){
    if(path==='/api/github/sync')return json(await repository(env))
    if(path==='/api/chat/clear'){await kv.put(historyKey,'[]');return json({ok:true})}
    if(path==='/api/chat/send'||path==='/api/chat'){
      if(!req.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Wymagany JSON'},415)
      const raw=await req.text()
      if(raw.length>262144)return json({error:'Za długa wiadomość'},413)
      let data
      try{data=JSON.parse(raw)}catch{return json({error:'Błąd JSON'},400)}
      const text=typeof data?.text==='string'?data.text.trim():''
      if(!text||text.length>=120000)return json({error:'Nieprawidłowa długość wiadomości.'},400)
      const user={...packet('Ty',text),role:'user'}
      const reply=data.runAsRoot?noVM():await answer(env,text)
      let saved=false
      try{
        const items=await kv.get(historyKey,'json')||[]
        await kv.put(historyKey,JSON.stringify([...items.slice(-98),user,reply]))
        saved=true
      }catch{}
      return json({user,reply,saved})
    }
  }
  return json({error:'Brak podłączonego źródła lub nieobsługiwana operacja.'},404)
}

export async function studio(req,env){
  const u=new URL(req.url)
  const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Strict-Transport-Security':'max-age=31536000','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"}})
  if(u.origin!=='https://mitek-1.bastilla-u6930438163.workers.dev'||req.headers.has('Origin')||req.headers.has('Upgrade')||u.search)return json({error:'Forbidden'},403)
  const ip=req.headers.get('CF-Connecting-IP')||'unknown'
  if(!(await env.API_LIMIT.limit({key:'studio:'+ip})).success)return json({error:'Rate limit'},429)
  const secret=env.MITEK_API_TOKEN?.trim()
  const auth=req.headers.get('Authorization')||''
  if(!secret||!/^[\x21-\x7e]{32,256}$/.test(secret)||!/^Bearer [\x21-\x7e]{32,256}$/.test(auth))return json({error:'Unauthorized'},401)
  const enc=new TextEncoder()
  const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
  const sig=await crypto.subtle.sign('HMAC',key,enc.encode(secret))
  if(!await crypto.subtle.verify('HMAC',key,sig,enc.encode(auth.slice(7))))return json({error:'Unauthorized'},401)
  if(!(await env.CHAT_LIMIT.limit({key:'studio'})).success)return json({error:'Rate limit'},429)
  if(u.pathname==='/api/studio/status'&&req.method==='GET')return json({worker:deployment(env),github:await repository(env)})
  if(u.pathname!=='/api/studio/chat'||req.method!=='POST')return json({error:'Not found'},404)
  if(!req.headers.get('content-type')?.startsWith('application/json'))return json({error:'JSON required'},415)
  if(Number(req.headers.get('content-length'))>16384)return json({error:'Too large'},413)
  const data=await req.json().catch(()=>null)
  const text=typeof data?.text==='string'?data.text.trim():''
  if(!text||text.length>4000)return json({error:'Invalid text'},400)
  if(text.startsWith('/')&&!['/status','/worker','/vm','/gh status'].includes(text))return json({error:'Read only'},403)
  return json({reply:await answer(env,text)})
}
