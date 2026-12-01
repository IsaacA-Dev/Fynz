import type {
  DatosProximoPago,
  DatosPuestaAlDia,
  ProximoPago,
  Respuesta,
  RespuestaPuestaAlDia,
  TipoMovimiento,
  Transaccion,
} from '../acciones'
import type { ResultadoCategoria } from '../categorias'
import { normalizarNombreCategoria } from '../categorias'
import { aCentavos } from '../dinero'
import { aDiaNumero, esAtrasado } from '../fechas'
import {
  calcularSaldos,
  tipoAjusteSaldo,
} from '../logica-financiera'
import { esFrecuenciaProximoIngreso } from '../proximo-ingreso'
import {
  esFrecuencia,
  esRecurrente,
  fechaInicialPago,
  siguienteVencimiento,
} from '../recurrencia'
import { sanearWidgetsActivos } from '../tablero'
import {
  categoriasConUsos,
  ciclosDeTarjetaDemo,
  claveCiclo,
  cuentaActiva,
  sincronizarCompromisosTarjeta,
  siguienteCuentaId,
  type CuentaDemo,
  type EstadoDemo,
} from './estado'

export interface ResultadoTransicion<T> {
  estado: EstadoDemo
  resultado: T
}

function ok(estado: EstadoDemo): ResultadoTransicion<Respuesta> {
  return { estado, resultado: { ok: true } }
}

function fallo(
  estado: EstadoDemo,
  error: string
): ResultadoTransicion<Respuesta> {
  return { estado, resultado: { ok: false, error } }
}

function montoValido(valor: number): number | null {
  try {
    const monto = aCentavos(valor)
    return Number.isInteger(monto) && monto > 0 ? monto : null
  } catch {
    return null
  }
}

function saldoDeCuenta(estado: EstadoDemo, cuentaId: number): number {
  const saldos = calcularSaldos(estado.cuentas, estado.movimientos)
  const cuenta = estado.cuentas.find((actual) => actual.cuenta_id === cuentaId)
  return saldos.get(cuentaId) ?? aCentavos(cuenta?.balance_inicial ?? 0)
}

function conMovimiento(
  estado: EstadoDemo,
  movimiento: Omit<Transaccion, 'transaccion_id'>
): EstadoDemo {
  return {
    ...estado,
    movimientos: [
      ...estado.movimientos,
      { ...movimiento, transaccion_id: estado.siguienteTransaccionId },
    ],
    siguienteTransaccionId: estado.siguienteTransaccionId + 1,
  }
}

function nombreCuenta(estado: EstadoDemo, cuentaId: number | null): string | null {
  if (cuentaId == null) return null
  return (
    estado.cuentas.find((cuenta) => cuenta.cuenta_id === cuentaId)?.nombre ??
    null
  )
}

function operacionDe(cuenta: CuentaDemo, tipo: TipoMovimiento): string {
  if (cuenta.metodo === 'credito') {
    return tipo === 'egreso' ? 'compra' : 'pago_tarjeta'
  }
  return tipo === 'egreso' ? 'gasto' : 'ingreso'
}

export function registrarMovimientoDemo(
  estado: EstadoDemo,
  datos: {
    cuentaId: number
    tipo: TipoMovimiento
    monto: number
    descripcion?: string
    categoriaId?: number | null
  }
): ResultadoTransicion<Respuesta> {
  const monto = montoValido(datos.monto)
  if (monto == null) return fallo(estado, 'El monto no es válido.')

  const cuenta = cuentaActiva(estado, datos.cuentaId)
  if (!cuenta) return fallo(estado, 'La cuenta no está disponible.')

  const categoriaId =
    datos.categoriaId != null &&
    estado.categorias.some(
      (categoria) => categoria.categoria_id === datos.categoriaId
    )
      ? datos.categoriaId
      : null

  const siguiente = conMovimiento(estado, {
    cuenta_id: cuenta.cuenta_id,
    tipo: datos.tipo,
    monto,
    fecha: estado.hoy,
    descripcion: datos.descripcion?.trim() || null,
    operacion: operacionDe(cuenta, datos.tipo),
    categoria_id: categoriaId,
    pago_id: null,
    relacionada_id: null,
  })

  return ok(siguiente)
}

