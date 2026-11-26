import type { Grafico as GraficoT, Panel as PanelT } from '../types'

const COLORES = ['#2D6A59', '#C67F21', '#7A5BA6']
const fmt = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 })

export function PanelBarras({ panel, color }: { panel: PanelT; color: string }) {
  const max = Math.max(...panel.porcentajes, 1)
  const vertical = panel.orientacion === 'vertical'
  return (
    <figure>
      <figcaption className="mb-1 text-sm font-semibold text-[#15231F]">{panel.titulo}</figcaption>
      {panel.base && <p className="mb-3 text-xs text-[#617069]">{panel.base}</p>}
      {vertical ? (
        <ul className="mt-3 flex h-56 items-end gap-2" aria-label={panel.titulo}>
          {panel.categorias.map((c, i) => (
            <li key={c} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end text-center">
              <span className="mb-1 text-xs font-bold text-[#15231F]">{fmt(panel.porcentajes[i])} %</span>
              <span aria-hidden className="w-full rounded-t-lg" style={{ height: `${(panel.porcentajes[i] / max) * 78}%`, minHeight: panel.conteos[i] ? 3 : 0, background: color }} />
              <span className="mt-2 text-[11px] leading-tight text-[#46564F]">{c}</span>
              <span className="sr-only">{panel.conteos[i]} personas</span>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="space-y-3" aria-label={panel.titulo}>
          {panel.categorias.map((c, i) => (
            <li key={c}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                <span className="text-[#46564F]">{c}</span>
                <span className="shrink-0 font-bold text-[#15231F]">{fmt(panel.porcentajes[i])} % <span className="font-normal text-[#617069]">({panel.conteos[i]})</span></span>
              </div>
              <div aria-hidden className="h-3 overflow-hidden rounded-full bg-[#E5E6D8]">
                <div className="h-full rounded-full" style={{ width: `${(panel.porcentajes[i] / max) * 100}%`, minWidth: panel.conteos[i] ? 4 : 0, background: color }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </figure>
  )
}

export function Grafico({ grafico, indice }: { grafico: GraficoT; indice: number }) {
  const cols = grafico.paneles.length >= 3 ? 'lg:grid-cols-3' : grafico.paneles.length === 2 ? 'md:grid-cols-2' : ''
  return (
    <article className="rounded-[24px] border border-[#DCE4DE] bg-white p-6">
      <p className="mb-1 text-xs font-bold uppercase tracking-[.16em] text-[#C67F21]">Gráfico {indice + 1}</p>
      <h3 className="mb-5 text-xl font-semibold tracking-tight">{grafico.titulo}</h3>
      <div className={`grid gap-8 ${cols}`}>
        {grafico.paneles.map((p, i) => <PanelBarras key={p.titulo} panel={p} color={COLORES[i % COLORES.length]} />)}
      </div>
      <p className="mt-6 rounded-2xl bg-[#E9EEE8] p-4 text-sm text-[#15231F]">{grafico.lectura}</p>
    </article>
  )
}
