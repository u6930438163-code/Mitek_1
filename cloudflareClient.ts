import type { Express } from 'express';

const endpoint = 'https://mitek-1.bastilla-u6930438163.workers.dev/api/studio/';
type Packet = { source:string; text:string; at:string };
type Status = { worker:Packet; github:Packet };

function packet(value: unknown): Packet {
  if (!value || typeof value !== 'object') throw Error('Invalid response');
  const {source,text,at}=value as Packet;
  if (typeof source !== 'string'||!source||source.length>150||typeof text !== 'string'||!text||
      text.length>32000||typeof at !== 'string'||!Number.isFinite(Date.parse(at))) throw Error('Invalid packet');
  return {source,text,at};
}

async function remote(input?:string) {
  const token=process.env.MITEK_API_TOKEN?.trim();
  if (!token || !/^[a-f0-9]{64}$/.test(token) || (process.env.SESSION_SECRET?.trim().length??0)<32)
    throw Error('CONFIG');
  const chat=input!==undefined;
  const response=await fetch(endpoint+(chat?'chat':'status'),{
    method:chat?'POST':'GET', redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000),
    headers:{Authorization:'Bearer '+token,Accept:'application/json','Content-Type':'application/json'},
    body:chat?JSON.stringify({text:input}):undefined,
  });
  if (!response.ok) throw Error('HTTP '+response.status);
  if (!response.headers.get('content-type')?.includes('application/json')) throw Error('Invalid response');
  const body=await response.json() as {worker?:unknown; github?:unknown;reply?:unknown};
  return body;
}

export async function cloudflare_get_status(): Promise<Status> {
  const data=await remote();
  return {worker:packet(data.worker),github:packet(data.github)};
}
export async function cloudflare_send_message(text:string) {
  if(typeof text!=='string'||!text.trim()||text.length>4000) throw Error('INPUT');
  return packet((await remote(text.trim())).reply);
}
export async function cloudflare_check_connection(){return (await cloudflare_get_status()).worker}
export async function github_check_deployment_revision(){return (await cloudflare_get_status()).github}

// Mount only after the existing operator session and request replay middleware.
export function mountCloudflare(app:Express,allowed:()=>boolean) {
  for(const name of ['status','chat','connection','revision'] as const) {
    const method=name==='chat'?'post':'get';
    app[method]('/api/cloudflare/'+name,async(req,res)=>{
      res.set('Cache-Control','private, no-store');
      if(!allowed()) {res.status(403).json({error:'Połączenia zewnętrzne zablokowane.'});return}
      try {
        if(name==='chat')res.json({reply:await cloudflare_send_message(req.body?.text)});
        else if(name==='connection')res.json({worker:await cloudflare_check_connection()});
        else if(name==='revision')res.json({github:await github_check_deployment_revision()});
        else res.json(await cloudflare_get_status());
      } catch(error) {
        const code=error instanceof Error?error.message:'';
        const message=code==='CONFIG'?'Sprawdź sekrety MITEK_API_TOKEN i SESSION_SECRET.':
          code==='INPUT'?'Wpisz od 1 do 4000 znaków.':
          code==='HTTP 401'?'Worker odrzucił token.':
          code==='HTTP 403'?'Operacja niedostępna dla tego połączenia.':
          code==='HTTP 429'?'Limit żądań. Spróbuj ponownie za minutę.':'Brak potwierdzonej odpowiedzi z Cloudflare.';
        res.status(code==='INPUT'?400:code==='HTTP 429'?429:code==='CONFIG'?503:502).json({error:message});
      }
    });
  }
}
