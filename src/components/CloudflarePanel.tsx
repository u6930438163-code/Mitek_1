import React,{useState,useRef,useEffect} from 'react';
import {shieldFetch} from '../core/clientShieldSession';
import {Send,RefreshCw,Maximize2,Minimize2} from 'lucide-react';

type Item={source:string;text:string;at:string};
export function CloudflarePanel(){
  const [items,setItems]=useState<Item[]>([]);
  const [busy,setBusy]=useState(false);
  const [expanded,toggle]=useState(false);
  const [draft,setDraft]=useState('');
  const [error,setError]=useState('');
  const feed=useRef<HTMLDivElement>(null);
  const pending=useRef(false);
  async function run(text?:string){
    if(pending.current)return;
    pending.current=true;
    setBusy(true);setError('');
    try{
      const response=await shieldFetch('/api/cloudflare/'+(text?'chat':'status'),text?{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text})
      }:{});
      const data=await response.json();
      if(!response.ok)throw Error(data.error||'Nie udało się potwierdzić połączenia.');
      const rows:Item[]=text?[{text,source:'Ty',at:new Date().toISOString()},data.reply]:[data.worker,data.github];
      if(rows.some(row=>typeof row?.text!=='string'))throw Error('Brak odczytu.');
      setItems(prev=>[...prev,...rows]);
      if(text)setDraft('');
    }catch(e){setError(e instanceof Error&&e.name==='Error'?e.message:'Nie udało się pobrać danych.')}
    finally{pending.current=false;setBusy(false)}
  }
  useEffect(()=>{void run()},[]);
  useEffect(()=>{feed.current?.lastElementChild?.scrollIntoView({block:'nearest'})},[items]);
  return <section className={(expanded?'fixed inset-0 z-50 h-[100dvh]':'h-full rounded-xl border border-white/10')+' flex min-h-0 flex-col bg-[#0b0d12]'}>
    <header className="flex items-center gap-2 border-b border-white/10 px-3 py-1">
      <a className="flex-1 text-sm font-bold text-cyan-300" href="https://mitek-1.bastilla-u6930438163.workers.dev/" target="_blank" rel="noopener noreferrer">Mitek_1 · Cloudflare ↗</a>
      <button className="p-2" aria-label="Odśwież stan" disabled={busy} onClick={()=>void run()}><RefreshCw size={18}/></button>
      <button className="p-2" aria-label={expanded?'Zwiń':'Rozwiń'} onClick={()=>toggle(!expanded)}>{expanded?<Minimize2 size={18}/>:<Maximize2 size={18}/>}</button>
    </header>
    <div ref={feed} className="flex-1 overflow-y-auto min-h-0 space-y-4 p-3" role="log">
      {items.map((m,i)=><div key={i} className="whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed">
        <div className="text-xs text-cyan-300">{m.source} · {new Date(m.at).toLocaleString('pl-PL')}</div>{m.text}
      </div>)}
    </div>
    {(busy||error)&&<p role="status" className="text-xs p-2 text-amber-200">{busy?'Pobieranie danych…':error}</p>}
    <form className="flex items-center gap-2 p-2" onSubmit={e=>{e.preventDefault();if(draft.trim())void run(draft.trim())}}>
      <textarea className="flex-1 min-w-0 p-2 rounded-lg bg-zinc-900 text-base" aria-label="Pytanie do Cloudflare" rows={1} maxLength={4000} placeholder="Zapytaj o wdrożenie…" value={draft} disabled={busy} onChange={e=>setDraft(e.target.value)}/>
      <button type="submit" className="rounded-lg p-3 bg-cyan-400 text-zinc-950 disabled:opacity-50" aria-label="Wyślij" disabled={busy||!draft.trim()}><Send size={18}/></button>
    </form>
  </section>
}
