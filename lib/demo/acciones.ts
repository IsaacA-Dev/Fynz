import type { AccionesFynz } from '../acciones'
import type { EstadoDemo } from './estado'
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
  guardarProximoIngresoDemo,
  guardarWidgetsActivosDemo,
  liquidarPagoDemo,
  listarCategoriasDemo,
  ponerAlDiaDemo,
  registrarMovimientoDemo,
  renombrarCategoriaDemo,
  transferirDemo,
  type ResultadoTransicion,
} from './motor'

/**
 * Adapta el motor puro al contrato que consumen los formularios del panel.
 * Lee el estado desde una función para que una lectura inmediata después de
 * una escritura (por ejemplo, recargar categorías) vea el cambio.
 */
export function crearAccionesDemo(
  getEstado: () => EstadoDemo,
  commit: (estado: EstadoDemo) => void
): AccionesFynz {
  function ejecutar<T extends { ok: boolean }>(
    transicion: (estado: EstadoDemo) => ResultadoTransicion<T>
  ): T {
    const { estado, resultado } = transicion(getEstado())
    if (resultado.ok) commit(estado)
    return resultado
  }

  return {
    async registrarMovimiento(datos) {
      return ejecutar((estado) => registrarMovimientoDemo(estado, datos))
    },
    async transferir(datos) {
      return ejecutar((estado) => transferirDemo(estado, datos))
    },
    async crearCuenta(datos) {
      return ejecutar((estado) => crearCuentaDemo(estado, datos))
    },
    async actualizarCuenta(cuentaId, datos) {
      return ejecutar((estado) =>
        actualizarCuentaDemo(estado, cuentaId, datos)
      )
    },
    async eliminarCuenta(cuentaId) {
      return ejecutar((estado) => eliminarCuentaDemo(estado, cuentaId))
    },
    async crearProximoPago(datos) {
      return ejecutar((estado) => crearProximoPagoDemo(estado, datos))
    },
    async actualizarProximoPago(pagoId, datos) {
      return ejecutar((estado) =>
        actualizarProximoPagoDemo(estado, pagoId, datos)
      )
    },
    async eliminarProximoPago(pagoId) {
      return ejecutar((estado) => eliminarProximoPagoDemo(estado, pagoId))
    },
    async liquidarPago(pagoId, datos) {
      return ejecutar((estado) => liquidarPagoDemo(estado, pagoId, datos))
    },
    async ponerAlDia(datos) {
      return ejecutar((estado) => ponerAlDiaDemo(estado, datos))
    },
    async guardarWidgetsActivos(activos) {
      return ejecutar((estado) =>
        guardarWidgetsActivosDemo(estado, activos)
      )
    },
    async guardarHorizonte(datos) {
      return ejecutar((estado) => guardarHorizonteDemo(estado, datos))
    },
    async guardarProximoIngreso(fecha, frecuencia) {
      return ejecutar((estado) =>
        guardarProximoIngresoDemo(estado, fecha, frecuencia)
      )
    },
    async guardarMontoManualTarjeta(pagoId, datos) {
      return ejecutar((estado) =>
        guardarMontoManualTarjetaDemo(estado, pagoId, datos)
      )
    },
    async adelantarPeriodo(pagoId) {
      return ejecutar((estado) => adelantarPeriodoDemo(estado, pagoId))
    },
    async listarCategorias() {
      return listarCategoriasDemo(getEstado())
    },
    async crearCategoria(nombre) {
      return ejecutar((estado) => crearCategoriaDemo(estado, nombre))
    },
    async renombrarCategoria(categoriaId, nombre) {
      return ejecutar((estado) =>
        renombrarCategoriaDemo(estado, categoriaId, nombre)
      )
    },
    async eliminarCategoria(categoriaId) {
      return ejecutar((estado) =>
        eliminarCategoriaDemo(estado, categoriaId)
      )
    },
  }
}
