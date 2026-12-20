import React, { useEffect, useState } from 'react';
import { Cpu, MessageSquare, PanelLeft, PanelLeftClose, Terminal, X } from 'lucide-react';
import { MitekAiChatWorkspace } from './components/MitekAiChatWorkspace';
import {shieldFetch} from './core/clientShieldSession'
import type {NikolaChatMessage,ChatSendPayload} from './types/transmission'
type WorkspaceTab = 'chat' | 'terminal' | 'machine';

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'chat', label: 'Czat SI', icon: MessageSquare },
  { id: 'terminal', label: 'Terminal Linux', icon: Terminal },
  { id: 'machine', label: 'Maszyna VM', icon: Cpu },
];

type Packet={source:string;text:string;at:string;role?:string}
function message(m:Packet):NikolaChatMessage {
  return {id:crypto.randomUUID(),role:m.role==='user'?'user':'nikola',senderName:m.source,content:m.text,ts:m.at||'',widgets:[],attachments:[],avatarKey:m.role==='user'?'avatar_operator':'avatar_nikola'}
}
async function request(path:string,body?:object){
  const res=await shieldFetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
  if(res.status===401){location.replace('/');throw Error('Sesja wygasła.')}
  if(!res.ok)throw Error(res.status===429?'Limit żądań. Spróbuj za minutę.':'Nie potwierdzono operacji. HTTP '+res.status)
  return res.json()
}
export default function WorkerWorkspace(){
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('chat');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [externalDraft, setExternalDraft] = useState<string | null>(null);


  const [messages,setMessages]=useState<NikolaChatMessage[]>([])
  const [archive,setArchive]=useState<NikolaChatMessage[]|null>(null)
  const [chatSending,busy]=useState(true)
  const [errorMessage,setError]=useState<string|null>(null)
  const [syncNotice,note]=useState('')
  const [syncing,setSyncing]=useState(false)
  const clearError=()=>setError(null)
  const offline=()=>setError('Brak podłączonego serwera VM. Nie wykonano polecenia.')
  const state={endpoint:{stationName:'Mitek_1',vmName:'VM offline'},chatMessages:archive??messages}
  const provisioningVm=false,isRunning=false,wsLabel='Brak połączenia'
  const sendPower=offline,provisionMitek1Vm=offline
  useEffect(()=>{
    let active=true
    request('history').then(d=>{if(active)setMessages(d.items.map(message))})
      .catch(()=>{if(active)setError('Nie udało się odczytać historii.')}).finally(()=>{if(active)busy(false)})
    return ()=>{active=false}
  },[])
  async function sendChatMessage(payload:ChatSendPayload){
    if(chatSending)return {ok:false}
    busy(true);clearError();note('')
    try{
      if(payload.text==='/wyloguj'){await fetch('/_logout',{method:'POST'});location.replace('/');return {ok:true}}
      if(payload.text==='/archiwum'){
        const data=await request('archive')
        setArchive(data.items.map(message));note('Archiwum · dane niezweryfikowane. Wpisz /czat, aby wrócić.')
      }else if(payload.text==='/czat'){setArchive(null)}
      else{
        setArchive(null)
        const data=await request('chat/send',{text:payload.text,runAsRoot:payload.runAsRoot})
        setMessages(prev=>[...prev,message(data.user),message(data.reply)])
        if(!data.saved)setError('Nie potwierdzono zapisu historii.')
      }
      return {ok:true}
    }catch(e){setError((e as Error).message);return {ok:false}}
    finally{busy(false)}
  }
  async function clearChat(){
    if(archive){setArchive(null);note('');return}
    if(!confirm('Wyczyścić czat? Archiwum pozostanie bez zmian.'))return
    try{await request('chat/clear',{});setMessages([]);note('')}catch(e){setError((e as Error).message)}
  }
  async function triggerSync(){
    setSyncing(true);clearError()
    try{note((await request('github/sync',{})).text)}catch(e){setError((e as Error).message)}finally{setSyncing(false)}
  }
  const handleQuickPrompt = (promptText: string) => {
    setActiveTab('chat');
    setExternalDraft(promptText);
    setSidebarOpen(false);
  };

  return (
    <div className="flex h-[100dvh] w-full flex-col bg-[#090a0c] text-zinc-100 overflow-hidden">
      {/* Strict 3-Zone Top Bar */}
      <header className="flex items-center justify-between gap-2 sm:gap-5 border-b border-white/10 bg-[#0b0d12] px-2 py-1 sm:px-3.5 sm:py-1.5 shrink-0 min-w-0">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <button
            type="button"
            aria-label={sidebarOpen ? 'Ukryj panel boczny' : 'Pokaż panel boczny'}
            aria-expanded={sidebarOpen}
            title={sidebarOpen ? 'Ukryj panel boczny' : 'Pokaż panel boczny'}
            onClick={() => setSidebarOpen((open) => !open)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-zinc-300 hover:text-zinc-100 hover:bg-white/5 cursor-pointer shrink-0"
          >
            {sidebarOpen ? (
              <>
                <X className="h-4 w-4 lg:hidden" />
                <PanelLeftClose className="hidden h-4 w-4 lg:block" />
              </>
            ) : (
              <PanelLeft className="h-4 w-4" />
            )}
          </button>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('chat');
            }}
            className="font-display text-sm sm:text-base font-bold tracking-tight text-zinc-100 truncate min-w-0"
          >
            Mitek_1 Linux SI
          </a>
        </div>

        <nav aria-label="Nawigacja główna" className="hidden md:flex items-center gap-4 lg:gap-6 shrink-0">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer pb-0.5 border-b-2 ${
                  active
                    ? 'text-zinc-100 border-cyan-400'
                    : 'text-zinc-400 border-transparent hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            disabled={provisioningVm}
            onClick={() =>
              void provisionMitek1Vm()
            }
            className="rounded-lg bg-cyan-400 px-2.5 py-1 text-[11px] sm:px-3 sm:py-1.5 sm:text-xs font-semibold text-zinc-950 hover:bg-cyan-300 disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {provisioningVm ? (
              'Podłączanie…'
            ) : (
              <>
                <span className="sm:hidden">Nowa VM</span>
                <span className="hidden sm:inline">Nowa VM na Mitek_1</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <nav
        aria-label="Nawigacja mobilna"
        className="flex md:hidden items-center gap-1 border-b border-white/10 bg-[#0b0d12] px-2 py-1 overflow-x-auto no-scrollbar shrink-0"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-cyan-400 text-zinc-950 font-semibold' : 'text-zinc-300 hover:bg-white/5'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Main Workspace Grid */}
      <div
        className={`relative flex-1 min-h-0 grid grid-cols-1 ${
          sidebarOpen ? 'lg:grid-cols-[272px_minmax(0,1fr)]' : 'lg:grid-cols-1'
        }`}
      >
        {sidebarOpen && (
          <div
            aria-hidden="true"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          />
        )}
        {/* Sidebar */}
        <aside
          className={`${
            sidebarOpen
              ? 'fixed inset-y-0 left-0 z-40 w-[272px] pt-14 lg:pt-4 lg:static lg:block'
              : 'hidden'
          } border-r border-white/10 bg-[#0b0d12] p-4 overflow-y-auto scroll-touch-y space-y-6`}
        >
          {/* Connected Machine Summary */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold text-zinc-300">Maszyna VM</h2>
            <dl className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Statek</dt>
                <dd className="font-mono text-zinc-100">{state.endpoint.stationName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Maszyna</dt>
                <dd className="font-mono text-zinc-100 truncate">{state.endpoint.vmName}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Zasilanie</dt>
                <dd className={isRunning ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
                  Brak danych
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Łącze</dt>
                <dd className="text-zinc-200">{wsLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Zasoby</dt>
                <dd className="font-mono tabular-nums text-zinc-200">
                  Brak danych
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">GPU VRAM</dt>
                <dd className="font-mono tabular-nums text-zinc-200">
                  Brak danych
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Tryb</dt>
                <dd className="font-mono text-emerald-400 font-medium">
                  Brak danych
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Uprawnienia</dt>
                <dd className="font-mono text-cyan-300 truncate">
                  Brak danych
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-zinc-400">Zadanie</dt>
                <dd className="font-mono text-zinc-200 truncate">
                  Brak danych
                </dd>
              </div>
            </dl>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => void sendPower()}
                className="rounded-lg border border-white/10 bg-[#141821] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] whitespace-nowrap cursor-pointer"
              >
                {isRunning ? 'Restartuj' : 'Uruchom'}
              </button>
              <button
                type="button"
                disabled={!isRunning}
                onClick={() => void sendPower()}
                className="rounded-lg border border-white/10 bg-[#141821] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                Zatrzymaj
              </button>
            </div>

            <button
              type="button"
              disabled={syncing}
              onClick={() => void triggerSync()}
              className="w-full rounded-lg border border-white/10 bg-[#141821] px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-[#1c222e] disabled:opacity-45 whitespace-nowrap cursor-pointer"
            >
              {syncing ? 'Synchronizowanie…' : 'Sprawdź GitHub'}
            </button>
          </div>

          <hr className="border-white/10" />

          {/* Built-in AI Model & Shortcuts */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold text-zinc-300">Wbudowany model SI</h2>
            <p className="font-mono text-[11px] text-cyan-300 break-words leading-relaxed">
              Cloudflare Workers AI
            </p>
            <p className="text-xs text-zinc-400 leading-relaxed">
              SI wybiera źródło danych. Wpisz /archiwum, aby zobaczyć poprzednie rozmowy.
            </p>

            <div className="space-y-1.5 pt-1">
              <div className="text-xs font-medium text-zinc-300">Szybkie pytania do SI</div>
              {[
                'Opisz nową maszynę wirtualną na statku Mitek_1.',
                '/root uname -a',
                '/root kstatus',
                '/root free -h',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleQuickPrompt(prompt)}
                  className="w-full text-left rounded-lg border border-white/8 bg-[#12161f] px-3 py-2 text-xs text-zinc-300 hover:border-cyan-400/40 hover:text-zinc-100 truncate cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex flex-col min-w-0 min-h-0 p-0 sm:p-1.5 gap-1 bg-[#090a0c]">
          {(errorMessage || syncNotice) && (
            <div
              role="status"
              className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-2.5 text-xs shrink-0 ${
                errorMessage
                  ? 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                  : 'border-cyan-500/30 bg-[#101924] text-cyan-200'
              }`}
            >
              <span>{errorMessage ?? syncNotice}</span>
              {errorMessage && (
                <button
                  type="button"
                  onClick={clearError}
                  className="text-xs font-medium underline underline-offset-2 whitespace-nowrap cursor-pointer"
                >
                  Zamknij
                </button>
              )}
            </div>
          )}

          <div className="flex-1 min-h-0">
            {activeTab === 'chat' && (
              <MitekAiChatWorkspace
                state={state} verified
                chatSending={chatSending}
                onSendChatMessage={sendChatMessage}
                onClearChat={clearChat}
                externalDraft={externalDraft}
                onConsumeExternalDraft={() => setExternalDraft(null)}
              />
            )}

            {activeTab !== 'chat' && (
              <section className="h-full overflow-auto rounded-xl border border-white/10 bg-[#0d1016] p-5">
                <h2 className="font-display font-semibold">{activeTab==='terminal'?'Terminal Linux':'Maszyna VM'}</h2>
                <p className="mt-3 text-sm text-zinc-400">Brak połączenia z serwerem VM. Terminal i telemetria są niedostępne.</p>
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
