import {readFileSync} from 'node:fs'
import {protect} from './protect.mjs'
import {github,sync} from './github.mjs'
const gate=protect({fetch:req=>new Response('ok',{status:req.headers.has('Cookie')?500:200})})
const allow={limit:async()=>({success:true})}
const deny={limit:async()=>({success:false})}
import assert from 'node:assert/strict'
// The deployment monitor and MCP refuse redirects before sending credentials.
// On the pinned compatibility date workerd rejects this mode without the flag.
for(const filename of ['wrangler.mitek.jsonc','wrangler.jsonc']) {
  const config=JSON.parse(readFileSync(new URL('../'+filename,import.meta.url),'utf8'))
  assert.ok(config.compatibility_flags.includes('fetch_redirect_error'))
  assert.deepEqual(config.triggers.crons,['*/5 * * * *'])
}
const origin='https://mitek-1.bastilla-u6930438163.workers.dev'
const secret=crypto.randomUUID()
const env={WS_LIMIT:allow,CHAT_LIMIT:allow,API_LIMIT:allow,SHADOW_ADMIN_TOKEN:secret, LOGIN:{limit:async()=>({success:true})}}
const run=(p,h={},e=env)=>gate.fetch(new Request(origin+p,h),e)
const login=(key,o=origin,e=env)=>{let body='key='+key;return run('/_login',{method:'POST',body,headers:{Origin:o,'Content-Type':'application/x-www-form-urlencoded','Content-Length':String(body.length)}},e)}
assert.equal((await run('/',{},{})).status,503)
for(let p of ['/api/health','/ws/live-transmission','/assets/main.js'])assert.equal((await run(p)).status,401)
assert.equal((await login('bad')).status,401)
assert.equal((await login(secret,'https://other.example')).status,403)
assert.equal((await login(secret,origin,{...env,LOGIN:{limit:async()=>({success:false})}})).status,429)
let r=await login(secret)
assert.equal(r.status,303)
let cookie=r.headers.get('set-cookie').split(';')[0]
assert.equal((await run('/api/health',{headers:{cookie}})).status,200)
assert.equal((await run('/api/health',{headers:{cookie:cookie.slice(0,-4)+'abc='}})).status,401)
assert.equal((await run('/ws/live-transmission',{headers:{cookie,Upgrade:'websocket'}})).status,403)
assert.equal((await run('/api/health',{headers:{cookie}},{...env,SHADOW_ADMIN_TOKEN:crypto.randomUUID()})).status,401)
console.log("12 OK")
for(const [path,name,headers] of [['/api/chat/send','CHAT_LIMIT',{}],['/ws/live-transmission','WS_LIMIT',{Upgrade:'websocket',Origin:origin}],['/api/state','API_LIMIT',{}]]){
 assert.equal((await run(path,{headers:{cookie,...headers}},{...env,[name]:deny})).status,429)
}
assert.equal((await run('/api/state',{headers:{cookie,'Sec-Fetch-Site':'cross-site'}})).status,403)
assert.equal((await run('/api/chat',{headers:{cookie,'Content-Length':'262145'}})).status,413)
assert.equal((await run('/api/state',{headers:{cookie}})).headers.get('cache-control'),'private, no-store')
assert.equal((await run('/api/state',{headers:{cookie}})).headers.get('x-frame-options'),'DENY')
console.log('Limits and headers OK')
const env2={GITHUB_TOKEN:'test',DEPLOY_SHA:'abc',AI:{run:async()=>({output_text:'[{"before":"ABC","after":"Żółć"}]'})}}
let calls=[]
globalThis.fetch=async (url,options)=>{
  calls.push([url.pathname,options.method,options.body])
  assert.equal(url.origin,'https://api.github.com')
  assert.equal(options.headers.Authorization,'Bearer test')
  if(url.pathname.endsWith('/Mitek_1')) return Response.json({id:1503904138,permissions:{push:true}})
  if(url.pathname.endsWith('/main'))return Response.json({sha:'abc',commit:{author:{name:'abc'},message:'ok'}})
  if(options.method==='PUT')return Response.json({commit:{html_url:'done'}})
  return Response.json({type:'file',content:btoa('ABC'),sha:'123',encoding:'base64'})
}
assert.equal((await sync({})).ok,false)
assert.equal((await sync(env2)).matching,true)
assert.equal((await sync({...env2,DEPLOY_SHA:'xyz'})).matching,false)
assert.equal(await github(env2,'/gh read README.md'),'ABC')
assert.match(await github(env2,'/gh edit README.md test'),/done/)
let sent=JSON.parse(calls.at(-1)[2])
assert.equal(sent.branch,'main')
assert.equal(sent.sha,'123')
assert.equal(Buffer.from(sent.content,'base64').toString(),'Żółć')
assert.match(await github(env2,'/github POST /issues {"title":"test"}'),/file/)
let count=calls.length
for(const path of ['/issues/../../other','/contents/%2e%2e/a','//evil.com','/contents/../a'])await github(env2,'/gh GET '+path)
for (const cmd of ['write .env.local no','read data/chat.json','edit src/.dev.vars no','GET /contents/.ssh/config','DELETE /git/refs/heads/main','PATCH /git/refs/heads/main {"force":true}','POST /git/trees {}','PUT /contents/file {"branch":"other"}']) {
  await github(env2,'/gh '+cmd)
}
assert.equal(count,calls.length)
globalThis.fetch=async()=>Response.json({message:'Conflict'},{status:409})
assert.match(await github(env2,'/gh write file hello'),/409/)
console.log('GitHub OK')
