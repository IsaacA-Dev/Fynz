export interface CategoriaConUsos {
  categoria_id: number
  nombre: string
  usos: number
}

export type ResultadoCategoria =
  | { ok: true; categoriaId?: number }
  | { ok: false; error: string }

export const CATEGORIAS_SUGERIDAS = [
  'Comida',
  'Servicios',
  'Renta',
  'Transporte',
  'Salud',
  'Entretenimiento',
  'Otros',
]

export function normalizarNombreCategoria(nombre: string): string | null {
  const limpio = nombre.trim().replace(/\s+/g, ' ')
  if (limpio === '' || limpio.length > 40) return null
  return limpio
}
