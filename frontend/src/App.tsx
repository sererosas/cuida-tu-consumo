import { useEffect, useState } from 'react'
import { FUENTE_DATOS } from './ayuda'
import { BandaAyuda } from './components/Ayuda'
import { Icon } from './icons'
import AyudaPage from './pages/AyudaPage'
import Home from './pages/Home'
import Masivo from './pages/Masivo'
import Quiz from './pages/Quiz'

// Rutas con hash (#/supervisado): no requieren configuración extra en el servidor
function useRuta() {
  const leer = () => window.location.hash.replace(/^#/, '') || '/'
  const [ruta, setRuta] = useState(leer)
  useEffect(() => {
    const alCambiar = () => { setRuta(leer()); window.scrollTo({ top: 0 }) }
    window.addEventListener('hashchange', alCambiar)
    return () => window.removeEventListener('hashchange', alCambiar)
  }, [])
  return ruta
}

const NAV = [
  { ruta: '/', texto: 'Inicio' },
  { ruta: '/supervisado', texto: 'Señales de atención' },
  { ruta: '/no-supervisado', texto: 'Tu perfil de consumo' },
  { ruta: '/archivo', texto: 'Analizar un archivo' },
  { ruta: '/ayuda', texto: 'Dónde pedir ayuda' },
]

export default function App() {
  const ruta = useRuta()
  useEffect(() => { document.title = 'Cuidá tu consumo · Prevención y orientación' }, [])

  return (
    <div className="min-h-screen bg-[#F6F7F2] text-[#15231F]">
      <header className="border-b border-[#DCE4DE] bg-[#F6F7F2]/95">
        <div className="mx-auto flex h-[76px] max-w-[1240px] items-center justify-between px-5 sm:px-8">
          <a href="#/" aria-label="Cuidá tu consumo, inicio" className="flex min-h-11 items-center gap-2 text-sm font-bold tracking-tight sm:gap-3 sm:text-base lg:text-lg">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#163D32] text-[#F6F7F2] sm:h-10 sm:w-10"><Icon name="heart" size={20} /></span>
            <span>Cuidá <span className="text-[#956018]">tu consumo</span></span>
          </a>
          <nav aria-label="Navegación principal" className="hidden items-center gap-7 lg:flex">
            {NAV.map((n) => (
              <a key={n.ruta} href={`#${n.ruta}`} className={`nav-link ${ruta === n.ruta ? 'active' : ''}`}>{n.texto}</a>
            ))}
          </nav>
          <a href="tel:141" className="flex min-h-11 items-center gap-2 rounded-full border border-[#DCE4DE] bg-white px-4 text-sm font-bold transition hover:border-[#E8A33D]">
            <Icon name="phone" size={18} /> <span className="hidden sm:inline">Línea</span> 141
          </a>
        </div>
        <nav aria-label="Navegación" className="flex gap-2 overflow-x-auto px-5 pb-3 lg:hidden">
          {NAV.map((n) => (
            <a key={n.ruta} href={`#${n.ruta}`} className={`region-tab ${ruta === n.ruta ? 'active' : ''}`}>{n.texto}</a>
          ))}
        </nav>
      </header>

      <main>
        {ruta === '/supervisado' && <Quiz key="s" quizId="supervisado" />}
        {ruta === '/no-supervisado' && <Quiz key="n" quizId="no_supervisado" />}
        {ruta === '/archivo' && <Masivo />}
        {ruta === '/ayuda' && <AyudaPage />}
        {!['/supervisado', '/no-supervisado', '/archivo', '/ayuda'].includes(ruta) && <Home />}
      </main>

      <BandaAyuda />

      <footer className="bg-[#102A23] py-8 text-[#C8D7D1]">
        <div className="mx-auto flex max-w-[1240px] flex-col justify-between gap-3 px-5 text-sm sm:flex-row sm:px-8">
          <p>Herramienta de orientación y prevención. No reemplaza la consulta con un profesional de la salud.</p>
          <p>Fuente de los datos:{' '}
            <a className="underline decoration-[#E8A33D] underline-offset-4" href={FUENTE_DATOS.url} target="_blank" rel="noopener noreferrer">ENCoPraC 2022 (INDEC y SEDRONAR)</a>
          </p>
        </div>
      </footer>
    </div>
  )
}