export function transferirDemo(
  estado: EstadoDemo,
  datos: {
    cuentaOrigen: number
    cuentaDestino: number
    monto: number
    origenNombre: string
    destinoNombre: string
  }
): ResultadoTransicion<Respuesta> {
  const monto = montoValido(datos.monto)
  if (monto == null) return fallo(estado, 'El monto no es válido.')

  const origen = cuentaActiva(estado, datos.cuentaOrigen)
  const destino = cuentaActiva(estado, datos.cuentaDestino)
  if (!origen || !destino || origen.cuenta_id === destino.cuenta_id) {
    return fallo(estado, 'Elige dos cuentas distintas.')
  }
  if (origen.metodo === 'credito' || destino.metodo === 'credito') {
    return fallo(estado, 'Las tarjetas no participan en transferencias.')
  }

  const idOrigen = estado.siguienteTransaccionId
  const idDestino = idOrigen + 1
  const movimientos: Transaccion[] = [
    {
      transaccion_id: idOrigen,
      cuenta_id: origen.cuenta_id,
      tipo: 'egreso',
      monto,
      fecha: estado.hoy,
      descripcion: `Transferencia a ${destino.nombre}`,
      operacion: 'transferencia',
      categoria_id: null,
      pago_id: null,
      relacionada_id: idDestino,
    },
    {
      transaccion_id: idDestino,
      cuenta_id: destino.cuenta_id,
      tipo: 'ingreso',
      monto,
      fecha: estado.hoy,
      descripcion: `Transferencia desde ${origen.nombre}`,
      operacion: 'transferencia',
      categoria_id: null,
      pago_id: null,
      relacionada_id: idOrigen,
    },
  ]

  return ok({
    ...estado,
    movimientos: [...estado.movimientos, ...movimientos],
    siguienteTransaccionId: idDestino + 1,
  })
}

export function liquidarPagoDemo(
  estado: EstadoDemo,
  pagoId: number,
  datos: { cuentaId: number; monto: number }
): ResultadoTransicion<Respuesta> {
  const pagos = sincronizarCompromisosTarjeta(estado)
  const pago = pagos.find((actual) => actual.proximo_pago_id === pagoId)
  if (!pago) return fallo(estado, 'El pago ya no está pendiente.')

  const cuenta = cuentaActiva(estado, datos.cuentaId)
  if (!cuenta || cuenta.metodo === 'credito') {
    return fallo(estado, 'Elige una cuenta de efectivo o débito.')
  }

  const monto = montoValido(datos.monto)
  if (monto == null) return fallo(estado, 'El monto no es válido.')

  if (pago.es_tarjeta) {
    if (pago.cuenta_id == null) {
      return fallo(estado, 'No encontramos la tarjeta del pago.')
    }
    const tarjeta = cuentaActiva(estado, pago.cuenta_id)
    if (!tarjeta || tarjeta.metodo !== 'credito') {
      return fallo(estado, 'No encontramos la tarjeta del pago.')
    }
    if (monto > saldoDeCuenta(estado, tarjeta.cuenta_id)) {
      return fallo(estado, 'El monto supera la deuda de la tarjeta.')
    }

    // Pagar la tarjeta sale de la cuenta líquida y reduce la deuda. Son dos
    // movimientos relacionados: un egreso y un ingreso en la tarjeta.
    const idEgreso = estado.siguienteTransaccionId
    const idIngreso = idEgreso + 1
    const movimientos: Transaccion[] = [
      {
        transaccion_id: idEgreso,
        cuenta_id: cuenta.cuenta_id,
        tipo: 'egreso',
        monto,
        fecha: estado.hoy,
        descripcion: `Pago tarjeta ${tarjeta.nombre}`,
        operacion: 'pago_tarjeta',
        categoria_id: null,
        pago_id: pago.proximo_pago_id,
        relacionada_id: idIngreso,
      },
      {
        transaccion_id: idIngreso,
        cuenta_id: tarjeta.cuenta_id,
        tipo: 'ingreso',
        monto,
        fecha: estado.hoy,
        descripcion: `Pago tarjeta ${tarjeta.nombre}`,
        operacion: 'pago_tarjeta',
        categoria_id: null,
        pago_id: pago.proximo_pago_id,
        relacionada_id: idEgreso,
      },
    ]

    return ok({
      ...estado,
      movimientos: [...estado.movimientos, ...movimientos],
      siguienteTransaccionId: idIngreso + 1,
    })
  }

  const indice = estado.pagos.findIndex(
    (actual) =>
      actual.proximo_pago_id === pagoId && !actual.pagado
  )
  if (indice < 0) return fallo(estado, 'El pago ya no está pendiente.')
  const original = estado.pagos[indice]

  let siguiente = conMovimiento(estado, {
    cuenta_id: cuenta.cuenta_id,
    tipo: 'egreso',
    monto,
    fecha: estado.hoy,
    descripcion: `Pago: ${original.descripcion}`,
    operacion: 'pago',
    categoria_id: null,
    pago_id: original.proximo_pago_id,
    relacionada_id: null,
  })

  siguiente = {
    ...siguiente,
    pagos: siguiente.pagos.map((actual) =>
      actual.proximo_pago_id === original.proximo_pago_id
        ? { ...actual, pagado: true }
        : actual
    ),
  }

  const proximaFecha = siguienteVencimiento(
    original.frecuencia,
    original.dia_cobro,
    original.fecha_vencimiento
  )

  if (
    proximaFecha &&
    aDiaNumero(proximaFecha) > aDiaNumero(original.fecha_vencimiento) &&
    !siguiente.pagos.some(
      (actual) =>
        !actual.pagado &&
        actual.descripcion === original.descripcion &&
        actual.fecha_vencimiento === proximaFecha
    )
  ) {
    const nuevoPago: ProximoPago = {
      ...original,
      proximo_pago_id: siguiente.siguientePagoId,
      fecha_vencimiento: proximaFecha,
      pagado: false,
      cuenta_nombre: nombreCuenta(estado, original.cuenta_id),
    }
    siguiente = {
      ...siguiente,
      pagos: [...siguiente.pagos, nuevoPago],
      siguientePagoId: siguiente.siguientePagoId + 1,
    }
  }

  return ok(siguiente)
}

