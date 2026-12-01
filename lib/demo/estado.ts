import type {
  Cuenta,
  DatosDashboard,
  ProximoPago,
  Transaccion,
} from '../acciones'
import type { CategoriaConUsos } from '../categorias'
import type { FrecuenciaProximoIngreso } from '../proximo-ingreso'
import type { DatosGuardadosCiclo } from '../ciclos-tarjeta'
import { aCentavos } from '../dinero'
import { aDiaNumero, mesHace } from '../fechas'
import { calcularSaldos } from '../logica-financiera'
import {
  ciclosDeTarjeta,
  compromisosDeseados,
} from '../ciclos-tarjeta'
import { agregarFlujoMensual } from '../tablero'
import { construirDatosDashboard } from '../dashboard'

export interface CuentaDemo extends Cuenta {
  creada: string
  archivada: boolean
}

export interface ConfigDemo {
  horizontePreferido: number | null
  horizonteFecha: string | null
  proximoIngreso: string | null
  frecuenciaProximoIngreso: FrecuenciaProximoIngreso
  actualizado: string | null
  widgetsActivos: string[]
  vista: 'movil' | 'escritorio'
}

export interface AjusteCicloDemo {
  objetivoManual: number | null
  minimo: number
}

export interface CategoriaDemo {
  categoria_id: number
  nombre: string
}

/**
 * Estado completo de la demo. Los saldos no se guardan como verdad: siempre se
 * derivan de las cuentas y los movimientos con las funciones del dominio.
 */
export interface EstadoDemo {
  hoy: string
  cuentas: CuentaDemo[]
  movimientos: Transaccion[]
  pagos: ProximoPago[]
  categorias: CategoriaDemo[]
  config: ConfigDemo
  ajustesCiclo: Record<string, AjusteCicloDemo>
  siguienteTransaccionId: number
  siguientePagoId: number
}

export function claveCiclo(cuentaId: number, fechaCorte: string): string {
  return `${cuentaId}:${fechaCorte}`
}

export function cuentaActiva(
  estado: EstadoDemo,
  cuentaId: number
): CuentaDemo | null {
  return (
    estado.cuentas.find(
      (cuenta) => cuenta.cuenta_id === cuentaId && !cuenta.archivada
    ) ?? null
  )
}

export function siguienteCuentaId(estado: EstadoDemo): number {
  return Math.max(0, ...estado.cuentas.map((cuenta) => cuenta.cuenta_id)) + 1
}

export function nombresCuenta(estado: EstadoDemo): Map<number, string> {
  return new Map(
    estado.cuentas.map((cuenta) => [cuenta.cuenta_id, cuenta.nombre])
  )
}

function guardadosDeTarjeta(
  estado: EstadoDemo,
  cuentaId: number
): Map<string, DatosGuardadosCiclo> {
  const prefijo = `${cuentaId}:`
  const guardados = new Map<string, DatosGuardadosCiclo>()

  for (const [clave, valor] of Object.entries(estado.ajustesCiclo)) {
    if (!clave.startsWith(prefijo)) continue
    guardados.set(clave.slice(prefijo.length), valor)
  }

  return guardados
}

export function ciclosDeTarjetaDemo(
  estado: EstadoDemo,
  tarjeta: CuentaDemo
) {
  if (tarjeta.dia_corte == null || tarjeta.dia_pago == null) return []

  const movimientos = estado.movimientos
    .filter((movimiento) => movimiento.cuenta_id === tarjeta.cuenta_id)
    .map((movimiento) => ({
      tipo: movimiento.tipo,
      monto: movimiento.monto,
      fecha: movimiento.fecha,
    }))

  return ciclosDeTarjeta(
    {
      diaCorte: tarjeta.dia_corte,
      diaPago: tarjeta.dia_pago,
      balanceInicial: tarjeta.balance_inicial,
      fechaInicio: tarjeta.creada,
      nombre: tarjeta.nombre,
    },
    movimientos,
    estado.hoy,
    guardadosDeTarjeta(estado, tarjeta.cuenta_id)
  )
}

/**
 * Los compromisos de tarjeta no se guardan: se recalculan desde los ciclos.
 * Se les asigna un id negativo determinista para que las filas conserven su
 * identidad entre renders.
 */
