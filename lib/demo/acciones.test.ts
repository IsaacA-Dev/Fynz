import { describe, expect, test } from 'bun:test'
import { crearAccionesDemo } from './acciones'
import { crearEstadoDemo } from './seed'

const HOY = '2026-12-01'

function crearAcciones() {
  let estado = crearEstadoDemo(HOY)
  const acciones = crearAccionesDemo(
    () => estado,
    (nuevo) => {
      estado = nuevo
    }
  )
  return { acciones, estado: () => estado }
}

describe('crearAccionesDemo', () => {
  test('una lectura inmediata después de crear ve la categoría nueva', async () => {
    const { acciones } = crearAcciones()

    const creada = await acciones.crearCategoria('Mascotas')
    expect(creada.ok).toBe(true)

    const categorias = await acciones.listarCategorias()
    expect(
      categorias.some((categoria) => categoria.nombre === 'Mascotas')
    ).toBe(true)
  })

  test('una acción inválida no muta el estado', async () => {
    const { acciones, estado } = crearAcciones()
    const antes = estado()

    const resultado = await acciones.registrarMovimiento({
      cuentaId: 1,
      tipo: 'egreso',
      monto: 0,
    })

    expect(resultado.ok).toBe(false)
    expect(estado()).toBe(antes)
  })

  test('las acciones de configuración actualizan el panel derivado', async () => {
    const { acciones, estado } = crearAcciones()

    const resultado = await acciones.guardarHorizonte({
      preferido: 7,
      fecha: null,
    })
    expect(resultado.ok).toBe(true)

    const { construirDatosDemo } = await import('./estado')
    expect(construirDatosDemo(estado()).horizonte.dias).toBe(7)
  })
})
