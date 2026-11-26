import { Icon, type IconName } from '../icons'
import { ListaRecursos } from '../components/Ayuda'
import { FUENTE_DATOS } from '../ayuda'

type Tarjeta = { icono: IconName; etiqueta: string; titulo: string; meta: string; color: string; ruta: string }

const TARJETAS: Tarjeta[] = [
  { icono: 'shield', etiqueta: 'Señales de atención', titulo: '¿Hay señales de riesgo de consumo de marihuana en tus hábitos y tu entorno?',
    meta: 'Hasta 12 preguntas · unos 3 minutos', color: 'bg-[#DBF2E5]', ruta: '#/supervisado' },
  { icono: 'heart', etiqueta: 'Tu perfil de consumo', titulo: '¿Cómo es tu relación con el alcohol, el tabaco y los tranquilizantes?',
    meta: 'Hasta 8 preguntas · unos 2 minutos', color: 'bg-[#E8E0FA]', ruta: '#/no-supervisado' },
  { icono: 'chart', etiqueta: 'Para equipos y organizaciones', titulo: 'Analizá un archivo con las respuestas de muchas personas',
    meta: 'Archivo CSV · hasta 1.000 personas', color: 'bg-[#FBE9C8]', ruta: '#/archivo' },
]

const DATOS = [
  { n: '84,7 %', t: 'consumió alcohol alguna vez' },
  { n: '49,2 %', t: 'fumó tabaco alguna vez' },
  { n: '26,3 %', t: 'consumió marihuana alguna vez' },
  { n: '14,1 %', t: 'consumió tranquilizantes alguna vez' },
]

function QuizCard({ t }: { t: Tarjeta }) {
  return (
    <article className="group flex min-h-[260px] flex-col rounded-[24px] border border-[#DCE4DE] bg-white p-5 transition hover:-translate-y-1 hover:shadow-[0_14px_40px_rgba(20,45,37,.08)]">
      <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-2xl ${t.color} text-[#173D32]`}><Icon name={t.icono} size={26} /></div>
      <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-[#617069]">{t.etiqueta}</p>
      <h3 className="max-w-[420px] text-xl font-semibold leading-snug text-[#15231F]">{t.titulo}</h3>
      <div className="mt-auto flex items-end justify-between gap-3 pt-6">
        <div className="text-sm text-[#617069]">{t.meta}</div>
        <a href={t.ruta} aria-label={`Comenzar: ${t.titulo}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#163D32] text-white transition group-hover:bg-[#E8A33D] group-hover:text-[#15231F]"><Icon name="arrow" /></a>
      </div>
    </article>
  )
}

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-[1240px] px-5 pb-14 pt-12 sm:px-8 lg:pt-16">
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[.19em] text-[#C67F21]"><span className="h-px w-7 bg-[#C67F21]" /> Prevención de consumos problemáticos</p>
            <h1 className="max-w-[860px] text-[clamp(2.5rem,5.6vw,5.2rem)] font-semibold leading-[.95] tracking-[-.055em]">
              Prestarle atención a tiempo es <em className="font-serif font-normal text-[#2D6A59]">cuidarte</em>
            </h1>
            <p className="mt-6 max-w-[660px] text-lg leading-relaxed text-[#46564F]">
              Respondé unas preguntas, de forma anónima, y conocé qué señales de atención aparecen en tus hábitos y tu entorno
              en relación con el alcohol, el tabaco, los tranquilizantes y la marihuana. Está pensada para ayudarte a reflexionar
              a tiempo y a saber dónde pedir ayuda.
            </p>
          </div>
          <div className="flex gap-8 lg:pb-1">
            <div><p className="text-2xl font-bold">12.062</p><p className="text-sm text-[#617069]">personas encuestadas</p></div>
            <div className="border-l border-[#CDD7D0] pl-8"><p className="text-2xl font-bold">141</p><p className="text-sm text-[#617069]">línea gratuita, 24 h</p></div>
          </div>
        </div>
      </section>

      <section className="border-t border-[#DCE4DE] bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <div className="mb-9">
            <p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-[#C67F21]">Elegí una evaluación</p>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Dos formas de mirar tus hábitos, y una para analizar grupos</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{TARJETAS.map((t) => <QuizCard key={t.ruta} t={t} />)}</div>

          <div className="mt-12 grid gap-8 md:grid-cols-2">
            <div>
              <h3 className="mb-2 text-lg font-semibold">Señales de atención</h3>
              <p className="leading-relaxed text-[#46564F]">Compara tus respuestas con las de miles de personas encuestadas en todo el país. Tiene en cuenta, por ejemplo,
                si te ofrecieron sustancias, qué tan fácil sería conseguirlas, cuánto riesgo percibís y tus hábitos con el alcohol y el tabaco.</p>
            </div>
            <div>
              <h3 className="mb-2 text-lg font-semibold">Tu perfil de consumo</h3>
              <p className="leading-relaxed text-[#46564F]">Ubica tus respuestas en uno de cinco perfiles que surgieron al analizar la encuesta, según cómo se consumen
                alcohol, tabaco y tranquilizantes y qué riesgo se percibe en ellos. Cada perfil incluye consejos de cuidado.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-[#C67F21]">Qué muestran los datos</p>
          <h2 className="mb-3 text-3xl font-semibold tracking-tight sm:text-4xl">Consumir sustancias es más frecuente de lo que parece</h2>
          <p className="mb-9 max-w-[720px] text-[#46564F]">Porcentaje de personas de 16 a 75 años de zonas urbanas de todo el país que declararon haber consumido alguna vez.</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DATOS.map((d) => (
              <div key={d.t} className="rounded-[24px] border border-[#DCE4DE] bg-white p-6">
                <p className="mb-2 text-4xl font-bold tracking-tight text-[#163D32]">{d.n}</p>
                <p className="text-sm text-[#617069]">{d.t}</p>
              </div>
            ))}
          </div>
          <p className="mt-5 text-sm text-[#617069]">Fuente: <a className="underline" href={FUENTE_DATOS.url} target="_blank" rel="noopener noreferrer">{FUENTE_DATOS.texto}</a>. Haber consumido alguna vez no implica un consumo problemático.</p>
        </div>
      </section>

      <section className="border-t border-[#DCE4DE] bg-[#E9EEE8] py-16">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <p className="mb-3 text-xs font-bold uppercase tracking-[.18em] text-[#C67F21]">Dónde pedir ayuda</p>
          <h2 className="mb-9 text-3xl font-semibold tracking-tight sm:text-4xl">No estás solo/a: hay ayuda gratuita en todo el país</h2>
          <ListaRecursos />
          <a href="#/ayuda" className="mt-8 inline-flex min-h-11 items-center gap-2 font-bold text-[#163D32] underline decoration-[#E8A33D] decoration-2 underline-offset-8">Ver señales y más recursos <Icon name="arrow" /></a>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="mx-auto flex max-w-[1240px] items-center gap-5 px-5 sm:px-8">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#163D32] text-white"><Icon name="shield" size={27} /></div>
          <div>
            <p className="font-serif text-xl italic text-[#2D6A59]">Antes de empezar</p>
            <p className="max-w-[820px] text-lg font-semibold leading-snug">Es una herramienta de orientación para personas de 16 a 75 años. No diagnostica, no mide si tenés una adicción y no reemplaza la consulta con un profesional. Tus respuestas no se guardan.</p>
          </div>
        </div>
      </section>
    </>
  )
}
