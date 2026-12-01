import { describe, expect, test } from 'bun:test'
import type { Respuesta } from '../acciones'
import { pagosSemanalesEnVentana } from '../checklist-semanal'
import { diasEntre, sumarDias } from '../fechas'
import { construirDatosDemo } from './estado'
import {
  actualizarCuentaDemo,
  actualizarProximoPagoDemo,
  adelantarPeriodoDemo,
  crearCategoriaDemo,
  crearCuentaDemo,
  crearProximoPagoDemo,
  eliminarCategoriaDemo,
  eliminarCuentaDemo,
  eliminarProximoPagoDemo,
  guardarHorizonteDemo,
  guardarMontoManualTarjetaDemo,
  guardarWidgetsActivosDemo,
  liquidarPagoDemo,
  ponerAlDiaDemo,
  registrarMovimientoDemo,
  renombrarCategoriaDemo,
  transferirDemo,
  type ResultadoTransicion,
} from './motor'
import { crearEstadoDemo } from './seed'

const HOY = '2026-12-01'

function aplicar(resultado: ResultadoTransicion<Respuesta>): ReturnType<typeof crearEstadoDemo> {
  if (!resultado.resultado.ok) throw new Error(resultado.resultado.error)
  return resultado.estado
}

function estadoInicial() {
  return crearEstadoDemo(HOY)
}

function cuentaLiquida(estado: ReturnType<typeof estadoInicial>) {
  const datos = construirDatosDemo(estado)
  return datos.cuentas.find((cuenta) => cuenta.metodo === 'efectivo')!
}

describe('motor demo — movimientos', () => {
  test('un gasto de efectivo baja liquidez y Disponible Real', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const cuenta = cuentaLiquida(estado)

    const resultado = registrarMovimientoDemo(estado, {
      cuentaId: cuenta.cuenta_id,
      tipo: 'egreso',
      monto: 12_345,
      descripcion: 'Prueba',
      categoriaId: 1,
    })
    const despues = construirDatosDemo(aplicar(resultado))

    expect(despues.disponibleReal).toBe(antes.disponibleReal - 12_345)
    expect(despues.dineroLiquido).toBe(antes.dineroLiquido - 12_345)
    expect(despues.movimientos[0].descripcion).toBe('Prueba')
  })

  test('un ingreso aumenta liquidez y Disponible Real', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const cuenta = cuentaLiquida(estado)

    const resultado = registrarMovimientoDemo(estado, {
      cuentaId: cuenta.cuenta_id,
      tipo: 'ingreso',
      monto: 50_000,
      descripcion: 'Venta',
    })
    const despues = construirDatosDemo(aplicar(resultado))

    expect(despues.disponibleReal).toBe(antes.disponibleReal + 50_000)
    expect(despues.dineroLiquido).toBe(antes.dineroLiquido + 50_000)
  })

  test('una transferencia no altera el Disponible Real ni la liquidez total', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const origen = antes.cuentas.find((cuenta) => cuenta.metodo === 'efectivo')!
    const destino = antes.cuentas.find((cuenta) => cuenta.metodo === 'debito')!

    const resultado = transferirDemo(estado, {
      cuentaOrigen: origen.cuenta_id,
      cuentaDestino: destino.cuenta_id,
      monto: 100_000,
      origenNombre: origen.nombre,
      destinoNombre: destino.nombre,
    })
    const siguiente = aplicar(resultado)
    const despues = construirDatosDemo(siguiente)

    expect(despues.disponibleReal).toBe(antes.disponibleReal)
    expect(despues.dineroLiquido).toBe(antes.dineroLiquido)
    expect(
      despues.cuentas.find((cuenta) => cuenta.cuenta_id === origen.cuenta_id)!.saldo
    ).toBe(origen.saldo - 100_000)
    expect(
      despues.cuentas.find((cuenta) => cuenta.cuenta_id === destino.cuenta_id)!.saldo
    ).toBe(destino.saldo + 100_000)

    const nuevas = siguiente.movimientos.slice(-2)
    expect(nuevas).toHaveLength(2)
    expect(nuevas[0].operacion).toBe('transferencia')
    expect(nuevas[0].relacionada_id).toBe(nuevas[1].transaccion_id)
    expect(nuevas[1].relacionada_id).toBe(nuevas[0].transaccion_id)
  })

  test('una compra con tarjeta aumenta deuda sin tocar la liquidez', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const tarjeta = antes.cuentas.find((cuenta) => cuenta.metodo === 'credito')!

    const resultado = registrarMovimientoDemo(estado, {
      cuentaId: tarjeta.cuenta_id,
      tipo: 'egreso',
      monto: 25_000,
      descripcion: 'Compra demo',
      categoriaId: 2,
    })
    const despues = construirDatosDemo(aplicar(resultado))

    expect(despues.dineroLiquido).toBe(antes.dineroLiquido)
    expect(despues.disponibleReal).toBe(antes.disponibleReal)
    expect(
      despues.cuentas.find((cuenta) => cuenta.cuenta_id === tarjeta.cuenta_id)!.saldo
    ).toBe(tarjeta.saldo + 25_000)
  })
})

