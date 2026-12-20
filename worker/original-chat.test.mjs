import assert from 'node:assert/strict'
import worker from './mitek.mjs'
import {shieldFetch} from '../src/core/clientShieldSession.ts'
const origin='https://mitek-1.bastilla-u6930438163.workers.dev'
const secret=crypto.randomUUID()
const limiter={limit: async()=>({success:true})}
const cache=new Map()
let calls=0
const env={AI:{async run(model,{input}){
  calls++
  assert.equal(model,'@cf/openai/gpt-oss-20b')
  assert.equal(input,'Porozmawiajmy o VM i Linuxie')
  return {output:[{type:'message',content:[{type:'output_text',text:'chat-test-ok'}]}]}
}},LOGIN:limiter,CHAT_LIMIT:limiter,API_LIMIT:limiter,WS_LIMIT:limiter,SHADOW_ADMIN_TOKEN:secret,DEPLOY_SHA:'a'.repeat(40),SHADOW_STATE_KV:{get:async(k,t)=>cache.has(k)?(t==='json'?JSON.parse(cache.get(k)):cache.get(k)):null,put:async(k,v)=>cache.set(k,v)}}
const call=(path,init={})=>worker.fetch(new Request(origin+path,init),env)
const body=new URLSearchParams({key:secret}).toString()
const r=await call('/_login',{method:'POST',headers:{Origin:origin,'Content-Length':String(body.length),'Content-Type':'application/x-www-form-urlencoded'},body})
assert.equal(r.status,303)
const cookie=r.headers.get('set-cookie').split(';')[0]
globalThis.window={location:new URL(origin+'/'),dispatchEvent(){}}
globalThis.fetch=async (path,init)=>{
 if(!path.startsWith('/api/'))throw Error('Network disabled')
 const headers=new Headers(init.headers)
 headers.set('Cookie',cookie)
 if(init.method==='POST')headers.set('Origin',origin)
 const res=await call(path,{...init,headers})
 console.log(path,res.status)
 return res
}
const send=async(path,payload)=>{
 const res=await shieldFetch('/api/'+path,payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})
 assert.equal(res.status,200)
 return res.json()
}

const before=await send('state')
const result=await send('chat/send',{text:'Porozmawiajmy o VM i Linuxie',runAsRoot:false})
assert.equal(result.reply.content,'chat-test-ok')
assert.equal(calls,1)
const after=await send('state')
assert.equal(after.state.chatMessages.at(-1).content,'chat-test-ok')
assert.ok(cache.has('shadow:lambda_os:vm_state:v1'))
console.log('Original chat and history OK')
