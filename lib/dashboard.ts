import type {
  Cuenta,
  DatosDashboard,
  ProximoPago,
  Transaccion,
} from './acciones'
import { diasEntre } from './fechas'
import { calcularDisponible, calcularHorizonte } from './horizonte'
import { detectarAlertas } from './logica-financiera'
import {
  esFrecuenciaProximoIngreso,
  siguienteFechaProximoIngreso,
  type FrecuenciaProximoIngreso,
} from './proximo-ingreso'
import { sanearWidgetsActivos, type FlujoMensual } from './tablero'

export interface ConfiguracionDashboard {
  vista?: string | null
  widgets?: unknown
  proximoIngreso?: string | null
  frecuenciaProximoIngreso?: string | null
  horizontePreferido?: number | null
  horizonteFecha?: string | null
  actualizado?: string | null
}

export interface EntradaDatosDashboard {
  cuentas: Cuenta[]
  pagos: ProximoPago[]
  movimientos: Transaccion[]
  nombresCuenta: Map<number, string>
  categorias: Array<{ categoria_id: number; nombre: string }>
  movimientosAnalitica: DatosDashboard['movimientosAnalitica']
  flujoMensual: FlujoMensual[]
  configuracion: ConfiguracionDashboard | null
  hoy: string
}

/**
 * Ensambla el panel a partir de datos ya normalizados. Es la única fuente del
 * cálculo de Disponible Real, alertas y presión futura para la app y la demo.
 */
export function construirDatosDashboard(
  entrada: EntradaDatosDashboard
): DatosDashboard {
  const {
    cuentas,
    pagos,
    movimientos,
    nombresCuenta,
    categorias,
    movimientosAnalitica,
    flujoMensual,
    configuracion,
    hoy,
  } = entrada

  const pagosVisibles = pagos.filter(
    (pago) => !(pago.es_tarjeta && pago.monto <= 0)
  )

  const pagosConNombre = pagosVisibles.map((pago) => ({
    ...pago,
    cuenta_nombre:
      pago.cuenta_id != null
        ? (nombresCuenta.get(pago.cuenta_id) ?? 'Cuenta')
        : null,
  }))

  const frecuenciaProximoIngreso: FrecuenciaProximoIngreso =
    esFrecuenciaProximoIngreso(configuracion?.frecuenciaProximoIngreso)
      ? configuracion.frecuenciaProximoIngreso
      : 'unica'

  const proximoIngreso = siguienteFechaProximoIngreso(
    configuracion?.proximoIngreso ?? null,
    frecuenciaProximoIngreso,
    hoy
  )

  const horizonte = calcularHorizonte(
    {
      proximoIngreso,
      preferido: configuracion?.horizontePreferido ?? null,
      preferidoFecha: configuracion?.horizonteFecha ?? null,
    },
    hoy
  )

  const resultado = calcularDisponible(cuentas, pagosConNombre, horizonte, hoy)

  return {
    cuentas,
    pagos: pagosConNombre,
    movimientos: movimientos.map((movimiento) => ({
      ...movimiento,
      cuenta_nombre: nombresCuenta.get(movimiento.cuenta_id) ?? 'Cuenta',
    })),
    alertas: detectarAlertas(
      cuentas,
      pagosConNombre,
      horizonte.fechaLimite,
      hoy
    ),
    vista: configuracion?.vista === 'escritorio' ? 'escritorio' : 'movil',
    widgetsActivos: sanearWidgetsActivos(configuracion?.widgets),
    categorias: Object.fromEntries(
      categorias.map((categoria) => [
        String(categoria.categoria_id),
        categoria.nombre,
      ])
    ),
    movimientosAnalitica,
    flujoMensual,
    dineroLiquido: resultado.disponible + resultado.totalIncluido,
    totalPagos: resultado.totalIncluido,
    disponibleReal: resultado.disponible,
    horizonte,
    presionFutura: resultado.presionFutura,
    proximoIngreso,
    frecuenciaProximoIngreso,
    actualizado: configuracion?.actualizado ?? null,
    desactualizado:
      configuracion?.actualizado != null &&
      diasEntre(configuracion.actualizado.slice(0, 10), hoy) > 7,
  }
}
