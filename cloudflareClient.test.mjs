import assert from 'node:assert/strict'
import {mountCloudflare,cloudflare_get_status,cloudflare_send_message} from './cloudflareClient.ts'
process.env.MITEK_API_TOKEN='a'.repeat(64)
process.env.SESSION_SECRET='b'.repeat(64)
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
await assert.rejects(cloudflare_send_message('a'.repeat(4001)),/INPUT/)
assert.equal(calls,2)
const routes={}
const add=(path,fn)=>routes[path]=fn
mountCloudflare({get:add,post:add},()=>false)
let code
await routes['/api/cloudflare/status']({},{set(){},status(s){code=s;return this},json(){}})
assert.equal(code,403)
assert.equal(calls,2)
globalThis.fetch=async()=>Response.json({error:'private'},{status:401})
await assert.rejects(cloudflare_get_status(),/HTTP 401/)
globalThis.fetch=async()=>Response.json({worker:{text:'no evidence'}})
await assert.rejects(cloudflare_get_status(),/Invalid/)
delete process.env.SESSION_SECRET
await assert.rejects(cloudflare_get_status(),/CONFIG/)
console.log('Cloudflare Studio client tests passed')