function validarPago(
  estado: EstadoDemo,
  datos: DatosProximoPago,
  reprogramarFecha?: string | null
): { error: string } | { fecha: string; cuenta: CuentaDemo | null } {
  const descripcion = datos.descripcion.trim()
  if (descripcion === '') return { error: 'Escribe una descripción.' }

  if (montoValido(datos.monto) == null) {
    return { error: 'El monto no es válido.' }
  }
  if (!esFrecuencia(datos.frecuencia)) {
    return { error: 'La frecuencia no es válida.' }
  }
  if (
    datos.frecuencia === 'mensual' &&
    (datos.diaCobro == null ||
      datos.diaCobro < 1 ||
      datos.diaCobro > 31)
  ) {
    return { error: 'El día de cobro debe estar entre 1 y 31.' }
  }

  let cuenta: CuentaDemo | null = null
  if (datos.domiciliado) {
    if (datos.cuentaId == null) {
      return { error: 'Elige la cuenta que se cobrará.' }
    }
    cuenta = cuentaActiva(estado, datos.cuentaId)
    if (!cuenta || cuenta.metodo === 'credito') {
      return { error: 'Elige una cuenta de efectivo o débito.' }
    }
  }

  const fecha = fechaInicialPago({
    frecuencia: datos.frecuencia,
    fechaVencimiento: datos.fechaVencimiento,
    diaCobro: datos.diaCobro,
    hoy: estado.hoy,
    reprogramarFecha,
  })

  if (!fecha || fecha.length < 10) {
    return { error: 'La fecha de vencimiento no es válida.' }
  }

  return { fecha, cuenta }
}

export function crearProximoPagoDemo(
  estado: EstadoDemo,
  datos: DatosProximoPago
): ResultadoTransicion<Respuesta> {
  const validacion = validarPago(estado, datos)
  if ('error' in validacion) return fallo(estado, validacion.error)

  const { fecha, cuenta } = validacion
  const recurrente = esRecurrente(datos.frecuencia)

  const nuevoPago: ProximoPago = {
    proximo_pago_id: estado.siguientePagoId,
    descripcion: datos.descripcion.trim(),
    monto: aCentavos(datos.monto),
    fecha_vencimiento: fecha,
    pagado: false,
    domiciliado: datos.domiciliado,
    cuenta_id: datos.domiciliado ? (cuenta?.cuenta_id ?? null) : null,
    cuenta_nombre: datos.domiciliado ? (cuenta?.nombre ?? null) : null,
    recurrente,
    dia_cobro: datos.frecuencia === 'mensual' ? (datos.diaCobro ?? null) : null,
    frecuencia: datos.frecuencia,
    es_tarjeta: false,
    minimo: null,
  }

  return ok({
    ...estado,
    pagos: [...estado.pagos, nuevoPago],
    siguientePagoId: estado.siguientePagoId + 1,
  })
}

