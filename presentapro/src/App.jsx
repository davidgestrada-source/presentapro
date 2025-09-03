\
import React, { useEffect, useMemo, useRef, useState } from "react";

/** Storage helper */
const store = {
  get(key, fallback) {
    try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch { return fallback; }
  },
  set(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
};

/** Types
 * @typedef {{ id:string, title:string, season?:string, createdAt:string, slides: Slide[] }} Presentation
 * @typedef {{ id:string, title:string, layout:string, notes?:string, quote?:string, blocks: MediaBlock[] }} Slide
 * @typedef {{ id:string, kind:'image'|'video', src:string, name?:string }} MediaBlock
 */

const LAYOUTS = [
  { key:"titleOnly", name:"Solo título" },
  { key:"fullImage", name:"Imagen completa" },
  { key:"imageLeft_textRight", name:"Imagen izq / Texto der" },
  { key:"imageRight_textLeft", name:"Texto izq / Imagen der" },
  { key:"twoImages", name:"Dos imágenes" },
  { key:"threeImagesRow", name:"Tres en fila" },
  { key:"centeredImage", name:"Imagen centrada" },
  { key:"mosaicTall", name:"Mosaico alto" },
  { key:"quoteCenter", name:"Cita centrada" },
];

export default function App(){
  const [user, setUser] = useState(() => store.get("user", null));
  const [route, setRoute] = useState(user ? "home" : "landing"); // landing | home | history | new | slides
  const [presentations, setPresentations] = useState(() => store.get("presentations", /** @type {Presentation[]} */([])));
  const [activeId, setActiveId] = useState(null);
  useEffect(() => store.set("user", user), [user]);
  useEffect(() => store.set("presentations", presentations), [presentations]);

  const active = useMemo(() => presentations.find(p => p.id===activeId) || null, [presentations, activeId]);

  return (
    <div className="min-h-screen text-neutral-900">
      <Header
        user={user}
        onLogoClick={()=>setRoute(user ? "home":"landing")}
        onLogout={()=>{ setUser(null); setRoute("landing"); }}
      />
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Card>
          {route==="landing" && <Landing onLogin={(u)=>{ setUser(u); setRoute("home"); }} />}
          {route==="home" && user && (
            <Home
              presentations={presentations}
              onGoNew={()=>setRoute("new")}
              onGoHistory={()=>setRoute("history")}
              onGoSlides={(id)=>{ setActiveId(id); setRoute("slides"); }}
            />
          )}
          {route==="history" && user && (
            <HistoryView
              items={presentations}
              onBack={()=>setRoute("home")}
              onOpen={(id)=>{ setActiveId(id); setRoute("slides"); }}
              onDelete={(id)=>setPresentations(prev=>prev.filter(p=>p.id!==id))}
            />
          )}
          {route==="new" && user && (
            <NewPresentation
              onCancel={()=>setRoute("home")}
              onCreate={(p)=>{ setPresentations(prev=>[p, ...prev]); setActiveId(p.id); setRoute("slides"); }}
            />
          )}
          {route==="slides" && user && active && (
            <SlidesEditor
              presentation={active}
              onBack={()=>setRoute("home")}
              onChange={(updated)=>setPresentations(prev=>prev.map(p=>p.id===updated.id?updated:p))}
            />
          )}
        </Card>
      </main>
    </div>
  );
}

function Header({ user, onLogoClick, onLogout }){
  return (
    <div className="border-b bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <button onClick={onLogoClick} className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-2xl bg-black text-white grid place-content-center shadow"><span className="font-bold text-xs">PP</span></div>
          <span className="font-semibold tracking-tight">PresentaPro</span>
        </button>
        {user ? (
          <div className="flex items-center gap-3">
            <span className="text-sm text-neutral-500">{user.email}</span>
            <button onClick={onLogout} className="rounded-2xl border px-3 py-2 text-sm hover:bg-neutral-50">Salir</button>
          </div>
        ):null}
      </div>
    </div>
  );
}

function Card({children}){ return <div className="rounded-2xl border bg-white shadow-sm">{children}</div>; }

/* Landing: imagen full screen + login */
function Landing({ onLogin }){
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [error,setError]=useState("");
  function submit(e){ e.preventDefault(); if(!email||!password){ setError("Rellena email y contraseña"); return; } onLogin({email}); }
  return (
    <div className="relative h-[70vh] overflow-hidden rounded-2xl">
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1496302662116-35cc4f36df92?q=80&w=1600&auto=format&fit=crop')] bg-cover bg-center" />
      <div className="absolute inset-0 bg-black/30" />
      <div className="relative z-10 grid h-full place-items-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border bg-white/95 p-6 shadow">
          <h1 className="mb-4 text-xl font-semibold">Bienvenido</h1>
          <div className="mb-3">
            <label className="mb-1 block text-sm">Email</label>
            <input value={email} onChange={e=>setEmail(e.target.value)} type="email" className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-black" placeholder="tu@email.com"/>
          </div>
          <div className="mb-4">
            <label className="mb-1 block text-sm">Contraseña</label>
            <input value={password} onChange={e=>setPassword(e.target.value)} type="password" className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-black" placeholder="••••••••"/>
            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
          </div>
          <button className="w-full rounded-2xl bg-black px-4 py-2 text-white">Entrar</button>
        </form>
      </div>
    </div>
  );
}

/* Home / Dashboard */
function Home({ onGoHistory, onGoNew, presentations, onGoSlides }){
  return (
    <div className="grid gap-6 p-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Action title="Histórico de presentaciones" onClick={onGoHistory} />
        <Action title="Nueva presentación" onClick={onGoNew} />
        <Action title="Seguir editando" onClick={()=>{ if(presentations.length) onGoSlides(presentations[0].id); }} />
      </div>

      <div>
        <h2 className="mb-3 text-lg font-medium">Últimas presentaciones</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {presentations.slice(0,6).map(p=>(
            <button key={p.id} onClick={()=>onGoSlides(p.id)} className="rounded-2xl border bg-white p-4 text-left hover:shadow">
              <div className="mb-2 flex items-center justify-between">
                <span className="line-clamp-1 font-medium">{p.title}</span>
                <span className="text-xs text-neutral-500">{new Date(p.createdAt).toLocaleDateString()}</span>
              </div>
              <p className="line-clamp-2 text-sm text-neutral-600">{p.season ? `Temporada: ${p.season}` : "Sin temporada"}</p>
            </button>
          ))}
          {!presentations.length && (<div className="rounded-2xl border bg-white p-6 text-sm text-neutral-500">Crea la primera con “Nueva presentación”.</div>)}
        </div>
      </div>
    </div>
  );
}
function Action({title,onClick}){ return <button onClick={onClick} className="rounded-2xl border bg-white p-4 text-left hover:shadow">{title}</button>; }

/* Histórico (cascada) */
function HistoryView({ items, onBack, onOpen, onDelete }){
  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Histórico</h2>
        <button onClick={onBack} className="rounded-2xl border px-3 py-2 text-sm hover:bg-neutral-50">Volver</button>
      </div>
      <div className="columns-1 gap-12 md:columns-2 lg:columns-3">
        {items.map(p=>(
          <div key={p.id} className="mb-12 break-inside-avoid rounded-2xl border bg-white p-3 shadow-sm">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-neutral-200"><HistoryThumb presentation={p}/></div>
            <div className="mt-3 flex items-start justify-between gap-2">
              <div>
                <div className="font-medium leading-tight">{p.title}</div>
                <div className="text-xs text-neutral-500">{new Date(p.createdAt).toLocaleDateString()} {p.season && `• ${p.season}`}</div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={()=>onOpen(p.id)} className="rounded-xl bg-black px-3 py-2 text-xs text-white">Abrir</button>
                <button onClick={()=>onDelete(p.id)} className="rounded-xl border px-3 py-2 text-xs text-red-600 hover:bg-red-50">Borrar</button>
              </div>
            </div>
          </div>
        ))}
        {!items.length && (<div className="rounded-2xl border bg-white p-6 text-sm text-neutral-500">No hay presentaciones guardadas.</div>)}
      </div>
    </div>
  );
}
function HistoryThumb({ presentation }){
  const first = presentation.slides.find(s=>s.blocks.length);
  const src = first?.blocks[0]?.src;
  if(!src) return <div className="h-full w-full" />;
  const isVideo = first.blocks[0].kind === "video";
  return isVideo ? <video src={src} className="h-full w-full object-cover" muted autoPlay loop playsInline /> : <img src={src} className="h-full w-full object-cover" />;
}

