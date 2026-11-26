import { useEffect, useMemo, useState } from 'react'
import { enviarRespuestas, getCuestionario } from '../api'
import { Icon } from '../icons'
import { categoria, visibles } from '../logica'
import type { Cuestionario, QuizId, Resultado, ResultadoNoSupervisado, ResultadoSupervisado, Respuestas } from '../types'
import NumeroInput from '../components/NumeroInput'
import {
  ContenidoNoSupervisado, ContenidoSupervisado, PanelIzquierdoNoSupervisado, PanelIzquierdoSupervisado,
} from '../components/Resultados'

type Estado = 'cargando' | 'preguntas' | 'enviando' | 'resultado' | 'error'

const TEXTOS: Record<QuizId, { etiqueta: string; titulo: string; bajada: string }> = {
  supervisado: { etiqueta: 'Señales de atención', titulo: '¿Hay señales de riesgo de consumo de marihuana?',
    bajada: 'Respondé con sinceridad: nadie ve tus respuestas y no se guardan.' },
  no_supervisado: { etiqueta: 'Tu perfil de consumo', titulo: '¿Cómo es tu relación con el alcohol, el tabaco y los tranquilizantes?',
    bajada: 'Respondé con sinceridad: nadie ve tus respuestas y no se guardan.' },
}