export function actualizarProximoPagoDemo(
  estado: EstadoDemo,
  pagoId: number,
  datos: DatosProximoPago & { reprogramarFecha?: string | null }
): ResultadoTransicion<Respuesta> {
  const indice = estado.pagos.findIndex(
    (pago) => pago.proximo_pago_id === pagoId && !pago.pagado
  )
  if (indice < 0) return fallo(estado, 'El pago no está disponible.')

  const validacion = validarPago(estado, datos, datos.reprogramarFecha)
  if ('error' in validacion) return fallo(estado, validacion.error)

  const { fecha, cuenta } = validacion
  const actual = estado.pagos[indice]
  const actualizado: ProximoPago = {
    ...actual,
    descripcion: datos.descripcion.trim(),
    monto: aCentavos(datos.monto),
    fecha_vencimiento: fecha,
    domiciliado: datos.domiciliado,
    cuenta_id: datos.domiciliado ? (cuenta?.cuenta_id ?? null) : null,
    cuenta_nombre: datos.domiciliado ? (cuenta?.nombre ?? null) : null,
    recurrente: esRecurrente(datos.frecuencia),
    dia_cobro: datos.frecuencia === 'mensual' ? (datos.diaCobro ?? null) : null,
    frecuencia: datos.frecuencia,
  }

  return ok({
    ...estado,
    pagos: estado.pagos.map((pago, posicion) =>
      posicion === indice ? actualizado : pago
    ),
  })
}

export function eliminarProximoPagoDemo(
  estado: EstadoDemo,
  pagoId: number
): ResultadoTransicion<Respuesta> {
  const pago = estado.pagos.find(
    (actual) => actual.proximo_pago_id === pagoId
  )
  if (!pago) return fallo(estado, 'El pago no existe.')
  if (pago.es_tarjeta || pagoId < 0) {
    return fallo(
      estado,
      'El pago de la tarjeta se ajusta desde el monto del ciclo.'
    )
  }

  return ok({
    ...estado,
    pagos: estado.pagos.filter(
      (actual) => actual.proximo_pago_id !== pagoId
    ),
  })
}

export function adelantarPeriodoDemo(
  estado: EstadoDemo,
  pagoId: number
): ResultadoTransicion<Respuesta> {
  const pago = estado.pagos.find(
    (actual) => actual.proximo_pago_id === pagoId && !actual.pagado
  )
  if (!pago) return fallo(estado, 'El pago no está disponible.')
  if (!pago.recurrente || pago.es_tarjeta) {
    return fallo(estado, 'Solo los pagos recurrentes pueden adelantarse.')
  }

  const proximaFecha = siguienteVencimiento(
    pago.frecuencia,
    pago.dia_cobro,
    pago.fecha_vencimiento
  )
  if (
    !proximaFecha ||
    aDiaNumero(proximaFecha) <= aDiaNumero(pago.fecha_vencimiento)
  ) {
    return fallo(estado, 'No pudimos calcular el siguiente periodo.')
  }
  if (
    estado.pagos.some(
      (actual) =>
        !actual.pagado &&
        actual.descripcion === pago.descripcion &&
        actual.fecha_vencimiento === proximaFecha
    )
  ) {
    return fallo(estado, 'El siguiente periodo ya existe.')
  }

  const nuevoPago: ProximoPago = {
    ...pago,
    proximo_pago_id: estado.siguientePagoId,
    fecha_vencimiento: proximaFecha,
    pagado: false,
  }

  return ok({
    ...estado,
    pagos: [...estado.pagos, nuevoPago],
    siguientePagoId: estado.siguientePagoId + 1,
  })
}

