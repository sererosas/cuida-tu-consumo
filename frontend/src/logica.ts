import type { Pregunta, Respuestas } from './types'

/** Preguntas que corresponde mostrar: si se responde "No" a un filtro, se saltean las que dependen de él.
 *  Es la misma regla que aplica el backend (cuestionarios.py). */
export function visibles(preguntas: Pregunta[], respuestas: Respuestas): Pregunta[] {
  const omitidas = new Set<string>()
  const lista: Pregunta[] = []
  for (const p of preguntas) {
    if (omitidas.has(p.id)) continue
    lista.push(p)
    if (respuestas[p.id] === 0 && p.efecto_si_no) p.saltar_si_no?.forEach((id) => omitidas.add(id))
  }
  return lista
}

export type Categoria = { nombre: string; icono: 'user' | 'wine' | 'flame' | 'pill' | 'shield' | 'eye' | 'star' | 'pin' }

export function categoria(p: Pregunta): Categoria {
  if (p.id === 'edad') return { nombre: 'Datos personales', icono: 'user' }
  if (/alcohol|al07|tragos/.test(p.id)) return { nombre: 'Alcohol', icono: 'wine' }
  if (/tabaco|ta06/.test(p.id)) return { nombre: 'Tabaco', icono: 'flame' }
  if (p.id === 'tranq') return { nombre: 'Tranquilizantes', icono: 'pill' }
  if (p.id.startsWith('riesgo')) return { nombre: 'Percepción de riesgo', icono: 'shield' }
  if (/ofrec|facil/.test(p.id)) return { nombre: 'Disponibilidad y ofrecimiento', icono: 'eye' }
  if (p.id === 'arte') return { nombre: 'Actividades', icono: 'star' }
  return { nombre: 'Pregunta', icono: 'pin' }
}
