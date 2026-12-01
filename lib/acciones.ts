import type { CategoriaConUsos, ResultadoCategoria } from './categorias'
import type { AlertaDomiciliado as Alerta } from './logica-financiera'
import type { Horizonte } from './horizonte'
import type { FrecuenciaProximoIngreso } from './proximo-ingreso'
import type { Frecuencia } from './recurrencia'
import type { FlujoMensual } from './tablero'

export type { Horizonte, TipoHorizonte } from './horizonte'
export type { Frecuencia } from './recurrencia'

export type Metodo = 'debito' | 'credito' | 'efectivo'
export type TipoMovimiento = 'ingreso' | 'egreso'
export type Vista = 'movil' | 'escritorio'

export const METODO_LABELS: Record<Metodo, string> = {
  debito: 'Débito',
  credito: 'Crédito',
  efectivo: 'Efectivo',
}

export interface Cuenta {
  cuenta_id: number
  nombre: string
  metodo: Metodo
  balance_inicial: number
  saldo: number
  dia_corte: number | null
  dia_pago: number | null
  limite: number | null
}

export interface ProximoPago {
  proximo_pago_id: number
  descripcion: string
  monto: number
  fecha_vencimiento: string
  pagado: boolean
  domiciliado: boolean
  cuenta_id: number | null
  cuenta_nombre: string | null
  recurrente: boolean
  dia_cobro: number | null
  frecuencia: Frecuencia
  es_tarjeta: boolean
  minimo?: number | null
}

export interface Transaccion {
  transaccion_id: number
  cuenta_id: number
  tipo: TipoMovimiento
  monto: number
  fecha: string
  descripcion: string | null
  operacion?: string | null
  categoria_id?: number | null
  pago_id?: number | null
  relacionada_id?: number | null
}

export type { Alerta }

export interface DatosDashboard {
  cuentas: Cuenta[]
  pagos: ProximoPago[]
  movimientos: (Transaccion & { cuenta_nombre: string })[]
  alertas: Alerta[]
  vista: Vista
  dineroLiquido: number
  totalPagos: number
  disponibleReal: number
  horizonte: Horizonte
  presionFutura: ProximoPago[]
  proximoIngreso: string | null
  frecuenciaProximoIngreso: FrecuenciaProximoIngreso
  actualizado: string | null
  desactualizado: boolean
  widgetsActivos: string[]
  categorias: Record<string, string>
  movimientosAnalitica: Array<{
    tipo: TipoMovimiento
    monto: number
    fecha: string
    categoria_id: number | null
  }>
  flujoMensual: FlujoMensual[]
}

export type MovimientoLista = Transaccion & { cuenta_nombre: string }

export type Respuesta = { ok: true } | { ok: false; error: string }

export interface DatosPuestaAlDia {
  ajustes: Array<{ cuentaId: number; saldoObjetivo: number }>
  pagos: Array<{ pagoId: number; cuentaOrigen: number }>
}

export type RespuestaPuestaAlDia =
  | {
      ok: true
      resumen: { cuentasAjustadas: number; pagosLiquidados: number }
    }
  | { ok: false; error: string }

export interface DatosProximoPago {
  descripcion: string
  monto: number
  fechaVencimiento?: string | null
  domiciliado: boolean
  cuentaId?: number | null
  frecuencia: Frecuencia
  diaCobro?: number | null
}

/**
 * Contrato de las operaciones que consume el panel. El dashboard autenticado
 * lo resuelve con server actions; la demo lo resuelve con un motor en memoria.
 */
export interface AccionesFynz {
  registrarMovimiento(datos: {
    cuentaId: number
    tipo: TipoMovimiento
    monto: number
    descripcion?: string
    categoriaId?: number | null
  }): Promise<Respuesta>
  transferir(datos: {
    cuentaOrigen: number
    cuentaDestino: number
    monto: number
    origenNombre: string
    destinoNombre: string
  }): Promise<Respuesta>
  crearCuenta(datos: {
    nombre: string
    metodo: Metodo
    balanceInicial: number
    diaCorte?: number | null
    diaPago?: number | null
    limite?: number | null
  }): Promise<Respuesta>
  actualizarCuenta(
    cuentaId: number,
    datos: {
      nombre: string
      metodo: Metodo
      saldoObjetivo: number
      diaCorte?: number | null
      diaPago?: number | null
      limite?: number | null
    }
  ): Promise<Respuesta>
  eliminarCuenta(cuentaId: number): Promise<Respuesta>
  crearProximoPago(datos: DatosProximoPago): Promise<Respuesta>
  actualizarProximoPago(
    pagoId: number,
    datos: DatosProximoPago & { reprogramarFecha?: string | null }
  ): Promise<Respuesta>
  eliminarProximoPago(pagoId: number): Promise<Respuesta>
  liquidarPago(
    pagoId: number,
    datos: { cuentaId: number; monto: number }
  ): Promise<Respuesta>
  ponerAlDia(datos: DatosPuestaAlDia): Promise<RespuestaPuestaAlDia>
  guardarWidgetsActivos(activos: string[]): Promise<Respuesta>
  guardarHorizonte(datos: {
    preferido: number | null
    fecha: string | null
  }): Promise<Respuesta>
  guardarProximoIngreso(
    fecha: string | null,
    frecuencia: FrecuenciaProximoIngreso
  ): Promise<Respuesta>
  guardarMontoManualTarjeta(
    pagoId: number,
    datos: { objetivoManual: number | null; minimo: number | null }
  ): Promise<Respuesta>
  adelantarPeriodo(pagoId: number): Promise<Respuesta>
  listarCategorias(): Promise<CategoriaConUsos[]>
  crearCategoria(nombre: string): Promise<ResultadoCategoria>
  renombrarCategoria(categoriaId: number, nombre: string): Promise<Respuesta>
  eliminarCategoria(categoriaId: number): Promise<Respuesta>
}