export function crearCuentaDemo(
  estado: EstadoDemo,
  datos: {
    nombre: string
    metodo: CuentaDemo['metodo']
    balanceInicial: number
    diaCorte?: number | null
    diaPago?: number | null
    limite?: number | null
  }
): ResultadoTransicion<Respuesta> {
  const nombre = datos.nombre.trim()
  if (nombre === '') return fallo(estado, 'Escribe un nombre de cuenta.')

  let balance = 0
  try {
    balance = aCentavos(datos.balanceInicial)
  } catch {
    return fallo(estado, 'El saldo inicial no es válido.')
  }
  if (!Number.isInteger(balance) || balance < 0) {
    return fallo(estado, 'El saldo inicial no es válido.')
  }

  const cuenta: CuentaDemo = {
    cuenta_id: siguienteCuentaId(estado),
    nombre,
    metodo: datos.metodo,
    balance_inicial: balance,
    saldo: balance,
    dia_corte:
      datos.metodo === 'credito' ? (datos.diaCorte ?? null) : null,
    dia_pago: datos.metodo === 'credito' ? (datos.diaPago ?? null) : null,
    limite: datos.metodo === 'credito' ? (datos.limite ?? null) : null,
    creada: estado.hoy,
    archivada: false,
  }

  return ok({ ...estado, cuentas: [...estado.cuentas, cuenta] })
}

export function actualizarCuentaDemo(
  estado: EstadoDemo,
  cuentaId: number,
  datos: {
    nombre: string
    metodo: CuentaDemo['metodo']
    saldoObjetivo: number
    diaCorte?: number | null
    diaPago?: number | null
    limite?: number | null
  }
): ResultadoTransicion<Respuesta> {
  const cuenta = cuentaActiva(estado, cuentaId)
  if (!cuenta) return fallo(estado, 'La cuenta no está disponible.')

  const nombre = datos.nombre.trim()
  if (nombre === '') return fallo(estado, 'Escribe un nombre de cuenta.')

  let objetivo = 0
  try {
    objetivo = aCentavos(datos.saldoObjetivo)
  } catch {
    return fallo(estado, 'El saldo no es válido.')
  }
  if (!Number.isInteger(objetivo) || objetivo < 0) {
    return fallo(estado, 'El saldo no es válido.')
  }

  const actualizada: CuentaDemo = {
    ...cuenta,
    nombre,
    metodo: datos.metodo,
    dia_corte:
      datos.metodo === 'credito' ? (datos.diaCorte ?? null) : null,
    dia_pago: datos.metodo === 'credito' ? (datos.diaPago ?? null) : null,
    limite: datos.metodo === 'credito' ? (datos.limite ?? null) : null,
  }

  const conCuenta: EstadoDemo = {
    ...estado,
    cuentas: estado.cuentas.map((actual) =>
      actual.cuenta_id === cuentaId ? actualizada : actual
    ),
  }

  const saldoActual = saldoDeCuenta(conCuenta, cuentaId)
  const diferencia = objetivo - saldoActual

  if (diferencia === 0) return ok(conCuenta)

  const tipo = tipoAjusteSaldo(diferencia, datos.metodo)
  const siguiente = conMovimiento(conCuenta, {
    cuenta_id: cuentaId,
    tipo,
    monto: Math.abs(diferencia),
    fecha: estado.hoy,
    descripcion: 'Ajuste de saldo',
    operacion: 'ajuste',
    categoria_id: null,
    pago_id: null,
    relacionada_id: null,
  })

  return ok(siguiente)
}

export function eliminarCuentaDemo(
  estado: EstadoDemo,
  cuentaId: number
): ResultadoTransicion<Respuesta> {
  const cuenta = cuentaActiva(estado, cuentaId)
  if (!cuenta) return fallo(estado, 'La cuenta no está disponible.')

  return ok({
    ...estado,
    cuentas: estado.cuentas.map((actual) =>
      actual.cuenta_id === cuentaId
        ? { ...actual, archivada: true }
        : actual
    ),
  })
}

export function guardarWidgetsActivosDemo(
  estado: EstadoDemo,
  activos: string[]
): ResultadoTransicion<Respuesta> {
  return ok({
    ...estado,
    config: {
      ...estado.config,
      widgetsActivos: sanearWidgetsActivos({ activos }),
    },
  })
}

