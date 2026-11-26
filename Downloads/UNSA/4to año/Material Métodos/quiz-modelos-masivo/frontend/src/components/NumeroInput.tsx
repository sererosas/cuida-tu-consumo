import { useState } from 'react'

type Props = { min: number; max: number; paso: number; valor: number | undefined; onChange: (v: number | undefined) => void }

export default function NumeroInput({ min, max, paso, valor, onChange }: Props) {
  const [texto, setTexto] = useState(valor === undefined ? '' : String(valor))

  function cambiar(t: string) {
    setTexto(t)
    const n = Number(t)
    onChange(t.trim() !== '' && Number.isInteger(n) && n >= min && n <= max ? n : undefined)
  }
  const sumar = (d: number) => cambiar(String(Math.min(max, Math.max(min, (valor ?? (d > 0 ? min - paso : min + paso)) + d * paso))))
  const fuera = texto.trim() !== '' && valor === undefined

  return (
    <div>
      <div className="flex items-center gap-3">
        <button type="button" className="step-btn" aria-label="Restar" onClick={() => sumar(-1)} disabled={valor !== undefined && valor <= min}>−</button>
        <input className="num-input" type="number" inputMode="numeric" min={min} max={max} step={paso} value={texto}
               onChange={(e) => cambiar(e.target.value)} aria-label="Respuesta numérica" aria-invalid={fuera} />
        <button type="button" className="step-btn" aria-label="Sumar" onClick={() => sumar(1)} disabled={valor !== undefined && valor >= max}>+</button>
      </div>
      <p className={`mt-3 text-sm ${fuera ? 'text-[#F3B3AA]' : 'text-[#A8C5BA]'}`}>
        {fuera ? `Ingresá un número entero entre ${min} y ${max}.` : `Un número entero entre ${min} y ${max}.`}
      </p>
    </div>
  )
}
