import assert from 'node:assert/strict'
import {mountCloudflare,cloudflare_get_status,cloudflare_send_message,resolveCloudflareWorkerUrl} from './cloudflareClient.ts'
process.env.MITEK_API_TOKEN='a'.repeat(64)
process.env.CLOUDFLARE_WORKER_URL='https://mitek-1.bastilla-u6930438163.workers.dev'
process.env.CLOUDFLARE_ACCOUNT_ID='8b4fc8cc0b4ff64c37b130683d86face'
let calls=0
const packet={at:new Date().toISOString(),text:'test',source:'test'}
globalThis.fetch=async (url,options)=>{
  calls++
  assert.equal(options.redirect,'error')
  assert.equal(options.headers.Authorization,'Bearer '+process.env.MITEK_API_TOKEN)
  assert.equal(url,'https://mitek-1.bastilla-u6930438163.workers.dev/api/studio/'+(options.method==='POST'?'chat':'status'))
  if(options.method==='POST')assert.deepEqual(JSON.parse(options.body),{text:'/status'})
  return Response.json({worker:packet,github:packet,reply:packet,privateField:'ignored'})
}
assert.deepEqual(await cloudflare_get_status(),{worker:packet,github:packet})
assert.deepEqual(await cloudflare_send_message('/status'),packet)
// Also accept 32-char strong alphanumeric tokens
process.env.MITEK_API_TOKEN='TestTokenValue1234567890ABCDEFGH'
assert.deepEqual(await cloudflare_get_status(),{worker:packet,github:packet})
await assert.rejects(cloudflare_send_message('a'.repeat(4001)),/INPUT/)
assert.equal(calls,3)
const routes={}
const add=(path,fn)=>routes[path]=fn
mountCloudflare({get:add,post:add},()=>false)
let code
let payload
await routes['/api/cloudflare/status']({},{set(){},status(s){code=s;return this},json(){}})
assert.equal(code,403)
await routes['/api/cloudflare/config']({},{set(){},json(data){payload=data}})
assert.equal(payload.accountId,'8b4fc8cc0b4ff64c37b130683d86face')
assert.equal(payload.workerUrl,'https://mitek-1.bastilla-u6930438163.workers.dev')
assert.equal(payload.tokenConfigured,true)
assert.equal('token' in payload,false)
assert.equal(calls,3)
// SSRF validation rejects non-Cloudflare or loopback URLs
assert.throws(()=>resolveCloudflareWorkerUrl('http://127.0.0.1:8787'),/CONFIG/)
assert.throws(()=>resolveCloudflareWorkerUrl('https://evil.example.com'),/CONFIG/)
globalThis.fetch=async()=>Response.json({error:'private'},{status:401})
await assert.rejects(cloudflare_get_status(),/HTTP 401/)
globalThis.fetch=async()=>Response.json({worker:{text:'no evidence'}})
await assert.rejects(cloudflare_get_status(),/Invalid/)
process.env.MITEK_API_TOKEN='too-short'
await assert.rejects(cloudflare_get_status(),/CONFIG/)
delete process.env.MITEK_API_TOKEN
await assert.rejects(cloudflare_get_status(),/CONFIG/)
console.log('Cloudflare Studio client tests passed')