describe('motor demo — pagos', () => {
  test('liquidar la tarjeta reduce deuda y liquidez y ajusta el compromiso', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const tarjeta = antes.cuentas.find((cuenta) => cuenta.metodo === 'credito')!
    const debito = antes.cuentas.find((cuenta) => cuenta.metodo === 'debito')!
    const pagoTarjeta = antes.pagos.find((pago) => pago.es_tarjeta)!

    const resultado = liquidarPagoDemo(estado, pagoTarjeta.proximo_pago_id, {
      cuentaId: debito.cuenta_id,
      monto: pagoTarjeta.monto,
    })
    const despues = construirDatosDemo(aplicar(resultado))

    expect(despues.dineroLiquido).toBe(antes.dineroLiquido - pagoTarjeta.monto)
    expect(despues.disponibleReal).toBe(antes.disponibleReal)
    expect(
      despues.cuentas.find((cuenta) => cuenta.cuenta_id === tarjeta.cuenta_id)!.saldo
    ).toBe(tarjeta.saldo - pagoTarjeta.monto)
    expect(
      despues.pagos.some((pago) => pago.proximo_pago_id === pagoTarjeta.proximo_pago_id)
    ).toBe(false)
  })

  test('liquidar un pago semanal genera el siguiente +7 días', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const semanal = pagosSemanalesEnVentana(antes.pagos, HOY)[0]
    const cuenta = cuentaLiquida(estado)

    const resultado = liquidarPagoDemo(estado, semanal.proximo_pago_id, {
      cuentaId: cuenta.cuenta_id,
      monto: semanal.monto,
    })
    const despues = construirDatosDemo(aplicar(resultado))
    const siguiente = despues.pagos.find(
      (pago) =>
        !pago.es_tarjeta &&
        pago.descripcion === semanal.descripcion &&
        pago.fecha_vencimiento === sumarDias(semanal.fecha_vencimiento, 7)
    )

    expect(siguiente).toBeDefined()
    expect(siguiente!.monto).toBe(semanal.monto)
    expect(despues.dineroLiquido).toBe(antes.dineroLiquido - semanal.monto)
  })

  test('liquidar un pago mensual conserva el monto planificado', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const renta = antes.pagos.find((pago) => pago.descripcion === 'Renta')!
    const debito = antes.cuentas.find((cuenta) => cuenta.metodo === 'debito')!

    const resultado = liquidarPagoDemo(estado, renta.proximo_pago_id, {
      cuentaId: debito.cuenta_id,
      monto: renta.monto - 50_000,
    })
    const despues = construirDatosDemo(aplicar(resultado))
    const siguiente = despues.pagos.find(
      (pago) => pago.descripcion === 'Renta' && pago.fecha_vencimiento > renta.fecha_vencimiento
    )

    expect(siguiente).toBeDefined()
    expect(siguiente!.monto).toBe(renta.monto)
    expect(diasEntre(renta.fecha_vencimiento, siguiente!.fecha_vencimiento)).toBeGreaterThanOrEqual(28)
  })

  test('el monto manual del ciclo de tarjeta cambia el compromiso', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const pago = antes.pagos.find((actual) => actual.es_tarjeta)!
    const nuevoMonto = pago.monto - 100_000

    const resultado = guardarMontoManualTarjetaDemo(
      estado,
      pago.proximo_pago_id,
      { objetivoManual: nuevoMonto, minimo: 50_000 }
    )
    const despues = construirDatosDemo(aplicar(resultado))
    const actualizado = despues.pagos.find((actual) => actual.es_tarjeta)!

    expect(actualizado.monto).toBe(nuevoMonto)
    expect(actualizado.minimo).toBe(50_000)
  })

  test('adelantar el siguiente periodo no liquida el actual', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const renta = antes.pagos.find((pago) => pago.descripcion === 'Renta')!

    const resultado = adelantarPeriodoDemo(estado, renta.proximo_pago_id)
    const despues = construirDatosDemo(aplicar(resultado))

    expect(despues.pagos.filter((pago) => pago.descripcion === 'Renta')).toHaveLength(2)
    expect(despues.pagos.some((pago) => pago.proximo_pago_id === renta.proximo_pago_id)).toBe(true)
  })
})

