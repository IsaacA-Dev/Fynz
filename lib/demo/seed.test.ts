import { describe, expect, test } from 'bun:test'
import {
  descomponer,
  desdeFecha,
  diasEntre,
  esAtrasado,
} from '../fechas'
import { pagosSemanalesEnVentana } from '../checklist-semanal'
import { construirDatosDemo } from './estado'
import { crearEstadoDemo } from './seed'

const FECHAS = [
  '2026-01-01',
  '2026-02-28',
  '2026-03-31',
  '2026-07-15',
  '2026-12-31',
  '2028-02-29',
]

function fechaValida(fecha: string): boolean {
  const partes = descomponer(fecha)
  return partes != null && desdeFecha(partes.anio, partes.mes, partes.dia) === fecha
}

function esEnteroPositivo(valor: number): boolean {
  return Number.isInteger(valor) && valor > 0
}

describe('crearEstadoDemo', () => {
  test('es determinista y no usa la fecha del sistema', () => {
    const primero = crearEstadoDemo('2026-07-15')
    const segundo = crearEstadoDemo('2026-07-15')

    expect(primero).toEqual(segundo)
    expect(primero.hoy).toBe('2026-07-15')
    expect(
      primero.movimientos.every((movimiento) =>
        fechaValida(movimiento.fecha)
      )
    ).toBe(true)
    expect(
      primero.movimientos.every(
        (movimiento) => movimiento.fecha <= '2026-07-15'
      )
    ).toBe(true)
  })

  for (const hoy of FECHAS) {
    test(`produce un panel coherente el ${hoy}`, () => {
      const estado = crearEstadoDemo(hoy)
      const datos = construirDatosDemo(estado)

      expect(estado.hoy).toBe(hoy)
      expect(datos.cuentas).toHaveLength(3)
      expect(datos.cuentas.filter((cuenta) => cuenta.metodo === 'efectivo')).toHaveLength(1)
      expect(datos.cuentas.filter((cuenta) => cuenta.metodo === 'debito')).toHaveLength(1)
      expect(datos.cuentas.filter((cuenta) => cuenta.metodo === 'credito')).toHaveLength(1)

      const tarjeta = datos.cuentas.find((cuenta) => cuenta.metodo === 'credito')!
      expect(tarjeta.limite).not.toBeNull()
      expect(tarjeta.dia_corte).not.toBeNull()
      expect(tarjeta.dia_pago).not.toBeNull()
      expect(tarjeta.saldo).toBeGreaterThan(0)

      expect(estado.categorias.length).toBeGreaterThanOrEqual(7)
      expect(estado.movimientos.length).toBeGreaterThan(30)
      expect(estado.movimientos.every((movimiento) => fechaValida(movimiento.fecha))).toBe(true)
      expect(
        estado.movimientos.every(
          (movimiento) => movimiento.fecha <= hoy && esEnteroPositivo(movimiento.monto)
        )
      ).toBe(true)
      expect(
        new Set(estado.movimientos.map((movimiento) => movimiento.transaccion_id)).size
      ).toBe(estado.movimientos.length)

      expect(estado.pagos.every((pago) => fechaValida(pago.fecha_vencimiento))).toBe(true)
      expect(estado.pagos.every((pago) => esEnteroPositivo(pago.monto))).toBe(true)
      expect(
        new Set(estado.pagos.map((pago) => pago.proximo_pago_id)).size
      ).toBe(estado.pagos.length)

      const semanales = pagosSemanalesEnVentana(datos.pagos, hoy)
      expect(semanales).toHaveLength(2)
      expect(semanales.map((pago) => pago.descripcion).sort()).toEqual([
        'Comedor',
        'Transporte',
      ])
      expect(semanales.every((pago) => diasEntre(hoy, pago.fecha_vencimiento) <= 1)).toBe(true)

      expect(datos.dineroLiquido).toBeGreaterThan(0)
      expect(datos.totalPagos).toBeGreaterThan(0)
      expect(datos.disponibleReal).toBeGreaterThan(0)
      expect(datos.disponibleReal).toBe(datos.dineroLiquido - datos.totalPagos)
      expect(Number.isFinite(datos.dineroLiquido)).toBe(true)
      expect(Number.isFinite(datos.totalPagos)).toBe(true)
      expect(Number.isFinite(datos.disponibleReal)).toBe(true)
      expect(datos.cuentas.every((cuenta) => Number.isFinite(cuenta.saldo))).toBe(true)
      expect(datos.pagos.every((pago) => Number.isFinite(pago.monto))).toBe(true)

      expect(datos.alertas.length).toBeGreaterThanOrEqual(1)
      expect(
        datos.alertas.every(
          (alerta) => esEnteroPositivo(alerta.faltante) && fechaValida(alerta.fechaVencimiento)
        )
      ).toBe(true)
      expect(
        datos.alertas.some((alerta) => alerta.descripcion === 'Renta')
      ).toBe(true)

      expect(datos.presionFutura.length).toBeGreaterThanOrEqual(1)
      expect(
        datos.presionFutura.every(
          (pago) => diasEntre(hoy, pago.fecha_vencimiento) > 0
        )
      ).toBe(true)

      const pagoTarjeta = datos.pagos.find((pago) => pago.es_tarjeta)
      expect(pagoTarjeta).toBeDefined()
      expect(pagoTarjeta!.fecha_vencimiento > hoy).toBe(true)
      expect(
        diasEntre(hoy, pagoTarjeta!.fecha_vencimiento)
      ).toBeLessThanOrEqual(10)
      expect(pagoTarjeta!.monto).toBeGreaterThan(0)

      expect(datos.movimientos.length).toBeGreaterThan(0)
      expect(datos.movimientos.every((movimiento) => fechaValida(movimiento.fecha))).toBe(true)
      expect(
        datos.movimientos.every((movimiento) => movimiento.cuenta_nombre.length > 0)
      ).toBe(true)

      expect(
        datos.movimientosAnalitica.every(
          (movimiento) =>
            movimiento.categoria_id == null ||
            datos.categorias[String(movimiento.categoria_id)] != null
        )
      ).toBe(true)

      const mesesConDatos = datos.flujoMensual.filter(
        (mes) => mes.ingresos > 0 || mes.egresos > 0
      )
      expect(mesesConDatos.length).toBeGreaterThanOrEqual(3)

      expect(datos.widgetsActivos).toEqual([
        'saldo-por-cuenta',
        'flujo-mensual',
        'gastos-categoria',
      ])
    })
  }

  test('los pagos atrasados y la presión futura respetan el horizonte', () => {
    const hoy = '2026-06-10'
    const datos = construirDatosDemo(crearEstadoDemo(hoy))
    const limite = datos.horizonte.fechaLimite

    for (const pago of datos.presionFutura) {
      expect(diasEntre(limite, pago.fecha_vencimiento)).toBeGreaterThan(0)
    }

    for (const alerta of datos.alertas) {
      expect(
        esAtrasado(alerta.fechaVencimiento, hoy) ||
          alerta.fechaVencimiento <= limite
      ).toBe(true)
    }
  })
})
