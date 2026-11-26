export type Opcion = { valor: number; etiqueta: string }

export type Pregunta = {
  id: string
  variable: string | null
  tipo: 'opciones' | 'numero'
  texto: string
  opciones?: Opcion[]
  min?: number
  max?: number
  paso?: number
  depende_de?: string
  efecto_si_no?: Record<string, number>
  saltar_si_no?: string[]
}

export type Cuestionario = {
  id: string
  titulo: string
  modelo: string
  variables_modelo: string[]
  preguntas: Pregunta[]
}

export type Respuestas = Record<string, number>

export type ResultadoSupervisado = {
  clasificacion: 'alto' | 'bajo'
  puntaje: number
  umbral: number
  titulo: string
  mensaje: string
  recomendaciones: string[]
  considera: string
  contexto: string
  aviso: string
}

export type Grupo = { grupo: number; nombre: string; titulo: string }

export type ResultadoNoSupervisado = {
  grupo: number
  nombre: string
  titulo: string
  descripcion: string
  nota?: string | null
  consejos: string[]
  grupos: Grupo[]
  aviso: string
}

export type Resultado = ResultadoSupervisado | ResultadoNoSupervisado

export type QuizId = 'supervisado' | 'no_supervisado'

/* ---------- Análisis de un archivo ---------- */
export type Panel = {
  titulo: string
  base: string | null
  orientacion: 'horizontal' | 'vertical'
  categorias: string[]
  conteos: number[]
  porcentajes: number[]
}

export type Grafico = { id: string; titulo: string; lectura: string; paneles: Panel[] }

export type FilaMasiva = {
  fila: number
  resultado: string
  nivel?: number
  ajustado?: boolean
  datos: Record<string, string>
}

export type ResultadoMasivo = {
  analisis: QuizId
  resultado_titulo: string
  total_filas: number
  analizadas: number
  descartadas: number
  problemas: { fila: number; motivo: string }[]
  columnas: { clave: string; titulo: string }[]
  filas: FilaMasiva[]
  graficos: Grafico[]
  resumen:
    | { con_senales: number; sin_senales: number; porcentaje_con_senales: number }
    | { perfiles: { titulo: string; cantidad: number; porcentaje: number }[]; reasignadas: number }
    | null
}