describe('motor demo — configuración, cuentas y categorías', () => {
  test('cambiar el horizonte recalcula Disponible Real y presión futura', () => {
    const estado = estadoInicial()
    const auto = construirDatosDemo(estado)
    const resultado = guardarHorizonteDemo(estado, { preferido: 7, fecha: null })
    const corto = construirDatosDemo(aplicar(resultado))

    expect(corto.horizonte.tipo).toBe('dias')
    expect(corto.horizonte.dias).toBe(7)
    expect(corto.horizonte.fechaLimite).toBe(sumarDias(HOY, 7))
    expect(corto.disponibleReal).toBeGreaterThanOrEqual(auto.disponibleReal)
    expect(corto.presionFutura.length).toBeGreaterThanOrEqual(auto.presionFutura.length)
  })

  test('los widgets se sanean contra el catálogo', () => {
    const estado = estadoInicial()
    const resultado = guardarWidgetsActivosDemo(estado, [
      'flujo-mensual',
      'inexistente',
    ])

    expect(construirDatosDemo(aplicar(resultado)).widgetsActivos).toEqual([
      'flujo-mensual',
    ])
  })

  test('crear, renombrar y eliminar categorías mantiene el historial', () => {
    const estado = estadoInicial()
    const creada = crearCategoriaDemo(estado, 'Mascotas')
    expect(creada.resultado.ok).toBe(true)
    if (!creada.resultado.ok || creada.resultado.categoriaId == null) return
    const categoriaId = creada.resultado.categoriaId

    const conCategoria = creada.estado
    const renombrada = renombrarCategoriaDemo(
      conCategoria,
      categoriaId,
      'Mascota'
    )
    expect(renombrada.resultado.ok).toBe(true)

    const eliminada = eliminarCategoriaDemo(renombrada.estado, categoriaId)
    const datos = construirDatosDemo(aplicar(eliminada))

    expect(datos.categorias[String(categoriaId)]).toBeUndefined()
    expect(
      eliminada.estado.movimientos.every(
        (movimiento) => movimiento.categoria_id !== categoriaId
      )
    ).toBe(true)
  })

  test('editar una cuenta ajusta el saldo con un movimiento trazable', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const efectivo = antes.cuentas.find((cuenta) => cuenta.metodo === 'efectivo')!

    const resultado = actualizarCuentaDemo(estado, efectivo.cuenta_id, {
      nombre: efectivo.nombre,
      metodo: efectivo.metodo,
      saldoObjetivo: efectivo.saldo + 20_000,
    })
    const despues = construirDatosDemo(aplicar(resultado))

    expect(
      despues.cuentas.find((cuenta) => cuenta.cuenta_id === efectivo.cuenta_id)!.saldo
    ).toBe(efectivo.saldo + 20_000)
    expect(
      despues.movimientos.some(
        (movimiento) => movimiento.operacion === 'ajuste'
      )
    ).toBe(true)
  })

  test('eliminar una cuenta la archiva y conserva su nombre en el historial', () => {
    const estado = estadoInicial()
    const antes = construirDatosDemo(estado)
    const efectivo = antes.cuentas.find((cuenta) => cuenta.metodo === 'efectivo')!

    const despues = construirDatosDemo(
      aplicar(eliminarCuentaDemo(estado, efectivo.cuenta_id))
    )

    expect(despues.cuentas.some((cuenta) => cuenta.cuenta_id === efectivo.cuenta_id)).toBe(false)
    expect(
      despues.movimientos.some(
        (movimiento) => movimiento.cuenta_nombre === efectivo.nombre
      )
    ).toBe(true)
  })

  test('crear y editar una cuenta nueva funciona en memoria', () => {
    const estado = estadoInicial()
    const creada = crearCuentaDemo(estado, {
      nombre: 'Ahorro demo',
      metodo: 'debito',
      balanceInicial: 300_000,
    })
    const siguiente = aplicar(creada)
    const datos = construirDatosDemo(siguiente)
    const cuenta = datos.cuentas.find((actual) => actual.nombre === 'Ahorro demo')!

    expect(cuenta).toBeDefined()
    expect(cuenta.saldo).toBe(300_000)

    const editada = actualizarCuentaDemo(siguiente, cuenta.cuenta_id, {
      nombre: 'Ahorro',
      metodo: 'debito',
      saldoObjetivo: 250_000,
    })
    expect(
      construirDatosDemo(aplicar(editada)).cuentas.find(
        (actual) => actual.cuenta_id === cuenta.cuenta_id
      )!.saldo
    ).toBe(250_000)
  })

  test('crear un pago único y editarlo mantiene coherencia', () => {
    const estado = estadoInicial()
    const creado = crearProximoPagoDemo(estado, {
      descripcion: 'Trámite',
      monto: 25_000,
      fechaVencimiento: sumarDias(HOY, 20),
      frecuencia: 'unico',
      domiciliado: false,
      cuentaId: null,
      diaCobro: null,
    })
    const conPago = aplicar(creado)
    const pago = construirDatosDemo(conPago).pagos.find(
      (actual) => actual.descripcion === 'Trámite'
    )!

    expect(pago.fecha_vencimiento).toBe(sumarDias(HOY, 20))

    const editado = actualizarProximoPagoDemo(conPago, pago.proximo_pago_id, {
      descripcion: 'Trámite editado',
      monto: 30_000,
      fechaVencimiento: sumarDias(HOY, 25),
      frecuencia: 'unico',
      domiciliado: false,
      cuentaId: null,
      diaCobro: null,
    })
    const actualizado = construirDatosDemo(aplicar(editado)).pagos.find(
      (actual) => actual.proximo_pago_id === pago.proximo_pago_id
    )!

    expect(actualizado.descripcion).toBe('Trámite editado')
    expect(actualizado.monto).toBe(30_000)
    expect(actualizado.fecha_vencimiento).toBe(sumarDias(HOY, 25))
  })

  test('poner al día liquida vencidos y ajusta el saldo final', () => {
    const estado = estadoInicial()
    const conVencido = aplicar(
      crearProximoPagoDemo(estado, {
        descripcion: 'Vencido',
        monto: 10_000,
        fechaVencimiento: sumarDias(HOY, -3),
        frecuencia: 'unico',
        domiciliado: false,
        cuentaId: null,
        diaCobro: null,
      })
    )
    const antes = construirDatosDemo(conVencido)
    const vencido = antes.pagos.find((pago) => pago.descripcion === 'Vencido')!
    const efectivo = antes.cuentas.find((cuenta) => cuenta.metodo === 'efectivo')!
    const objetivo = efectivo.saldo - 5_000

    const resultado = ponerAlDiaDemo(conVencido, {
      ajustes: [{ cuentaId: efectivo.cuenta_id, saldoObjetivo: objetivo }],
      pagos: [{ pagoId: vencido.proximo_pago_id, cuentaOrigen: efectivo.cuenta_id }],
    })

    if (!resultado.resultado.ok) throw new Error(resultado.resultado.error)
    expect(resultado.resultado.resumen).toEqual({
      cuentasAjustadas: 1,
      pagosLiquidados: 1,
    })

    const despues = construirDatosDemo(resultado.estado)
    expect(
      despues.cuentas.find((cuenta) => cuenta.cuenta_id === efectivo.cuenta_id)!.saldo
    ).toBe(objetivo)
    expect(despues.pagos.some((pago) => pago.descripcion === 'Vencido')).toBe(false)
  })
})

