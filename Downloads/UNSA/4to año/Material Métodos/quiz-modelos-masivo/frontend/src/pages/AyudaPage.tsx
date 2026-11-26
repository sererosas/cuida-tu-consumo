import { ListaRecursos } from '../components/Ayuda'
import { ENLACES_AYUDA, FUENTE_DATOS } from '../ayuda'
import { Icon } from '../icons'

const SENALES = [
  'Consumís más de lo que pensabas o te cuesta frenar.',
  'Necesitás consumir para afrontar el estrés, el malestar o para dormir.',
  'El consumo empieza a afectar tu estudio, tu trabajo o tus vínculos.',
  'Personas cercanas te dijeron que están preocupadas.',
  'Cada vez necesitás más cantidad para sentir lo mismo.',
  'Sentís malestar físico o emocional cuando no consumís.',
]

export default function AyudaPage() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-16 pt-12 sm:px-8 lg:pt-16">
      <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[.19em] text-[#C67F21]"><span className="h-px w-7 bg-[#C67F21]" /> Ayuda</p>
      <h1 className="max-w-[820px] text-[clamp(2.3rem,5vw,4.4rem)] font-semibold leading-[.98] tracking-[-.05em]">
        Pedir ayuda es una forma de <em className="font-serif font-normal text-[#2D6A59]">cuidarte</em>
      </h1>
      <p className="mt-5 max-w-[640px] text-lg leading-relaxed text-[#46564F]">No hace falta “tocar fondo”: buscar orientación a tiempo puede marcar una gran diferencia. Estas líneas son gratuitas y funcionan en todo el país.</p>

      <div className="mt-10"><ListaRecursos /></div>

      <div className="mt-14 grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="mb-4 text-2xl font-semibold tracking-tight">Señales a las que conviene prestar atención</h2>
          <ul className="space-y-3">
            {SENALES.map((s) => (
              <li key={s} className="flex gap-3 leading-relaxed text-[#46564F]"><span className="mt-1 text-[#2D6A59]"><Icon name="check" size={18} /></span>{s}</li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-[#617069]">Una señal aislada no siempre indica un problema, pero si aparecen varias, conviene consultar con un profesional.</p>
        </div>
        <div>
          <h2 className="mb-4 text-2xl font-semibold tracking-tight">Si te preocupa otra persona</h2>
          <p className="leading-relaxed text-[#46564F]">La Línea 141 no atiende solo a quien consume: también orienta a familiares, amigos y personas del entorno. Podés llamar para pedir consejo sobre cómo acercarte, cómo hablar del tema y qué opciones de tratamiento existen.</p>
          <h3 className="mb-2 mt-8 text-lg font-semibold">Más información</h3>
          <ul className="space-y-2 text-[#2D6A59]">
            {ENLACES_AYUDA.map((e) => (
              <li key={e.url}><a className="underline decoration-[#E8A33D] decoration-2 underline-offset-4" href={e.url} target="_blank" rel="noopener noreferrer">{e.texto}</a></li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-[#617069]">Fuente de los datos de esta herramienta:{' '}
            <a className="underline" href={FUENTE_DATOS.url} target="_blank" rel="noopener noreferrer">{FUENTE_DATOS.texto}</a>.</p>
        </div>
      </div>
    </section>
  )
}