export function guardarHorizonteDemo(
  estado: EstadoDemo,
  datos: { preferido: number | null; fecha: string | null }
): ResultadoTransicion<Respuesta> {
  const preferido =
    datos.preferido != null && datos.preferido > 0
      ? datos.preferido
      : null
  if (datos.preferido != null && preferido == null) {
    return fallo(estado, 'El horizonte no es válido.')
  }

  return ok({
    ...estado,
    config: {
      ...estado.config,
      horizontePreferido: preferido,
      horizonteFecha: datos.fecha?.slice(0, 10) ?? null,
    },
  })
}

export function guardarProximoIngresoDemo(
  estado: EstadoDemo,
  fecha: string | null,
  frecuencia: string
): ResultadoTransicion<Respuesta> {
  const frecuenciaNormalizada =
    fecha == null
      ? 'unica'
      : esFrecuenciaProximoIngreso(frecuencia)
        ? frecuencia
        : 'unica'

  return ok({
    ...estado,
    config: {
      ...estado.config,
      proximoIngreso: fecha?.slice(0, 10) ?? null,
      frecuenciaProximoIngreso: frecuenciaNormalizada,
    },
  })
}

export function guardarMontoManualTarjetaDemo(
  estado: EstadoDemo,
  pagoId: number,
  datos: { objetivoManual: number | null; minimo: number | null }
): ResultadoTransicion<Respuesta> {
  const pagos = sincronizarCompromisosTarjeta(estado)
  const pago = pagos.find((actual) => actual.proximo_pago_id === pagoId)
  if (!pago || !pago.es_tarjeta || pago.cuenta_id == null) {
    return fallo(estado, 'El pago de tarjeta no está disponible.')
  }

  const tarjeta = cuentaActiva(estado, pago.cuenta_id)
  if (!tarjeta || tarjeta.metodo !== 'credito') {
    return fallo(estado, 'La tarjeta no está disponible.')
  }

  const ciclo = ciclosDeTarjetaDemo(estado, tarjeta).find(
    (actual) => actual.fechaPago === pago.fecha_vencimiento
  )
  if (!ciclo) return fallo(estado, 'El ciclo de la tarjeta no está disponible.')

  let objetivoManual: number | null = null
  if (datos.objetivoManual != null) {
    try {
      objetivoManual = aCentavos(datos.objetivoManual)
    } catch {
      return fallo(estado, 'El monto del ciclo no es válido.')
    }
    if (objetivoManual < 0) {
      return fallo(estado, 'El monto del ciclo no es válido.')
    }
  }

  let minimo = 0
  if (datos.minimo != null) {
    try {
      minimo = aCentavos(datos.minimo)
    } catch {
      return fallo(estado, 'El mínimo no es válido.')
    }
    if (minimo < 0) return fallo(estado, 'El mínimo no es válido.')
  }

  const clave = claveCiclo(tarjeta.cuenta_id, ciclo.fechaCorte)
  const ajustes = { ...estado.ajustesCiclo }
  if (objetivoManual == null && minimo === 0) {
    delete ajustes[clave]
  } else {
    ajustes[clave] = { objetivoManual, minimo }
  }

  return ok({ ...estado, ajustesCiclo: ajustes })
}

export function listarCategoriasDemo(estado: EstadoDemo) {
  return categoriasConUsos(estado)
}

export function crearCategoriaDemo(
  estado: EstadoDemo,
  nombre: string
): ResultadoTransicion<ResultadoCategoria> {
  const normalizado = normalizarNombreCategoria(nombre)
  if (!normalizado) {
    return {
      estado,
      resultado: {
        ok: false,
        error: 'Escribe un nombre de 1 a 40 caracteres.',
      },
    }
  }
  if (
    estado.categorias.some(
      (categoria) =>
        categoria.nombre.toLowerCase() === normalizado.toLowerCase()
    )
  ) {
    return {
      estado,
      resultado: { ok: false, error: 'Ya existe una categoría con ese nombre.' },
    }
  }

  const categoriaId =
    Math.max(0, ...estado.categorias.map((categoria) => categoria.categoria_id)) +
    1
  const siguiente: EstadoDemo = {
    ...estado,
    categorias: [
      ...estado.categorias,
      { categoria_id: categoriaId, nombre: normalizado },
    ],
  }

  return {
    estado: siguiente,
    resultado: { ok: true, categoriaId },
  }
}

