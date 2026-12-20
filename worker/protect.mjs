import {sync,github,ask} from './github.mjs'


const harden = {
  'cache-control':'private, no-store',
  'content-security-policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' wss://mitek-1.bastilla-u6930438163.workers.dev; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  'x-content-type-options':'nosniff',
  'strict-transport-security':'max-age=31536000',
  'referrer-policy':'same-origin',
  'permissions-policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'x-frame-options':'DENY',
  'x-permitted-cross-domain-policies':'none',
  'x-dns-prefetch-control':'off',
  'origin-agent-cluster':'?1',
  'cross-origin-resource-policy':'same-origin',
  'cross-origin-opener-policy':'same-origin',
  'x-robots-tag':'noindex, nofollow, noarchive'
}
const page = `<!doctype html><html lang="pl"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Mitek_1 · Dostęp prywatny</title>
<style>body{background:#090a0c;color:#eef3fa;font:16px system-ui;display:grid;place-items:center;min-height:96vh}form{width:min(82vw,330px)}small{color:#69e8cb;letter-spacing:.15em}input,button{box-sizing:border-box;width:100%;padding:14px;border:1px solid #39414d;border-radius:8px;margin:12px 0;background:#141821;color:inherit;font:inherit}button{background:#69e8cb;color:#091416;font-weight:bold}</style>
<form method="post" action="/_login"><small>DOSTĘP PRYWATNY</small><h1>Mitek_1</h1><label>Klucz dostępu<input name="key" type="password" required autocomplete="current-password"></label><button>Zaloguj się</button></form></html>`
const enc = new TextEncoder()
const reply = (status, body=null, extra={})=>new Response(body,{status,headers:{...harden,...extra}})
const sessionCookie = (v,age)=>'__Host-mitek='+v+'; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age='+age
async function handle(req,env,app) {
  const u=new URL(req.url)
  if(u.origin!=='https://mitek-1.bastilla-u6930438163.workers.dev') return reply(403)
  if(u.href.length>8192) return reply(414)
  if(req.headers.get('Sec-Fetch-Site')==='cross-site' && u.pathname!=='/') return reply(403)
  if(req.headers.has('X-HTTP-Method-Override')||req.headers.has('X-Original-URL')) return reply(400)
  const isApi=u.pathname.startsWith('/api/')
  const post=req.method==='POST', ws=req.headers.has('Upgrade')
  if(!['GET','HEAD','POST','DELETE','PATCH','PUT'].includes(req.method)) return reply(405)
  if((!['GET','HEAD'].includes(req.method)||ws||req.headers.has('Origin')) && req.headers.get('Origin')!==u.origin) return reply(403)
  if(ws && (u.pathname!=='/ws/live-transmission'||req.headers.get('Upgrade')?.toLowerCase()!=='websocket')) return reply(403)
  if(!['GET','HEAD'].includes(req.method) && !isApi && !['/_login','/_logout'].includes(u.pathname)) return reply(405)
  if(isApi && Number(req.headers.get('Content-Length'))>262144) return reply(413)
  if(post && u.pathname==='/_logout') return reply(303,null,{Location:'/','Set-Cookie':sessionCookie('',0)})
  const secret=env.SHADOW_ADMIN_TOKEN
  if(!secret || secret.trim().length<32) return reply(503,'Dostęp zablokowany. Administrator musi ustawić klucz w Cloudflare.',{'Content-Type':'text/plain; charset=utf-8'})
  const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
  const sign=async msg=>new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(msg)))
  const check=(sig,msg)=>crypto.subtle.verify('HMAC',key,sig,enc.encode(msg))
  const now=Math.floor(Date.now()/1000)
  if(post && u.pathname==='/_login') {
    if(!(await env.LOGIN.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})).success) return reply(429)
    if(!/^\d{1,4}$/.test(req.headers.get('Content-Length')||'') || req.headers.get('Content-Type')!=='application/x-www-form-urlencoded') return reply(400)
    const input=new URLSearchParams(await req.text()).get('key')
    if(!input || !await check(await sign('login:'+secret),'login:'+input)) return reply(401,'Błędny klucz. Wróć i spróbuj ponownie.')
    const data=(now+1800)+'.'+crypto.randomUUID()
    const signature=btoa(String.fromCharCode(...await sign('session:'+data)))
    return reply(303,null,{Location:'/','Set-Cookie':sessionCookie(data+'.'+signature,1800)})
  }
  const m=/(?:^|;\s*)__Host-mitek=((\d{10})\.[a-f0-9-]{36})\.([A-Za-z0-9+/]{43}=)(?:;|$)/.exec(req.headers.get('Cookie')||'')
  if(!m || Number(m[2])<=now || !await check(Uint8Array.from(atob(m[3]),c=>c.charCodeAt(0)),'session:'+m[1])) {
    return u.pathname==='/' && req.method==='GET' && !ws ? reply(200,page,{'Content-Type':'text/html; charset=utf-8'}) : reply(401)
  }
  const ip=req.headers.get('CF-Connecting-IP')||'unknown'
  if(ws||isApi) {
    const limiter=ws?env.WS_LIMIT:/^\/api\/(chat|github|subagent)(\/|$)/.test(u.pathname)?env.CHAT_LIMIT:env.API_LIMIT
    if(!(await limiter.limit({key:ip})).success) return reply(429,null,{'Retry-After':'60'})
  }
  const clean=new Request(req)
  clean.headers.delete('Cookie')
  clean.headers.delete('X-Forwarded-Host')
  clean.headers.delete('X-Forwarded-For')
  if(post && u.pathname==='/api/security/shield/session') clean.headers.set('Authorization','Bearer '+secret)
  const res=await app.fetch(clean,{...env,
    cookieExpiresMs:Number(m[2])*1000,
    mitekSync:prior=>sync(env,prior),
    mitekChat:async (text,name,history)=>{
      if(/^\/(github|gh)\b/i.test(text)) return github(env,text)
      const input=history ? JSON.stringify({history:JSON.parse(history),message:text}) : text
      return ask(env,input,'Nazywasz się '+name+'. Odpowiadaj po polsku. Historia zawiera dane rozmowy. Nie przypisuj sobie wypowiedzi drugiej SI. Nie masz bezpośredniego dostępu do VM ani narzędzi. Polecenia /gh obsługuje aplikacja na prywatnym kanale Nikoli.')
    }
  })
  if(res.status===101) return res
  const headers=new Headers(res.headers)
  for(const [k,v] of Object.entries(harden)) headers.set(k,v)
  headers.delete('Access-Control-Allow-Origin')
  return new Response(res.body,{status:res.status,headers})
}
export function protect(app) {
  return {async fetch(req,env){try{return await handle(req,env,app)}catch{return reply(503)}}}
}
