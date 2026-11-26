import type { Cuestionario, QuizId, Resultado, ResultadoMasivo, Respuestas } from './types'

const BASE = import.meta.env.VITE_API_URL ?? ''

const RUTAS: Record<QuizId, string> = {
  supervisado: '/api/supervisado/predecir',
  no_supervisado: '/api/no-supervisado/asignar',
}

async function pedir<T>(url: string, init?: RequestInit): Promise<T> {
  let r: Response
  try {
    r = await fetch(BASE + url, init)
  } catch {
    throw new Error('No se pudo conectar con el servidor. Verificá que el backend esté en ejecución.')
  }
  if (!r.ok) {
    let detalle = ''
    try {
      const d = (await r.json()).detail
      detalle = typeof d === 'string' ? d : [d?.mensaje, ...(d?.errores ?? [])].filter(Boolean).join(' · ')
    } catch { /* sin cuerpo */ }
    throw new Error(detalle || `Error del servidor (${r.status}).`)
  }
  return r.json() as Promise<T>
}

export const getCuestionario = (id: QuizId) => pedir<Cuestionario>(`/api/cuestionarios/${id}`)

export const enviarRespuestas = (id: QuizId, respuestas: Respuestas) =>
  pedir<Resultado>(RUTAS[id], {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ respuestas }),
  })

export const analizarArchivo = (id: QuizId, archivo: File) => {
  const datos = new FormData()
  datos.append('archivo', archivo)
  return pedir<ResultadoMasivo>(`/api/masivo/${id}`, { method: 'POST', body: datos })
}