describe('motor demo — errores', () => {
  test('un monto inválido no muta el estado', () => {
    const estado = estadoInicial()
    const cuenta = cuentaLiquida(estado)
    const resultado = registrarMovimientoDemo(estado, {
      cuentaId: cuenta.cuenta_id,
      tipo: 'egreso',
      monto: 0,
    })

    expect(resultado.resultado.ok).toBe(false)
    expect(resultado.estado).toBe(estado)
  })

  test('no se puede transferir a una tarjeta', () => {
    const estado = estadoInicial()
    const datos = construirDatosDemo(estado)
    const efectivo = datos.cuentas.find((cuenta) => cuenta.metodo === 'efectivo')!
    const tarjeta = datos.cuentas.find((cuenta) => cuenta.metodo === 'credito')!
    const resultado = transferirDemo(estado, {
      cuentaOrigen: efectivo.cuenta_id,
      cuentaDestino: tarjeta.cuenta_id,
      monto: 10_000,
      origenNombre: efectivo.nombre,
      destinoNombre: tarjeta.nombre,
    })

    expect(resultado.resultado.ok).toBe(false)
  })

  test('no se puede eliminar ni sobrepagar el compromiso de la tarjeta', () => {
    const estado = estadoInicial()
    const datos = construirDatosDemo(estado)
    const pago = datos.pagos.find((actual) => actual.es_tarjeta)!
    const tarjeta = datos.cuentas.find((actual) => actual.metodo === 'credito')!

    expect(
      eliminarProximoPagoDemo(estado, pago.proximo_pago_id).resultado.ok
    ).toBe(false)
    expect(
      liquidarPagoDemo(estado, pago.proximo_pago_id, {
        cuentaId: 1,
        monto: tarjeta.saldo + 1,
      }).resultado.ok
    ).toBe(false)
  })
})