/* Nueva presentación */
function NewPresentation({ onCancel, onCreate }){
  const [title,setTitle]=useState(""); const [season,setSeason]=useState(""); const [description,setDescription]=useState("");
  return (
    <div className="grid gap-4 p-4 md:grid-cols-2">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold">Nueva presentación</h2>
        <p className="text-sm text-neutral-600">Nombre, temporada y empieza a añadir slides.</p>
      </div>
      <div className="rounded-2xl border bg-white p-4">
        <div className="mb-3"><label className="mb-2 block text-sm font-medium">Título</label><input value={title} onChange={e=>setTitle(e.target.value)} className="w-full rounded-xl border px-3 py-2 focus:ring-2 focus:ring-black" placeholder="Presentación Cliente X"/></div>
        <div className="mb-3"><label className="mb-2 block text-sm font-medium">Temporada</label><input value={season} onChange={e=>setSeason(e.target.value)} className="w-full rounded-xl border px-3 py-2 focus:ring-2 focus:ring-black" placeholder="SS25 / FW25 / Resort…"/></div>
        <div className="mb-4"><label className="mb-2 block text-sm font-medium">Descripción (opcional)</label><textarea value={description} onChange={e=>setDescription(e.target.value)} className="w-full rounded-xl border px-3 py-2 focus:ring-2 focus:ring-black" rows={3} placeholder="Objetivo, notas…"/></div>
        <div className="flex items-center gap-2">
          <button onClick={onCancel} className="rounded-2xl border px-4 py-2 text-sm hover:bg-neutral-50">Cancelar</button>
          <button onClick={()=>{
            if(!title.trim()) return;
            /** @type {Presentation} */
            const p = { id:crypto.randomUUID(), title:title.trim(), season:season.trim(), description:description.trim(), createdAt:new Date().toISOString(), slides:[] };
            onCreate(p);
          }} className="inline-flex items-center gap-2 rounded-2xl bg-black px-4 py-2 text-sm text-white">Empezar</button>
        </div>
      </div>
    </div>
  );
}

