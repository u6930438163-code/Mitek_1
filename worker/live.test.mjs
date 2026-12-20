import {answer,live,studio} from './live.mjs'
import assert from 'node:assert/strict'
const env={DEPLOY_SHA:'a'.repeat(40),AI:{run:async()=>({output_text:'Prędkość 200 km/s. Zapisano zmiany.'})}}
assert.equal((await answer(env,'Co wiesz?')).source,'Brak źródła')
assert.match((await answer(env,'/root uptime')).text,/Nie wykonano/)
assert.match((await answer(env,'Parametry VM')).text,/Brak połączenia/)
assert.ok(!(await answer(env,'/status')).text.includes('A97'))
globalThis.fetch=async()=>Response.json({sha:env.DEPLOY_SHA})
assert.match((await answer(env,'/gh status')).text,/Wersje są zgodne/)
globalThis.fetch=async()=>Response.json({sha:'b'.repeat(40)})
assert.match((await answer(env,'/gh status')).text,/różnią/)
globalThis.fetch=async()=>new Response(null,{status:401})
assert.match((await answer(env,'/gh status')).text,/HTTP 401/)
const api=(path,data)=>live(new Request('https://localhost/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{}),env)
assert.equal((await api('kernel/exec',{cmd:'uptime'})).status,404)
const kv=new Map()
env.SHADOW_STATE_KV={get:async k=>kv.get(k),put:async(k,v)=>kv.set(k,JSON.parse(v))}
kv.set('shadow:lambda_os:vm_state:v1',{chatMessages:[{text:'Historia'}]})
assert.equal((await (await api('history')).json()).items.length,0)
assert.equal((await (await api('chat/send',{text:'/status'})).json()).saved,true)
assert.equal((await (await api('history')).json()).items.length,2)
await api('chat/clear',{})
assert.equal((await (await api('archive')).json()).items[0].text,'Historia')
console.log('Verified sources OK')

const token='a'.repeat(64)
const allow={limit:async()=>({success:true})}
const studioEnv={...env,API_LIMIT:allow,CHAT_LIMIT:allow,MITEK_API_TOKEN:token}
const invoke=(text,secret=token)=>studio(new Request('https://mitek-1.bastilla-u6930438163.workers.dev/api/studio/chat',{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},body:JSON.stringify({text})}),studioEnv)
assert.equal((await invoke('/status','b'.repeat(64))).status,401)
assert.equal((await invoke('/gh write README.md something')).status,403)
assert.equal((await invoke('/root ls')).status,403)
assert.equal((await invoke('/status')).status,200)
assert.equal((await (await invoke('hej')).json()).reply.source,'Brak źródła')
console.log('Studio OK')