export function renombrarCategoriaDemo(
  estado: EstadoDemo,
  categoriaId: number,
  nombre: string
): ResultadoTransicion<Respuesta> {
  const normalizado = normalizarNombreCategoria(nombre)
  if (!normalizado) {
    return fallo(estado, 'Escribe un nombre de 1 a 40 caracteres.')
  }
  if (!estado.categorias.some((categoria) => categoria.categoria_id === categoriaId)) {
    return fallo(estado, 'La categoría no existe.')
  }
  if (
    estado.categorias.some(
      (categoria) =>
        categoria.categoria_id !== categoriaId &&
        categoria.nombre.toLowerCase() === normalizado.toLowerCase()
    )
  ) {
    return fallo(estado, 'Ya existe una categoría con ese nombre.')
  }

  return ok({
    ...estado,
    categorias: estado.categorias.map((categoria) =>
      categoria.categoria_id === categoriaId
        ? { ...categoria, nombre: normalizado }
        : categoria
    ),
  })
}

export function eliminarCategoriaDemo(
  estado: EstadoDemo,
  categoriaId: number
): ResultadoTransicion<Respuesta> {
  if (!estado.categorias.some((categoria) => categoria.categoria_id === categoriaId)) {
    return fallo(estado, 'La categoría no existe.')
  }

  return ok({
    ...estado,
    categorias: estado.categorias.filter(
      (categoria) => categoria.categoria_id !== categoriaId
    ),
    movimientos: estado.movimientos.map((movimiento) =>
      movimiento.categoria_id === categoriaId
        ? { ...movimiento, categoria_id: null }
        : movimiento
    ),
  })
}

export function ponerAlDiaDemo(
  estado: EstadoDemo,
  datos: DatosPuestaAlDia
): ResultadoTransicion<RespuestaPuestaAlDia> {
  if (!Array.isArray(datos.ajustes) || !Array.isArray(datos.pagos)) {
    return {
      estado,
      resultado: { ok: false, error: 'Los datos no son válidos.' },
    }
  }
  if (datos.ajustes.length > 100 || datos.pagos.length > 100) {
    return {
      estado,
      resultado: { ok: false, error: 'Los datos no son válidos.' },
    }
  }

  let actual = estado
  let pagosLiquidados = 0

  for (const seleccion of datos.pagos) {
    const pagos = sincronizarCompromisosTarjeta(actual)
    const pago = pagos.find(
      (candidato) => candidato.proximo_pago_id === seleccion.pagoId
    )
    if (!pago) {
      return {
        estado: actual,
        resultado: { ok: false, error: 'El pago ya no está pendiente.' },
      }
    }
    if (!esAtrasado(pago.fecha_vencimiento, estado.hoy)) {
      return {
        estado: actual,
        resultado: { ok: false, error: 'El pago todavía no vence.' },
      }
    }

    const resultado = liquidarPagoDemo(actual, pago.proximo_pago_id, {
      cuentaId: seleccion.cuentaOrigen,
      monto: pago.monto,
    })
    if (!resultado.resultado.ok) {
      return {
        estado: actual,
        resultado: resultado.resultado,
      }
    }
    actual = resultado.estado
    pagosLiquidados += 1
  }

  let cuentasAjustadas = 0
  for (const ajuste of datos.ajustes) {
    const cuenta = cuentaActiva(actual, ajuste.cuentaId)
    if (!cuenta) {
      return {
        estado: actual,
        resultado: { ok: false, error: 'La cuenta no está disponible.' },
      }
    }

    const resultado = actualizarCuentaDemo(actual, cuenta.cuenta_id, {
      nombre: cuenta.nombre,
      metodo: cuenta.metodo,
      saldoObjetivo: ajuste.saldoObjetivo,
      diaCorte: cuenta.dia_corte,
      diaPago: cuenta.dia_pago,
      limite: cuenta.limite,
    })
    if (!resultado.resultado.ok) {
      return {
        estado: actual,
        resultado: resultado.resultado,
      }
    }
    actual = resultado.estado
    cuentasAjustadas += 1
  }

  if (cuentasAjustadas === 0 && pagosLiquidados === 0) {
    return {
      estado: actual,
      resultado: { ok: false, error: 'No hay cambios por aplicar.' },
    }
  }

  return {
    estado: actual,
    resultado: {
      ok: true,
      resumen: { cuentasAjustadas, pagosLiquidados },
    },
  }
}