export default function Quiz({ quizId }: { quizId: QuizId }) {
  const [estado, setEstado] = useState<Estado>('cargando')
  const [cuestionario, setCuestionario] = useState<Cuestionario | null>(null)
  const [respuestas, setRespuestas] = useState<Respuestas>({})
  const [indice, setIndice] = useState(0)
  const [resultado, setResultado] = useState<Resultado | null>(null)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)

  useEffect(() => {
    let vigente = true
    setEstado('cargando')
    getCuestionario(quizId)
      .then((c) => { if (vigente) { setCuestionario(c); setEstado('preguntas') } })
      .catch((e: Error) => { if (vigente) { setError(e.message); setEstado('error') } })
    return () => { vigente = false }
  }, [quizId, intento])

  const lista = useMemo(() => (cuestionario ? visibles(cuestionario.preguntas, respuestas) : []), [cuestionario, respuestas])
  const pregunta = lista[indice]
  const valor = pregunta ? respuestas[pregunta.id] : undefined
  const esUltima = indice >= lista.length - 1
  const texto = TEXTOS[quizId]
  const progreso = estado === 'resultado' ? 100 : lista.length ? ((indice + 1) / lista.length) * 100 : 0

  function responder(v: number | undefined) {
    if (!pregunta) return
    setRespuestas((prev) => {
      const sig = { ...prev }
      if (v === undefined) delete sig[pregunta.id]
      else sig[pregunta.id] = v
      return sig
    })
  }

  async function siguiente() {
    if (valor === undefined || !cuestionario) return
    if (!esUltima) { setIndice(indice + 1); return }
    setEstado('enviando')
    try {
      const visiblesIds = new Set(lista.map((p) => p.id))
      const cuerpo = Object.fromEntries(Object.entries(respuestas).filter(([id]) => visiblesIds.has(id)))
      setResultado(await enviarRespuestas(quizId, cuerpo))
      setEstado('resultado')
    } catch (e) {
      setError((e as Error).message)
      setEstado('error')
    }
  }

  function reiniciar() {
    setRespuestas({}); setIndice(0); setResultado(null); setError(''); setEstado('preguntas')
  }

  const cat = pregunta ? categoria(pregunta) : null

  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-14 pt-12 sm:px-8 lg:pt-16">
      <div className="mb-10">
        <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[.19em] text-[#C67F21]"><span className="h-px w-7 bg-[#C67F21]" /> {texto.etiqueta}</p>
        <h1 className="max-w-[860px] text-[clamp(2.2rem,4.8vw,4.2rem)] font-semibold leading-[.98] tracking-[-.05em]">{texto.titulo}</h1>
        <p className="mt-3 text-[#617069]">{texto.bajada}</p>
      </div>

      <div className="overflow-hidden rounded-[28px] bg-[#173D32] text-white shadow-[0_20px_70px_rgba(18,47,39,.15)]">
        <div className="grid lg:grid-cols-[.92fr_1.08fr]">
          {/* Panel izquierdo */}
          <div className={`relative overflow-hidden bg-[#E5E6D8] p-8 sm:min-h-[450px] ${estado === 'resultado' ? 'min-h-[510px]' : 'min-h-[380px]'}`}>
            <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(#77877f_1px,transparent_1px)] [background-size:18px_18px]" />
            <div className="absolute left-6 top-6 rounded-full bg-white/90 px-4 py-2 text-xs font-bold uppercase tracking-[.15em] text-[#173D32]">
              {estado === 'resultado' ? 'Resultado' : estado === 'preguntas' && pregunta ? `Pregunta ${indice + 1} de ${lista.length}` : 'Evaluación'}
            </div>
            {estado === 'resultado' && resultado && (quizId === 'supervisado'
              ? <PanelIzquierdoSupervisado r={resultado as ResultadoSupervisado} />
              : <PanelIzquierdoNoSupervisado r={resultado as ResultadoNoSupervisado} />)}
            {estado === 'preguntas' && cat && pregunta && (
              <div className="absolute inset-x-[10%] bottom-[22%] top-[16%] flex flex-col items-center justify-center text-center">
                <div className="flex h-32 w-32 items-center justify-center rounded-full bg-white/70 text-[#173D32] sm:h-40 sm:w-40"><Icon name={cat.icono} size={64} /></div>
                <p className="mt-6 font-serif text-2xl text-[#173D32]">{cat.nombre}</p>
              </div>
            )}
            <span className="absolute bottom-7 left-7 font-serif text-sm italic text-[#617069]">Anónimo: tus respuestas no se guardan</span>
          </div>

          {/* Panel derecho */}
          <div className="flex min-h-[450px] flex-col p-6 sm:p-10 lg:p-12">
            <div className="mb-8 h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={Math.round(progreso)} aria-valuemin={0} aria-valuemax={100} aria-label="Progreso">
              <div className="h-full rounded-full bg-[#E8A33D] transition-all" style={{ width: `${progreso}%` }} />
            </div>

            {estado === 'cargando' && <p className="text-[#D5E1DC]">Cargando preguntas…</p>}
            {estado === 'enviando' && <p className="text-[#D5E1DC]">Calculando el resultado…</p>}

            {estado === 'error' && (
              <div role="alert">
                <h2 className="mb-3 text-2xl font-semibold">No pudimos mostrar el resultado</h2>
                <p className="mb-6 max-w-[500px] text-[#F3C5BE]">{error}</p>
                <div className="flex flex-wrap gap-3">
                  <button className="primary-btn" onClick={() => (cuestionario ? setEstado('preguntas') : setIntento((n) => n + 1))}>Reintentar <Icon name="refresh" /></button>
                  <a className="ghost-btn" href="#/">Volver al inicio</a>
                </div>
              </div>
            )}

            {estado === 'preguntas' && pregunta && cat && (
              <>
                <p className="mb-3 text-xs font-bold uppercase tracking-[.17em] text-[#A8C5BA]">{cat.nombre}</p>
                <h2 className="mb-8 max-w-[520px] text-2xl font-semibold leading-snug sm:text-3xl">{pregunta.texto}</h2>

                {pregunta.tipo === 'opciones' ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {pregunta.opciones!.map((o, i) => (
                      <button key={o.valor} className={`answer ${valor === o.valor ? 'selected' : ''}`} onClick={() => responder(o.valor)} aria-pressed={valor === o.valor}>
                        <span>{String.fromCharCode(65 + i)}</span>{o.etiqueta}
                      </button>
                    ))}
                  </div>
                ) : (
                  <NumeroInput key={pregunta.id} min={pregunta.min!} max={pregunta.max!} paso={pregunta.paso ?? 1} valor={valor} onChange={responder} />
                )}

                <div className="mt-8 flex flex-wrap items-center gap-3 pt-2">
                  {indice > 0 && <button className="ghost-btn" onClick={() => setIndice(indice - 1)}><Icon name="back" /> Atrás</button>}
                  <button className="primary-btn" onClick={siguiente} disabled={valor === undefined}>
                    {esUltima ? 'Ver resultado' : 'Siguiente'} <Icon name="arrow" />
                  </button>
                </div>
              </>
            )}

            {estado === 'resultado' && resultado && (
              <>
                {quizId === 'supervisado'
                  ? <ContenidoSupervisado r={resultado as ResultadoSupervisado} />
                  : <ContenidoNoSupervisado r={resultado as ResultadoNoSupervisado} />}
                <div className="mt-8 flex flex-wrap gap-3">
                  <button className="primary-btn" onClick={reiniciar}>Repetir el quiz <Icon name="refresh" /></button>
                  <a className="ghost-btn" href={quizId === 'supervisado' ? '#/no-supervisado' : '#/supervisado'}>
                    Hacer la otra evaluación <Icon name="arrow" />
                  </a>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
