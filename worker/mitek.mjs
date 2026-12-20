import app from './index.ts'
import { protect } from './protect.mjs'
import { live, studio } from './live.mjs'

const guarded=protect({
  fetch(req,env) {
    const path=new URL(req.url).pathname
    if(path.startsWith('/ws/'))return Response.json({error:'Brak podłączonego serwera VM.'},{status:503})
    return app.fetch(req,{...env,verifiedHandler:request=>live(request,env)})
  }
})

// Run at most once per isolate on first visit. Only non-sensitive results go to private KV.
let checked=false
async function verifyDeployment(env) {
  const sha=env.DEPLOY_SHA
  const kv=env.SHADOW_STATE_KV
  if(!kv || !/^[0-9a-f]{40}$/.test(sha))return
  const key='deploy-check-'+sha
  if(await kv.get(key))return
  const report={sha,at:new Date().toISOString(),status:null,chat:null,github:null,matching:null,pushPermission:null}
  const headers={Authorization:'Bearer '+env.MITEK_API_TOKEN,'Content-Type':'application/json'}
  const base='https://mitek-1.bastilla-u6930438163.workers.dev/api/studio/'
  try {
    const status=await studio(new Request(base+'status',{headers}),env)
    report.status=status.status
    const result=await status.json()
    const head=result.github?.text?.match(/main: ([a-f0-9]{40})/)?.[1]
    if(head)report.matching=head===sha
    const chat=await studio(new Request(base+'chat',{method:'POST',headers,body:JSON.stringify({text:'/status'})}),env)
    const response=await chat.json()
    report.chat=chat.ok && response.reply?.text?.includes(sha)===true
  } catch {report.studioError=true}
  if(env.GITHUB_TOKEN)try{
    const repo=await fetch('https://api.github.com/repos/u6930438163-code/Mitek_1',{
      redirect:'manual',signal:AbortSignal.timeout(8000),
      headers:{'User-Agent':'Mitek-1-deployment-check',Authorization:'Bearer '+env.GITHUB_TOKEN,Accept:'application/vnd.github+json'}
    })
    report.github=repo.status
    if(repo.ok){
      const data=await repo.json()
      if(data.id===1503904138 && typeof data.permissions?.push==='boolean')report.pushPermission=data.permissions.push
    }
  }catch(e){report.githubError=['TypeError','TimeoutError','AbortError'].includes(e?.name)?e.name:'request failed'}
  await kv.put(key,JSON.stringify(report),{expirationTtl:86400})
}

export default {
  async fetch(req,env,ctx) {
    if(!checked && req.method==='GET' && new URL(req.url).pathname==='/' && ctx?.waitUntil) {
      checked=true
      ctx.waitUntil(verifyDeployment(env).catch(()=>{checked=false}))
    }
    if(new URL(req.url).pathname.startsWith('/api/studio/')) {
      try { return await studio(req,env) } catch {return new Response(null,{status:503})}
    }
    return guarded.fetch(req,env)
  }
}
