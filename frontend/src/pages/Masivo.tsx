import { useEffect, useRef, useState } from 'react'
import { analizarArchivo, getCuestionario } from '../api'
import { Grafico, PanelBarras } from '../components/Grafico'
import Grilla from '../components/Grilla'
import { Icon, type IconName } from '../icons'
import type { Cuestionario, QuizId, ResultadoMasivo } from '../types'

const MAX_FILAS = 1000
const MAX_MB = 2

const OPCIONES: { id: QuizId; icono: IconName; titulo: string; texto: string }[] = [
  { id: 'supervisado', icono: 'shield', titulo: 'Señales de atención',
    texto: 'Indica a quiénes del grupo se les prestaría atención por su parecido con el consumo de marihuana.' },
  { id: 'no_supervisado', icono: 'heart', titulo: 'Perfil de consumo',
    texto: 'Ubica a cada persona en uno de cinco perfiles de consumo de alcohol, tabaco y tranquilizantes.' },
]

function Tarjeta({ titulo, valor, detalle }: { titulo: string; valor: string; detalle?: string }) {
  return (
    <div className="rounded-[20px] border border-[#DCE4DE] bg-white p-5">
      <p className="text-xs font-bold uppercase tracking-[.14em] text-[#617069]">{titulo}</p>
      <p className="mt-2 text-3xl font-bold tracking-tight text-[#163D32]">{valor}</p>
      {detalle && <p className="mt-1 text-sm text-[#617069]">{detalle}</p>}
    </div>
  )
}

function Resumen({ r }: { r: ResultadoMasivo }) {
  const res = r.resumen
  if (!res) return null
  const pct = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 1 })
  if ('con_senales' in res) {
    return (
      <>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Tarjeta titulo="Personas analizadas" valor={r.analizadas.toLocaleString('es-AR')} />
          <Tarjeta titulo="Con señales de atención" valor={`${pct(res.porcentaje_con_senales)} %`} detalle={`${res.con_senales} personas`} />
          <Tarjeta titulo="Sin señales marcadas" valor={`${pct(100 - res.porcentaje_con_senales)} %`} detalle={`${res.sin_senales} personas`} />
          <Tarjeta titulo="Filas descartadas" valor={String(r.descartadas)} detalle={r.descartadas ? 'Ver el detalle más abajo' : 'Ninguna'} />
        </div>
        <p className="mt-4 max-w-[860px] text-sm leading-relaxed text-[#46564F]">
          Cómo leerlo: el porcentaje de personas con señales no es la proporción que consume. Indica cuántas se parecen a quienes
          declararon consumo en una encuesta nacional (donde el 7,5 % lo declaró), y puede variar si el grupo es muy distinto de
          esa población. No es un diagnóstico individual.
        </p>
      </>
    )
  }
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,260px)_1fr]">
        <div className="grid content-start gap-4">
          <Tarjeta titulo="Personas analizadas" valor={r.analizadas.toLocaleString('es-AR')} />
          <Tarjeta titulo="Filas descartadas" valor={String(r.descartadas)} detalle={r.descartadas ? 'Ver el detalle más abajo' : 'Ninguna'} />
        </div>
        <div className="rounded-[20px] border border-[#DCE4DE] bg-white p-6">
          <PanelBarras color="#2D6A59" panel={{
            titulo: 'Personas por perfil de consumo', base: null, orientacion: 'horizontal',
            categorias: res.perfiles.map((p) => p.titulo), conteos: res.perfiles.map((p) => p.cantidad), porcentajes: res.perfiles.map((p) => p.porcentaje),
          }} />
        </div>
      </div>
      {res.reasignadas > 0 && (
        <p className="mt-4 max-w-[860px] rounded-2xl border border-[#E8A33D]/60 bg-[#FFF7E6] p-4 text-sm leading-relaxed text-[#15231F]">
          Aclaración sobre el perfil de {res.reasignadas} {res.reasignadas === 1 ? 'persona' : 'personas'} que consumen tabaco pero no alcohol: Se incluye en el perfil "Consumo frecuente de tabaco"
          a quienes declararon como frecuencia de consumo de tabaco algunas veces por semana/mes.
          Aparecen con un asterisco (*) en la tabla.
        </p>
      )}
    </>
  )
}

