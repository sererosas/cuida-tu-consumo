import { useMemo, useState } from 'react'
import { Icon } from '../icons'
import type { FilaMasiva, ResultadoMasivo } from '../types'

const POR_PAGINA = 25

function descargarCsv(r: ResultadoMasivo, filas: FilaMasiva[]) {
  const q = (t: string) => `"${t.replace(/"/g, '""')}"`
  const cab = ['Fila', r.resultado_titulo, ...r.columnas.map((c) => c.titulo)]
  const lineas = filas.map((f) => [String(f.fila), f.resultado + (f.ajustado ? ' (corregido)' : ''), ...r.columnas.map((c) => f.datos[c.clave])])
  const texto = [cab, ...lineas].map((l) => l.map(q).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['﻿' + texto], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'resultados.csv'
  a.click()
  URL.revokeObjectURL(url)
}

type Orden = { clave: string; asc: boolean }

export default function Grilla({ r }: { r: ResultadoMasivo }) {
  const esSup = r.analisis === 'supervisado'
  const opciones = esSup
    ? ['Con señales', 'Sin señales']
    : [...new Set(r.filas.map((f) => f.resultado))].sort()
  const [filtro, setFiltro] = useState('')
  const [orden, setOrden] = useState<Orden>({ clave: 'fila', asc: true })
  const [pagina, setPagina] = useState(0)

  const filas = useMemo(() => {
    const visibles = r.filas.filter((f) => !filtro || f.resultado === filtro)
    const valor = (f: FilaMasiva): string | number =>
      orden.clave === 'fila' ? f.fila : orden.clave === 'resultado' ? (esSup ? f.nivel ?? 0 : f.resultado) : f.datos[orden.clave]
    return [...visibles].sort((a, b) => {
      const x = valor(a), y = valor(b)
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'es', { numeric: true })
      return orden.asc ? c : -c
    })
  }, [r.filas, filtro, orden, esSup])

  const paginas = Math.max(1, Math.ceil(filas.length / POR_PAGINA))
  const actual = Math.min(pagina, paginas - 1)
  const visibles = filas.slice(actual * POR_PAGINA, (actual + 1) * POR_PAGINA)
  const ordenar = (clave: string) => { setOrden((o) => ({ clave, asc: o.clave === clave ? !o.asc : true })); setPagina(0) }

  const Th = ({ clave, texto }: { clave: string; texto: string }) => (
    <th scope="col" aria-sort={orden.clave === clave ? (orden.asc ? 'ascending' : 'descending') : 'none'} className="whitespace-nowrap bg-[#163D32] px-3 py-3 text-left text-xs font-bold uppercase tracking-wider text-white">
      <button onClick={() => ordenar(clave)} className="inline-flex min-h-8 items-center gap-1 uppercase tracking-wider">
        {texto}<span aria-hidden className="text-[#E8A33D]">{orden.clave === clave ? (orden.asc ? '▲' : '▼') : ''}</span>
      </button>
    </th>
  )

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold text-[#46564F]">
          Mostrar
          <select value={filtro} onChange={(e) => { setFiltro(e.target.value); setPagina(0) }} className="min-h-11 rounded-xl border border-[#CDD7D0] bg-white px-3 text-sm">
            <option value="">{esSup ? 'Todas las personas' : 'Todos los perfiles'}</option>
            {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>
        <button onClick={() => descargarCsv(r, filas)} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#163D32] px-5 text-sm font-bold text-[#163D32] transition hover:bg-[#163D32] hover:text-white">
          <Icon name="download" size={18} /> Descargar resultados (CSV)
        </button>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#DCE4DE] bg-white">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <caption className="sr-only">Resultados por persona</caption>
          <thead><tr>
            <Th clave="fila" texto="Fila" /><Th clave="resultado" texto={r.resultado_titulo} />
            {r.columnas.map((c) => <Th key={c.clave} clave={c.clave} texto={c.titulo} />)}
          </tr></thead>
          <tbody>
            {visibles.map((f) => (
              <tr key={f.fila} className="border-t border-[#E5E6D8] odd:bg-[#F6F7F2]/60">
                <td className="px-3 py-2.5 font-semibold text-[#617069]">{f.fila}</td>
                <td className="px-3 py-2.5">
                  {esSup ? (
                    <div className="flex items-center gap-3">
                      <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${f.resultado === 'Con señales' ? 'bg-[#F6C878] text-[#15231F]' : 'bg-[#DBF2E5] text-[#173D32]'}`}>{f.resultado}</span>
                      <span aria-hidden className="hidden h-2 w-20 overflow-hidden rounded-full bg-[#E5E6D8] sm:block"><span className="block h-full rounded-full bg-[#C67F21]" style={{ width: `${f.nivel ?? 0}%` }} /></span>
                    </div>
                  ) : (
                    <span className="font-semibold">{f.resultado}{f.ajustado && <span title="Perfil corregido" aria-label="perfil corregido"> *</span>}</span>
                  )}
                </td>
                {r.columnas.map((c) => <td key={c.clave} className="whitespace-nowrap px-3 py-2.5 text-[#46564F]">{f.datos[c.clave]}</td>)}
              </tr>
            ))}
            {!visibles.length && <tr><td colSpan={r.columnas.length + 2} className="px-3 py-8 text-center text-[#617069]">No hay personas con ese resultado.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#617069]">
        <span>{filas.length ? `Personas ${actual * POR_PAGINA + 1}–${Math.min((actual + 1) * POR_PAGINA, filas.length)} de ${filas.length}` : '0 personas'}</span>
        <div className="flex items-center gap-2">
          <button disabled={actual === 0} onClick={() => setPagina(actual - 1)} className="min-h-11 rounded-full border border-[#CDD7D0] bg-white px-4 font-semibold disabled:opacity-40">Anterior</button>
          <span aria-live="polite">Página {actual + 1} de {paginas}</span>
          <button disabled={actual >= paginas - 1} onClick={() => setPagina(actual + 1)} className="min-h-11 rounded-full border border-[#CDD7D0] bg-white px-4 font-semibold disabled:opacity-40">Siguiente</button>
        </div>
      </div>
    </div>
  )
}