/* Slides editor */
function SlidesEditor({ presentation, onBack, onChange }){
  const [p,setP]=useState(presentation);
  const [selected,setSelected]=useState(presentation.slides[0]?.id || null);
  useEffect(()=>{ setP(presentation); setSelected(presentation.slides[0]?.id||null); }, [presentation.id]);
  useEffect(()=>onChange(p), [p]);
  function addSlide(layout){
    /** @type {Slide} */
    const s = { id:crypto.randomUUID(), title:`Slide ${p.slides.length+1}`, layout, notes:"", quote: layout==="quoteCenter" ? "“Escribe tu cita aquí”" : "", blocks:[] };
    setP(prev=>({...prev, slides:[...prev.slides, s]})); setSelected(s.id);
  }
  function move(id,dir){
    setP(prev=>{ const arr=[...prev.slides]; const idx=arr.findIndex(s=>s.id===id); const ni=idx+dir; if(ni<0||ni>=arr.length) return prev; [arr[idx],arr[ni]]=[arr[ni],arr[idx]]; return {...prev, slides:arr}; });
  }
  function remove(id){ setP(prev=>({...prev, slides: prev.slides.filter(s=>s.id!==id)})); if(selected===id) setSelected(null); }
  const current = p.slides.find(s=>s.id===selected) || null;

  return (
    <div className="grid gap-4 p-4 lg:grid-cols-[280px,1fr]">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button onClick={onBack} className="rounded-2xl border px-3 py-2 text-sm hover:bg-neutral-50">Volver</button>
          <span className="text-sm text-neutral-500">Guardado automático</span>
        </div>
        <div className="rounded-2xl border bg-white p-3">
          <div className="mb-2 text-sm font-medium">Añadir slide</div>
          <div className="grid grid-cols-2 gap-2">
            {LAYOUTS.map(l=>(
              <button key={l.key} onClick={()=>addSlide(l.key)} className="rounded-xl border p-2 text-left hover:bg-neutral-50">
                <div className="mb-1 aspect-video w-full overflow-hidden rounded-lg bg-neutral-100"><Thumb layoutKey={l.key}/></div>
                <div className="text-xs text-neutral-700 line-clamp-1">{l.name}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border bg-white">
          <div className="border-b p-3 text-sm font-medium">Slides ({p.slides.length})</div>
          <div className="max-h-[50vh] overflow-auto p-2">
            {p.slides.map(s=>(
              <button key={s.id} onClick={()=>setSelected(s.id)} className={`mb-2 w-full rounded-xl border p-2 text-left ${selected===s.id?'ring-2 ring-black':''}`}>
                <div className="mb-1 flex items-center justify-between text-xs"><span>{s.title}</span><span className="text-neutral-500">{s.layout}</span></div>
                <div className="aspect-video w-full overflow-hidden rounded-lg bg-neutral-100"><Thumb layoutKey={s.layout}/></div>
                <div className="mt-2 flex items-center gap-2">
                  <SmallBtn onClick={(e)=>{e.stopPropagation(); move(s.id,-1);}}>←</SmallBtn>
                  <SmallBtn onClick={(e)=>{e.stopPropagation(); move(s.id, 1);}}>→</SmallBtn>
                  <SmallBtn onClick={(e)=>{e.stopPropagation(); remove(s.id);}}>Borrar</SmallBtn>
                </div>
              </button>
            ))}
            {!p.slides.length && <div className="p-3 text-sm text-neutral-500">Aún no hay slides. Añade la primera arriba.</div>}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-2xl border bg-white p-4">
          <div className="mb-3 grid gap-2 md:grid-cols-2">
            <div><label className="mb-1 block text-xs">Título presentación</label><input value={p.title} onChange={e=>setP(prev=>({...prev, title:e.target.value}))} className="w-full rounded-xl border px-3 py-2"/></div>
            <div><label className="mb-1 block text-xs">Temporada</label><input value={p.season||''} onChange={e=>setP(prev=>({...prev, season:e.target.value}))} className="w-full rounded-xl border px-3 py-2"/></div>
          </div>
        </div>

        <div className="rounded-2xl border bg-white p-4">
          {current ? (
            <>
              <div className="mb-3 grid items-center justify-between gap-2 sm:flex">
                <div className="text-sm font-medium">{current.title}</div>
                <div className="flex items-center gap-2">
                  <input type="text" value={current.title} onChange={e=>setP(prev=>({...prev, slides: prev.slides.map(s=>s.id===current.id?{...s,title:e.target.value}:s)}))} className="rounded-xl border px-3 py-2 text-sm"/>
                  <select value={current.layout} onChange={e=>setP(prev=>({...prev, slides: prev.slides.map(s=>s.id===current.id?{...s,layout:e.target.value}:s)}))} className="rounded-xl border px-3 py-2 text-sm">
                    {LAYOUTS.map(l=> <option key={l.key} value={l.key}>{l.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="mb-4 grid gap-3 md:grid-cols-3">
                <div className="md:col-span-2">
                  <div className="aspect-video w-full overflow-hidden rounded-xl border bg-neutral-50">
                    <SlideCanvas slide={current} />
                  </div>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs">Notas / texto</label>
                    <textarea value={current.notes||''} onChange={e=>setP(prev=>({...prev, slides: prev.slides.map(s=>s.id===current.id?{...s,notes:e.target.value}:s)}))} className="w-full rounded-xl border px-3 py-2 text-sm" rows={4} placeholder="Bullets, copy, etc."/>
                  </div>
                  {current.layout === "quoteCenter" && (
                    <div>
                      <label className="mb-1 block text-xs">Cita</label>
                      <input value={current.quote||''} onChange={e=>setP(prev=>({...prev, slides: prev.slides.map(s=>s.id===current.id?{...s,quote:e.target.value}:s)}))} className="w-full rounded-xl border px-3 py-2 text-sm"/>
                    </div>
                  )}
                  <MediaUploader
                    slide={current}
                    onAdd={(blocks)=>setP(prev=>({...prev, slides: prev.slides.map(s=>s.id===current.id?{...s,blocks:[...s.blocks, ...blocks]}:s)}))}
                    onRemove={(id)=>setP(prev=>({...prev, slides: prev.slides.map(s=>s.id===current.id?{...s,blocks:s.blocks.filter(b=>b.id!==id)}:s)}))}
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm text-neutral-500">Selecciona una slide en la barra lateral.</div>
          )}
        </div>
      </div>
    </div>
  );
}

function MediaUploader({ slide, onAdd, onRemove }){
  const inputRef = useRef();
  function handleFiles(files){
    const arr = Array.from(files||[]);
    const blocks = arr.map(f=>{
      const isVideo = f.type.startsWith("video/");
      const url = URL.createObjectURL(f);
      return { id:crypto.randomUUID(), kind: isVideo?'video':'image', src:url, name:f.name };
    });
    if(blocks.length) onAdd(blocks);
  }
  return (
    <div className="rounded-xl border p-3">
      <div className="mb-2 text-sm font-medium">Medios ({slide.blocks.length})</div>
      <div className="flex items-center gap-2">
        <input ref={inputRef} type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e)=>handleFiles(e.target.files)}/>
        <button onClick={()=>inputRef.current?.click()} className="rounded-xl border px-3 py-2 text-sm hover:bg-neutral-50">Subir imágenes / vídeos</button>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {slide.blocks.map(b=>(
          <div key={b.id} className="relative aspect-[4/3] overflow-hidden rounded-lg border bg-neutral-100">
            {b.kind==="video" ? (<video src={b.src} className="h-full w-full object-cover" muted controls />) : (<img src={b.src} className="h-full w-full object-cover" />)}
            <button onClick={()=>onRemove(b.id)} className="absolute right-1 top-1 rounded-md bg-white/90 px-2 py-0.5 text-xs">Quitar</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SlideCanvas({ slide }){
  const B = (i) => slide.blocks[i];

  switch(slide.layout){
    case "titleOnly":
      return <div className="flex h-full items-center justify-center p-10"><div className="text-3xl font-semibold tracking-tight">{slide.title}</div></div>;
    case "quoteCenter":
      return <div className="flex h-full items-center justify-center p-12 text-center"><blockquote className="max-w-2xl text-2xl italic text-neutral-700">{slide.quote || "“Añade una cita”"}</blockquote></div>;
    case "fullImage":
      return <div className="h-full w-full bg-neutral-200"><MediaFit item={B(0)} /></div>;
    case "centeredImage":
      return <div className="grid h-full place-items-center p-10"><div className="aspect-[4/3] w-2/3 overflow-hidden rounded-xl bg-neutral-200"><MediaFit item={B(0)} /></div></div>;
    case "imageLeft_textRight":
      return <div className="grid h-full grid-cols-2 gap-6 p-8"><div className="overflow-hidden rounded-xl bg-neutral-200"><MediaFit item={B(0)} /></div><div className="flex items-center"><p className="text-lg text-neutral-700">{slide.notes || "Escribe el texto…"}</p></div></div>;
    case "imageRight_textLeft":
      return <div className="grid h-full grid-cols-2 gap-6 p-8"><div className="flex items-center"><p className="text-lg text-neutral-700">{slide.notes || "Escribe el texto…"}</p></div><div className="overflow-hidden rounded-xl bg-neutral-200"><MediaFit item={B(0)} /></div></div>;
    case "twoImages":
      return <div className="grid h-full grid-cols-2 gap-6 p-8"><div className="overflow-hidden rounded-xl bg-neutral-200"><MediaFit item={B(0)} /></div><div className="overflow-hidden rounded-xl bg-neutral-200"><MediaFit item={B(1)} /></div></div>;
    case "threeImagesRow":
      return <div className="grid h-full grid-cols-3 gap-6 p-8">{[0,1,2].map(i=><div key={i} className="overflow-hidden rounded-xl bg-neutral-200"><MediaFit item={B(i)} /></div>)}</div>;
    case "mosaicTall":
      return <div className="grid h-full grid-cols-3 gap-6 p-8"><div className="col-span-2 overflow-hidden rounded-xl bg-neutral-200"><MediaFit item={B(0)} /></div><div className="overflow-hidden rounded-xl bg-neutral-200"><MediaFit item={B(1)} /></div></div>;
    default:
      return <div className="grid h-full place-items-center text-sm text-neutral-500">Layout no soportado</div>;
  }
}
function MediaFit({ item }){
  if(!item) return null;
  return item.kind==="video" ? <video src={item.src} className="h-full w-full object-cover" muted autoPlay loop playsInline /> : <img src={item.src} className="h-full w-full object-cover" />;
}

function SmallBtn({children,onClick}){ return <button onClick={onClick} className="rounded-lg border px-2 py-1 text-xs hover:bg-neutral-50">{children}</button>; }

function Thumb({ layoutKey }){
  switch(layoutKey){
    case "titleOnly": return <div className="flex h-full items-center justify-center text-xs">TÍTULO</div>;
    case "quoteCenter": return <div className="flex h-full items-center justify-center text-xs">“CITA”</div>;
    case "fullImage": return <div className="h-full w-full bg-neutral-300" />;
    case "centeredImage": return <div className="grid h-full place-items-center"><div className="h-2/3 w-2/3 rounded bg-neutral-300" /></div>;
    case "imageLeft_textRight": return <div className="grid h-full grid-cols-2 gap-1 p-1"><div className="rounded bg-neutral-300" /><div className="rounded border border-neutral-300" /></div>;
    case "imageRight_textLeft": return <div className="grid h-full grid-cols-2 gap-1 p-1"><div className="rounded border border-neutral-300" /><div className="rounded bg-neutral-300" /></div>;
    case "twoImages": return <div className="grid h-full grid-cols-2 gap-1 p-1"><div className="rounded bg-neutral-300" /><div className="rounded bg-neutral-300" /></div>;
    case "threeImagesRow": return <div className="grid h-full grid-cols-3 gap-1 p-1"><div className="rounded bg-neutral-300" /><div className="rounded bg-neutral-300" /><div className="rounded bg-neutral-300" /></div>;
    case "mosaicTall": return <div className="grid h-full grid-cols-3 gap-1 p-1"><div className="col-span-2 rounded bg-neutral-300" /><div className="rounded bg-neutral-300" /></div>;
    default: return null;
  }
}
