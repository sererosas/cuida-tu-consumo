import { Icon } from '../icons'
import { RECURSOS } from '../ayuda'

/** Franja fija en todas las páginas: la Línea 141 siempre a mano. */
export function BandaAyuda() {
  return (
    <section aria-label="Ayuda" className="bg-[#C67F21] text-[#15231F]">
      <div className="mx-auto flex max-w-[1240px] flex-col items-start justify-between gap-3 px-5 py-5 sm:flex-row sm:items-center sm:px-8">
        <p className="text-base font-semibold sm:text-lg">¿Querés hablar con alguien? La Línea 141 es gratuita, anónima y atiende las 24 horas.</p>
        <a href="tel:141" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-[#102A23] px-5 text-sm font-bold text-white transition hover:bg-[#163D32]">
          <Icon name="phone" size={18} /> Llamar al 141
        </a>
      </div>
    </section>
  )
}

export function ListaRecursos() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {RECURSOS.map((r) => (
        <article key={r.tel} className={`flex flex-col rounded-[24px] border p-6 ${r.destacado ? 'border-[#173D32] bg-[#173D32] text-white md:col-span-2' : 'border-[#DCE4DE] bg-white'}`}>
          <p className={`mb-1 text-xs font-bold uppercase tracking-[.16em] ${r.destacado ? 'text-[#F6C878]' : 'text-[#617069]'}`}>{r.nombre}</p>
          <p className="mb-3 text-3xl font-bold tracking-tight">{r.numero}</p>
          <p className={`mb-5 max-w-[640px] leading-relaxed ${r.destacado ? 'text-[#D5E1DC]' : 'text-[#46564F]'}`}>{r.texto}</p>
          <a href={`tel:${r.tel}`} className={`mt-auto inline-flex min-h-11 w-fit items-center gap-2 rounded-full px-5 text-sm font-bold transition ${r.destacado ? 'bg-[#E8A33D] text-[#15231F] hover:bg-[#F6C878]' : 'bg-[#163D32] text-white hover:bg-[#2D6A59]'}`}>
            <Icon name="phone" size={18} /> Llamar al {r.numero}
          </a>
        </article>
      ))}
    </div>
  )
}