function Columnas({ q }: { q: Cuestionario }) {
  const valores = (p: Cuestionario['preguntas'][number]) =>
    p.tipo === 'opciones' ? p.opciones!.map((o) => `${o.valor} = ${o.etiqueta}`).join(' · ') : `número entero entre ${p.min} y ${p.max}`
  return (
    <details className="mt-5 rounded-2xl border border-[#DCE4DE] bg-white p-4">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold text-[#163D32]">¿Qué columnas debe tener el archivo?</summary>
      <p className="mb-3 text-sm text-[#46564F]">
        La primera fila debe tener estos nombres de columna (en cualquier orden). Una celda vacía significa que la pregunta no
        corresponde, por ejemplo la frecuencia de consumo de quien no consumió.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead><tr className="text-xs uppercase tracking-wider text-[#617069]"><th className="py-2 pr-3">Columna</th><th className="py-2 pr-3">Pregunta</th><th className="py-2">Valores permitidos</th></tr></thead>
          <tbody>
            {q.preguntas.map((p) => (
              <tr key={p.id} className="border-t border-[#E5E6D8] align-top">
                <td className="py-2 pr-3 font-mono text-xs font-bold">{p.id}</td>
                <td className="py-2 pr-3">{p.texto}{p.depende_de && <span className="block text-xs text-[#617069]">Solo si «{p.depende_de}» es 1</span>}</td>
                <td className="py-2 text-[#46564F]">{valores(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}

export default function Masivo() {
  const [analisis, setAnalisis] = useState<QuizId | null>(null)
  const [cuestionario, setCuestionario] = useState<Cuestionario | null>(null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [resultado, setResultado] = useState<ResultadoMasivo | null>(null)
  const entrada = useRef<HTMLInputElement>(null)
  const resultadosRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setCuestionario(null)
    if (analisis) getCuestionario(analisis).then(setCuestionario).catch(() => setCuestionario(null))
  }, [analisis])

  const elegirArchivo = (f: File | undefined) => {
    setError('')
    if (!f) return
    if (f.size > MAX_MB * 1_000_000) { setArchivo(null); setError(`El archivo pesa más de ${MAX_MB} MB.`); return }
    setArchivo(f)
  }

  const analizar = async () => {
    if (!analisis || !archivo) return
    setCargando(true); setError(''); setResultado(null)
    try {
      setResultado(await analizarArchivo(analisis, archivo))
      setTimeout(() => resultadosRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo analizar el archivo.')
    } finally { setCargando(false) }
  }

  const reiniciar = () => { setArchivo(null); setResultado(null); setError(''); if (entrada.current) entrada.current.value = '' }

  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-20 pt-12 sm:px-8 lg:pt-16">
      <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[.19em] text-[#C67F21]"><span className="h-px w-7 bg-[#C67F21]" /> Análisis de muchos casos</p>
      <h1 className="max-w-[860px] text-[clamp(2.2rem,4.8vw,4.2rem)] font-semibold leading-[.98] tracking-[-.05em]">
        Analizá un archivo con <em className="font-serif font-normal text-[#2D6A59]">muchas personas</em>
      </h1>
      <p className="mt-5 max-w-[680px] text-lg leading-relaxed text-[#46564F]">
        Subí un archivo CSV con las respuestas de un grupo de personas y obtené el resultado de cada una, un resumen y gráficos
        para conocer cómo está formado el grupo.
      </p>

      <h2 className="mb-4 mt-12 text-xl font-semibold">1. Elegí qué querés analizar</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {OPCIONES.map((o) => (
          <button key={o.id} aria-pressed={analisis === o.id} onClick={() => { setAnalisis(o.id); reiniciar() }}
            className={`flex items-start gap-4 rounded-[24px] border p-5 text-left transition ${analisis === o.id ? 'border-[#163D32] bg-[#163D32] text-white' : 'border-[#DCE4DE] bg-white hover:border-[#E8A33D]'}`}>
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${analisis === o.id ? 'bg-[#E8A33D] text-[#15231F]' : 'bg-[#DBF2E5] text-[#173D32]'}`}><Icon name={o.icono} size={24} /></span>
            <span><span className="block text-lg font-semibold">{o.titulo}</span>
              <span className={`mt-1 block text-sm leading-relaxed ${analisis === o.id ? 'text-[#D5E1DC]' : 'text-[#46564F]'}`}>{o.texto}</span></span>
          </button>
        ))}
      </div>

      {analisis && (
        <>
          <h2 className="mb-4 mt-12 text-xl font-semibold">2. Subí el archivo</h2>
          <div
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }} onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => { e.preventDefault(); setArrastrando(false); elegirArchivo(e.dataTransfer.files[0]) }}
            className={`rounded-[24px] border-2 border-dashed p-8 text-center transition ${arrastrando ? 'border-[#E8A33D] bg-[#FFF7E6]' : 'border-[#B9C7BF] bg-white'}`}>
            <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#DBF2E5] text-[#173D32]"><Icon name="upload" size={26} /></span>
            <p className="font-semibold">{archivo ? archivo.name : 'Arrastrá el archivo acá'}</p>
            <p className="mt-1 text-sm text-[#617069]">Formato CSV, hasta {MAX_FILAS.toLocaleString('es-AR')} filas y {MAX_MB} MB.</p>
            <input ref={entrada} id="archivo" type="file" accept=".csv,.txt,text/csv" className="sr-only" onChange={(e) => elegirArchivo(e.target.files?.[0])} />
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <label htmlFor="archivo" className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-[#163D32] px-5 text-sm font-bold text-[#163D32] hover:bg-[#163D32] hover:text-white">{archivo ? 'Cambiar archivo' : 'Elegir archivo'}</label>
              <button className="primary-btn" disabled={!archivo || cargando} onClick={analizar}>{cargando ? 'Analizando…' : 'Analizar archivo'}<Icon name="arrow" /></button>
            </div>
          </div>
          {error && <p role="alert" className="mt-4 rounded-2xl border border-[#C0392B]/40 bg-[#FDECEA] p-4 text-sm font-semibold text-[#8E2418]">{error}</p>}
          <p className="mt-4 max-w-[860px] text-sm leading-relaxed text-[#46564F]">
            Privacidad: subí datos anonimizados, sin nombres ni DNI. El archivo se procesa en el momento y no se guarda.
            Los resultados orientan sobre el grupo y no son un diagnóstico de ninguna persona.
          </p>
          {cuestionario && <Columnas q={cuestionario} />}
        </>
      )}

      <div ref={resultadosRef} className="scroll-mt-6">
        {resultado && (
          <div className="mt-14">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-3xl font-semibold tracking-tight">Resultados</h2>
              <button onClick={reiniciar} className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-[#163D32] underline decoration-[#E8A33D] decoration-2 underline-offset-4"><Icon name="refresh" size={18} /> Analizar otro archivo</button>
            </div>

            {resultado.analizadas === 0 ? (
              <p role="alert" className="rounded-2xl border border-[#E8A33D]/60 bg-[#FFF7E6] p-5 text-[#15231F]">No se pudo analizar ninguna fila. Revisá el detalle de los problemas más abajo.</p>
            ) : (
              <>
                <Resumen r={resultado} />
                <h3 className="mb-4 mt-12 text-2xl font-semibold tracking-tight">Cómo está formado el grupo</h3>
                <div className="grid gap-5">{resultado.graficos.map((g, i) => <Grafico key={g.id} grafico={g} indice={i} />)}</div>
                <h3 className="mb-4 mt-12 text-2xl font-semibold tracking-tight">Resultado de cada persona</h3>
                <Grilla key={resultado.analisis + resultado.total_filas} r={resultado} />
              </>
            )}

            {resultado.descartadas > 0 && (
              <details className="mt-10 rounded-2xl border border-[#E8A33D]/60 bg-[#FFF7E6] p-4" open={resultado.analizadas === 0}>
                <summary className="min-h-11 cursor-pointer py-2 font-semibold">{resultado.descartadas} {resultado.descartadas === 1 ? 'fila descartada' : 'filas descartadas'} por problemas</summary>
                <p className="mb-3 text-sm text-[#46564F]">No se incluyeron en los resultados. El número es el de la fila en el archivo (la fila 1 es el encabezado).{resultado.descartadas > resultado.problemas.length && ` Se muestran las primeras ${resultado.problemas.length}.`}</p>
                <ul className="max-h-72 space-y-1 overflow-y-auto text-sm">
                  {resultado.problemas.map((p) => <li key={p.fila}><span className="font-bold">Fila {p.fila}:</span> {p.motivo}</li>)}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
