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
  consejos: string[]
  grupos: Grupo[]
  aviso: string
}

export type Resultado = ResultadoSupervisado | ResultadoNoSupervisado

export type QuizId = 'supervisado' | 'no_supervisado'
