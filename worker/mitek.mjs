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

export default {
  async fetch(req,env) {
    if(new URL(req.url).pathname.startsWith('/api/studio/')) {
      try { return await studio(req,env) } catch {return new Response(null,{status:503})}
    }
    return guarded.fetch(req,env)
  }
}