export function sincronizarCompromisosTarjeta(
  estado: EstadoDemo
): ProximoPago[] {
  const derivados: ProximoPago[] = []

  for (const tarjeta of estado.cuentas) {
    if (tarjeta.archivada || tarjeta.metodo !== 'credito') continue

    const ciclos = ciclosDeTarjetaDemo(estado, tarjeta)
    for (const compromiso of compromisosDeseados(
      ciclos,
      tarjeta.nombre,
      estado.hoy
    )) {
      const ciclo = ciclos.find(
        (actual) => actual.fechaCorte === compromiso.fechaCorte
      )

      derivados.push({
        proximo_pago_id: -(
          tarjeta.cuenta_id * 100_000_000 +
          aDiaNumero(compromiso.fechaCorte)
        ),
        descripcion: compromiso.descripcion,
        monto: compromiso.monto,
        fecha_vencimiento: compromiso.fechaVencimiento,
        pagado: false,
        domiciliado: false,
        cuenta_id: tarjeta.cuenta_id,
        cuenta_nombre: tarjeta.nombre,
        recurrente: true,
        dia_cobro: compromiso.diaCobro,
        frecuencia: 'mensual',
        es_tarjeta: true,
        minimo: ciclo?.minimo ?? 0,
      })
    }
  }

  return [...estado.pagos.filter((pago) => !pago.pagado), ...derivados].sort(
    (a, b) => {
      const porFecha = a.fecha_vencimiento.localeCompare(b.fecha_vencimiento)
      return porFecha !== 0
        ? porFecha
        : a.descripcion.localeCompare(b.descripcion)
    }
  )
}

export function construirDatosDemo(estado: EstadoDemo): DatosDashboard {
  const saldos = calcularSaldos(estado.cuentas, estado.movimientos)
  const nombres = nombresCuenta(estado)

  const cuentas = estado.cuentas
    .filter((cuenta) => !cuenta.archivada)
    .map((cuenta) => ({
      ...cuenta,
      saldo: saldos.get(cuenta.cuenta_id) ?? aCentavos(cuenta.balance_inicial),
    }))

  const pagos = sincronizarCompromisosTarjeta(estado).map((pago) => ({
    ...pago,
    cuenta_nombre:
      pago.cuenta_id != null
        ? (nombres.get(pago.cuenta_id) ?? 'Cuenta')
        : null,
  }))

  const movimientos = [...estado.movimientos]
    .sort(
      (a, b) =>
        b.fecha.localeCompare(a.fecha) ||
        b.transaccion_id - a.transaccion_id
    )
    .slice(0, 100)

  const desdeAnalitica = mesHace(estado.hoy, 5)
  const analitica = estado.movimientos
    .filter((movimiento) => movimiento.fecha >= desdeAnalitica)
    .sort(
      (a, b) =>
        b.fecha.localeCompare(a.fecha) ||
        b.transaccion_id - a.transaccion_id
    )
    .slice(0, 2000)

  return construirDatosDashboard({
    cuentas,
    pagos,
    movimientos,
    nombresCuenta: nombres,
    categorias: estado.categorias,
    movimientosAnalitica: analitica.map((movimiento) => ({
      tipo: movimiento.tipo,
      monto: aCentavos(movimiento.monto),
      fecha: movimiento.fecha,
      categoria_id: movimiento.categoria_id ?? null,
    })),
    flujoMensual: agregarFlujoMensual(
      estado.movimientos,
      6,
      estado.hoy
    ),
    configuracion: {
      vista: estado.config.vista,
      widgets: { activos: estado.config.widgetsActivos },
      proximoIngreso: estado.config.proximoIngreso,
      frecuenciaProximoIngreso: estado.config.frecuenciaProximoIngreso,
      horizontePreferido: estado.config.horizontePreferido,
      horizonteFecha: estado.config.horizonteFecha,
      actualizado: estado.config.actualizado,
    },
    hoy: estado.hoy,
  })
}

export function categoriasConUsos(estado: EstadoDemo): CategoriaConUsos[] {
  const conteo = new Map<number, number>()

  for (const movimiento of estado.movimientos) {
    if (movimiento.categoria_id == null) continue
    conteo.set(
      movimiento.categoria_id,
      (conteo.get(movimiento.categoria_id) ?? 0) + 1
    )
  }

  return estado.categorias.map((categoria) => ({
    ...categoria,
    usos: conteo.get(categoria.categoria_id) ?? 0,
  }))
}
