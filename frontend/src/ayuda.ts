export type Recurso = { numero: string; tel: string; nombre: string; texto: string; destacado?: boolean }

// Fuentes: argentina.gob.ar (Línea 141 de SEDRONAR; Ministerio de Salud de la Nación)
export const RECURSOS: Recurso[] = [
  { numero: '141', tel: '141', nombre: 'Línea 141 (SEDRONAR)', destacado: true,
    texto: 'Orientación y contención sobre consumos de sustancias, para vos o para alguien que te preocupa. Es gratuita, anónima, atiende todos los días las 24 horas y funciona en todo el país.' },
  { numero: '0800-999-0091', tel: '08009990091', nombre: 'Urgencia en salud mental',
    texto: 'Atención gratuita y confidencial, las 24 horas, todos los días del año y en todo el país.' },
  { numero: '0800-999-3040', tel: '08009993040', nombre: 'Ayuda para dejar de fumar',
    texto: 'Línea gratuita del Ministerio de Salud de la Nación con acompañamiento para dejar el tabaco.' },
  { numero: '911', tel: '911', nombre: 'Emergencias',
    texto: 'Si hay riesgo inmediato para la vida o una emergencia médica, llamá al 911.' },
]

export const FUENTE_DATOS = {
  texto: 'Encuesta Nacional sobre Consumos y Prácticas de Cuidado 2022 (INDEC y SEDRONAR)',
  url: 'https://www.argentina.gob.ar/sites/default/files/sedronar_indec_2023_encuesta_nacional_sobre_consumos_y_practicas_de_cuidado_2022_encoprac.pdf',
}

export const ENLACES_AYUDA = [
  { texto: 'Recuperación de adicciones: servicios y líneas de ayuda (argentina.gob.ar)', url: 'https://www.argentina.gob.ar/tema/cuidarlasalud/recuperacion-de-adicciones' },
  { texto: 'Línea Nacional de Orientación y Apoyo en la Urgencia de Salud Mental (argentina.gob.ar)', url: 'https://www.argentina.gob.ar/node/513585' },
]
