import { Icon } from '../icons'
import type { ResultadoNoSupervisado, ResultadoSupervisado } from '../types'

function Lista({ items }: { items: string[] }) {
  return (
    <ul className="mb-6 max-w-[520px] space-y-3">
      {items.map((t) => (
        <li key={t} className="flex gap-3 text-[#D5E1DC]"><span className="mt-0.5 shrink-0 text-[#E8A33D]"><Icon name="check" size={18} /></span>{t}</li>
      ))}
    </ul>
  )
}

function AyudaRapida() {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <a href="tel:141" className="primary-btn"><Icon name="phone" size={18} /> Llamar al 141 (gratis, 24 h)</a>
      <a href="#/ayuda" className="text-sm font-semibold underline decoration-[#E8A33D] decoration-2 underline-offset-4">Ver más recursos de ayuda</a>
    </div>
  )
}

/* ---------- Señales de atención ---------- */
export function PanelIzquierdoSupervisado({ r }: { r: ResultadoSupervisado }) {
  const alto = r.clasificacion === 'alto'
  const pos = Math.min(98, Math.max(2, r.puntaje * 100))
  return (
    <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 sm:inset-x-8">
      <p className="mb-8 text-xs font-bold uppercase tracking-[.15em] text-[#173D32]">Cuánto se parecen tus respuestas al perfil de consumo</p>
      <div className="relative h-4 rounded-full bg-gradient-to-r from-[#B8D9C5] via-[#F0D9A8] to-[#E8A33D]" role="img"
           aria-label={alto ? 'Tus respuestas están por encima del punto de atención' : 'Tus respuestas están por debajo del punto de atención'}>
        <div className="absolute -top-2 h-8 w-0.5 bg-[#15231F]/60" style={{ left: `${r.umbral * 100}%` }} />
        <span className="absolute top-9 -translate-x-1/2 whitespace-nowrap text-xs font-semibold text-[#46564F]" style={{ left: `${r.umbral * 100}%` }}>Punto de atención</span>
        <div className={`absolute -top-3 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full border-4 border-white shadow-lg ${alto ? 'bg-[#C67F21]' : 'bg-[#2D6A59]'}`} style={{ left: `${pos}%` }}>
          <span className="h-2 w-2 rounded-full bg-white" />
        </div>
      </div>
      <div className="mt-16 flex justify-between text-xs font-semibold text-[#617069]"><span>Se parece menos</span><span>Se parece más</span></div>
    </div>
  )
}

export function ContenidoSupervisado({ r }: { r: ResultadoSupervisado }) {
  const alto = r.clasificacion === 'alto'
  return (
    <>
      <p className="mb-3 text-xs font-bold uppercase tracking-[.17em] text-[#A8C5BA]">Tu resultado</p>
      <h2 className={`mb-4 text-3xl font-semibold leading-snug sm:text-4xl ${alto ? 'text-[#F6C878]' : 'text-white'}`}>{r.titulo}</h2>
      <p className="mb-5 max-w-[520px] text-[#D5E1DC]">{r.mensaje}</p>
      <Lista items={r.recomendaciones} />
      <AyudaRapida />
      <p className="mb-3 max-w-[520px] text-sm text-[#A8C5BA]">{r.considera}</p>
      <p className="mb-5 max-w-[520px] text-sm text-[#A8C5BA]">{r.contexto}</p>
      <p className="max-w-[520px] rounded-2xl bg-white/10 p-4 text-sm text-[#D5E1DC]">{r.aviso}</p>
    </>
  )
}

/* ---------- Perfil de consumo ---------- */
export function PanelIzquierdoNoSupervisado({ r }: { r: ResultadoNoSupervisado }) {
  return (
    <div className="absolute inset-x-6 top-[72px] bottom-12 flex flex-col justify-center gap-2.5 sm:inset-x-8">
      <p className="mb-2 text-xs font-bold uppercase tracking-[.15em] text-[#173D32]">Los cinco perfiles</p>
      {r.grupos.map((g, i) => {
        const propio = g.grupo === r.grupo
        return (
          <div key={g.grupo} className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition ${propio ? 'bg-[#173D32] text-white shadow-lg' : 'bg-white/70 text-[#46564F]'}`}>
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs ${propio ? 'bg-[#E8A33D] text-[#15231F]' : 'bg-[#E5E6D8]'}`}>{propio ? <Icon name="check" size={16} /> : i + 1}</span>
            {g.titulo}
          </div>
        )
      })}
    </div>
  )
}

export function ContenidoNoSupervisado({ r }: { r: ResultadoNoSupervisado }) {
  return (
    <>
      <p className="mb-3 text-xs font-bold uppercase tracking-[.17em] text-[#A8C5BA]">Tus respuestas se parecen al perfil</p>
      <h2 className="mb-4 text-3xl font-semibold leading-snug text-[#F6C878] sm:text-4xl">{r.titulo}</h2>
      <p className="mb-5 max-w-[520px] text-[#D5E1DC]">{r.descripcion}</p>
      {r.nota && <p className="mb-5 max-w-[520px] rounded-2xl border border-[#E8A33D]/50 p-4 text-sm text-[#F6C878]">{r.nota}</p>}
      <Lista items={r.consejos} />
      <AyudaRapida />
      <p className="max-w-[520px] rounded-2xl bg-white/10 p-4 text-sm text-[#D5E1DC]">{r.aviso}</p>
    </>
  )
}
