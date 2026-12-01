import { describe, expect, test } from 'bun:test'
import type { Cuenta, ProximoPago, Transaccion } from './acciones'
import { construirDatosDashboard } from './dashboard'
import { sumarDias } from './fechas'

const HOY = '2026-12-01'

function cuenta(overrides: Partial<Cuenta>): Cuenta {
  return {
    cuenta_id: 1,
    nombre: 'Cuenta',
    metodo: 'efectivo',
    balance_inicial: 0,
    saldo: 0,
    dia_corte: null,
    dia_pago: null,
    limite: null,
    ...overrides,
  }
}

function pago(overrides: Partial<ProximoPago>): ProximoPago {
  return {
    proximo_pago_id: 1,
    descripcion: 'Pago',
    monto: 0,
    fecha_vencimiento: HOY,
    pagado: false,
    domiciliado: false,
    cuenta_id: null,
    cuenta_nombre: null,
    recurrente: false,
    dia_cobro: null,
    frecuencia: 'unico',
    es_tarjeta: false,
    ...overrides,
  }
}

describe('construirDatosDashboard', () => {
  test('ensambla el panel con horizonte, alertas y presión futura', () => {
    const cuentas = [
      cuenta({ cuenta_id: 1, nombre: 'Efectivo', saldo: 100_000 }),
      cuenta({
        cuenta_id: 2,
        nombre: 'Débito',
        metodo: 'debito',
        saldo: 50_000,
      }),
      cuenta({
        cuenta_id: 3,
        nombre: 'Tarjeta',
        metodo: 'credito',
        saldo: 20_000,
      }),
    ]
    const pagos = [
      pago({
        proximo_pago_id: 1,
        descripcion: 'Renta',
        monto: 60_000,
        fecha_vencimiento: sumarDias(HOY, 2),
        domiciliado: true,
        cuenta_id: 2,
        recurrente: true,
        frecuencia: 'mensual',
        dia_cobro: 3,
      }),
      pago({
        proximo_pago_id: 2,
        descripcion: 'Seguro',
        monto: 30_000,
        fecha_vencimiento: sumarDias(HOY, 40),
      }),
      pago({
        proximo_pago_id: 3,
        descripcion: 'Pago estimado de tarjeta',
        monto: 15_000,
        fecha_vencimiento: sumarDias(HOY, 5),
        cuenta_id: 3,
        es_tarjeta: true,
        recurrente: true,
        frecuencia: 'mensual',
        dia_cobro: 6,
      }),
      pago({
        proximo_pago_id: 4,
        descripcion: 'Tarjeta sin deuda',
        monto: 0,
        fecha_vencimiento: sumarDias(HOY, 5),
        cuenta_id: 3,
        es_tarjeta: true,
      }),
    ]
    const movimientos: Transaccion[] = [
      {
        transaccion_id: 10,
        cuenta_id: 7,
        tipo: 'egreso',
        monto: 5_000,
        fecha: HOY,
        descripcion: 'Cuenta archivada',
        operacion: 'gasto',
        categoria_id: 1,
      },
    ]
    const nombresCuenta = new Map([
      [1, 'Efectivo'],
      [2, 'Débito'],
      [3, 'Tarjeta'],
      [7, 'Cuenta vieja'],
    ])
    const configuracion = {
      vista: 'escritorio',
      widgets: { activos: ['flujo-mensual', 'inventado'] },
      proximoIngreso: sumarDias(HOY, 10),
      frecuenciaProximoIngreso: 'quincenal',
      horizontePreferido: null,
      horizonteFecha: null,
      actualizado: sumarDias(HOY, -10),
    }

    const datos = construirDatosDashboard({
      cuentas,
      pagos,
      movimientos,
      nombresCuenta,
      categorias: [
        { categoria_id: 1, nombre: 'Súper' },
        { categoria_id: 2, nombre: 'Comida' },
      ],
      movimientosAnalitica: [
        { tipo: 'egreso', monto: 5_000, fecha: HOY, categoria_id: 1 },
      ],
      flujoMensual: [
        { mes: '2026-11', ingresos: 100_000, egresos: 50_000 },
        { mes: '2026-12', ingresos: 80_000, egresos: 20_000 },
      ],
      configuracion,
      hoy: HOY,
    })

    expect(datos.horizonte.tipo).toBe('ingreso')
    expect(datos.horizonte.fechaLimite).toBe(sumarDias(HOY, 10))
    expect(datos.dineroLiquido).toBe(150_000)
    expect(datos.totalPagos).toBe(75_000)
    expect(datos.disponibleReal).toBe(75_000)
    expect(datos.presionFutura.map((item) => item.descripcion)).toEqual([
      'Seguro',
    ])
    expect(datos.pagos.some((item) => item.descripcion === 'Tarjeta sin deuda')).toBe(false)
    expect(datos.alertas).toHaveLength(1)
    expect(datos.alertas[0]).toMatchObject({
      descripcion: 'Renta',
      cuentaNombre: 'Débito',
      faltante: 10_000,
    })
    expect(datos.categorias).toEqual({ '1': 'Súper', '2': 'Comida' })
    expect(datos.widgetsActivos).toEqual(['flujo-mensual'])
    expect(datos.vista).toBe('escritorio')
    expect(datos.movimientos[0].cuenta_nombre).toBe('Cuenta vieja')
    expect(datos.pagos[0].cuenta_nombre).toBe('Débito')
    expect(datos.proximoIngreso).toBe(sumarDias(HOY, 10))
    expect(datos.frecuenciaProximoIngreso).toBe('quincenal')
    expect(datos.desactualizado).toBe(true)
  })
})
