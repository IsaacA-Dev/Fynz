import type { ProximoPago, Transaccion, TipoMovimiento } from '../acciones'
import { ultimoCorteTarjeta } from '../ciclos-tarjeta'
import { descomponer, sumarDias } from '../fechas'
import type { CategoriaDemo, CuentaDemo, EstadoDemo } from './estado'

const CENTAVOS = 100

function pesos(monto: number): number {
  return Math.round(monto * CENTAVOS)
}

function diaDe(fecha: string): number {
  return descomponer(fecha)?.dia ?? 1
}

function acotarDia(dia: number): number {
  return Math.min(28, Math.max(1, dia))
}

interface MovimientoSemilla {
  cuentaId: number
  tipo: TipoMovimiento
  monto: number
  fecha: string
  descripcion: string
  operacion: string
  categoriaId?: number | null
}

interface PagoSemilla {
  descripcion: string
  monto: number
  fechaVencimiento: string
  frecuencia: ProximoPago['frecuencia']
  domiciliado: boolean
  cuentaId: number | null
  diaCobro: number | null
}

/**
 * Semilla determinista relativa a `hoy`. No usa la fecha del sistema ni
 * aleatoriedad: la misma fecha produce exactamente el mismo escenario.
 *
 * Los montos están en centavos. La asignación busca un Disponible Real
 * positivo, una alerta de domiciliado visible y deuda de tarjeta con un pago
 * estimado dentro del horizonte por defecto.
 */
export function crearEstadoDemo(hoy: string): EstadoDemo {
  const fechaBase = hoy.slice(0, 10)
  const diaHoy = diaDe(fechaBase)
  const categorias: CategoriaDemo[] = [
    { categoria_id: 1, nombre: 'Súper' },
    { categoria_id: 2, nombre: 'Comida' },
    { categoria_id: 3, nombre: 'Transporte' },
    { categoria_id: 4, nombre: 'Servicios' },
    { categoria_id: 5, nombre: 'Hogar' },
    { categoria_id: 6, nombre: 'Salud' },
    { categoria_id: 7, nombre: 'Ocio' },
  ]

  const diaCorte = acotarDia(diaHoy - 2)
  const diaPago = diaCorte <= 22 ? diaCorte + 6 : diaCorte - 22
  const ultimoCorte = ultimoCorteTarjeta(diaCorte, fechaBase)

  const cuentas: CuentaDemo[] = [
    {
      cuenta_id: 1,
      nombre: 'Efectivo',
      metodo: 'efectivo',
      balance_inicial: pesos(20_000),
      saldo: pesos(20_000),
      dia_corte: null,
      dia_pago: null,
      limite: null,
      creada: sumarDias(fechaBase, -120),
      archivada: false,
    },
    {
      cuenta_id: 2,
      nombre: 'Débito',
      metodo: 'debito',
      balance_inicial: pesos(1_000),
      saldo: pesos(1_000),
      dia_corte: null,
      dia_pago: null,
      limite: null,
      creada: sumarDias(fechaBase, -120),
      archivada: false,
    },
    {
      cuenta_id: 3,
      nombre: 'Tarjeta Oro',
      metodo: 'credito',
      balance_inicial: 0,
      saldo: 0,
      dia_corte: diaCorte,
      dia_pago: diaPago,
      limite: pesos(25_000),
      creada: sumarDias(ultimoCorte, -12),
      archivada: false,
    },
  ]

  let siguienteTransaccionId = 1
  const movimientos: Transaccion[] = []

  const agregarMovimiento = (movimiento: MovimientoSemilla) => {
    movimientos.push({
      transaccion_id: siguienteTransaccionId++,
      cuenta_id: movimiento.cuentaId,
      tipo: movimiento.tipo,
      monto: pesos(movimiento.monto),
      fecha: movimiento.fecha,
      descripcion: movimiento.descripcion,
      operacion: movimiento.operacion,
      categoria_id: movimiento.categoriaId ?? null,
      pago_id: null,
      relacionada_id: null,
    })
  }

  // Nómina cada 15 días. La siguiente nómina queda a +10 días.
  for (let indice = 0; indice < 5; indice++) {
    agregarMovimiento({
      cuentaId: 2,
      tipo: 'ingreso',
      monto: 8_000,
      fecha: sumarDias(fechaBase, -5 - indice * 15),
      descripcion: 'Nómina',
      operacion: 'ingreso',
    })
  }

  // Gastos cotidianos de las últimas 8 semanas.
  for (let semana = 0; semana < 8; semana++) {
    agregarMovimiento({
      cuentaId: 2,
      tipo: 'egreso',
      monto: 1_450,
      fecha: sumarDias(fechaBase, -1 - semana * 7),
      descripcion: 'Súper semanal',
      operacion: 'gasto',
      categoriaId: 1,
    })
    agregarMovimiento({
      cuentaId: 1,
      tipo: 'egreso',
      monto: 380,
      fecha: sumarDias(fechaBase, -2 - semana * 7),
      descripcion: 'Comida',
      operacion: 'gasto',
      categoriaId: 2,
    })
    agregarMovimiento({
      cuentaId: 1,
      tipo: 'egreso',
      monto: 320,
      fecha: sumarDias(fechaBase, -5 - semana * 7),
      descripcion: 'Café con pan',
      operacion: 'gasto',
      categoriaId: 2,
    })
    agregarMovimiento({
      cuentaId: 1,
      tipo: 'egreso',
      monto: 240,
      fecha: sumarDias(fechaBase, -3 - semana * 7),
      descripcion: 'Transporte',
      operacion: 'gasto',
      categoriaId: 3,
    })
    agregarMovimiento({
      cuentaId: 1,
      tipo: 'egreso',
      monto: 180,
      fecha: sumarDias(fechaBase, -6 - semana * 7),
      descripcion: 'Taxi',
      operacion: 'gasto',
      categoriaId: 3,
    })
    agregarMovimiento({
      cuentaId: 1,
      tipo: 'egreso',
      monto: 85,
      fecha: sumarDias(fechaBase, -4 - semana * 7),
      descripcion: 'Café',
      operacion: 'gasto',
      categoriaId: 2,
    })
  }

  // Gastos más espaciados para que los widgets tengan variedad.
  for (let indice = 0; indice < 3; indice++) {
    agregarMovimiento({
      cuentaId: 2,
      tipo: 'egreso',
      monto: 6_500,
      fecha: sumarDias(fechaBase, -30 - indice * 30),
      descripcion: 'Renta',
      operacion: 'gasto',
      categoriaId: 5,
    })
  }

  for (let indice = 0; indice < 2; indice++) {
    agregarMovimiento({
      cuentaId: 2,
      tipo: 'egreso',
      monto: 420,
      fecha: sumarDias(fechaBase, -15 - indice * 30),
      descripcion: 'Luz e internet',
      operacion: 'gasto',
      categoriaId: 4,
    })
  }

  for (let indice = 0; indice < 4; indice++) {
    agregarMovimiento({
      cuentaId: 2,
      tipo: 'egreso',
      monto: 450,
      fecha: sumarDias(fechaBase, -9 - indice * 14),
      descripcion: 'Cine y ocio',
      operacion: 'gasto',
      categoriaId: 7,
    })
  }

  agregarMovimiento({
    cuentaId: 2,
    tipo: 'egreso',
    monto: 600,
    fecha: sumarDias(fechaBase, -24),
    descripcion: 'Farmacia',
    operacion: 'gasto',
    categoriaId: 6,
  })

  // Compras de la tarjeta: dos en el ciclo cerrado y una en el ciclo abierto.
  agregarMovimiento({
    cuentaId: 3,
    tipo: 'egreso',
    monto: 2_150,
    fecha: sumarDias(ultimoCorte, -4),
    descripcion: 'Súper con tarjeta',
    operacion: 'compra',
    categoriaId: 1,
  })
  agregarMovimiento({
    cuentaId: 3,
    tipo: 'egreso',
    monto: 890,
    fecha: sumarDias(ultimoCorte, -9),
    descripcion: 'Restaurante',
    operacion: 'compra',
    categoriaId: 2,
  })
  agregarMovimiento({
    cuentaId: 3,
    tipo: 'egreso',
    monto: 700,
    fecha: fechaBase,
    descripcion: 'Gasolina',
    operacion: 'compra',
    categoriaId: 3,
  })

  let siguientePagoId = 1
  const pagos: ProximoPago[] = []

  const agregarPago = (pago: PagoSemilla) => {
    const cuenta =
      pago.cuentaId != null
        ? cuentas.find((actual) => actual.cuenta_id === pago.cuentaId)
        : null

    pagos.push({
      proximo_pago_id: siguientePagoId++,
      descripcion: pago.descripcion,
      monto: pesos(pago.monto),
      fecha_vencimiento: pago.fechaVencimiento,
      pagado: false,
      domiciliado: pago.domiciliado,
      cuenta_id: pago.cuentaId,
      cuenta_nombre: cuenta?.nombre ?? null,
      recurrente: pago.frecuencia !== 'unico',
      dia_cobro: pago.diaCobro,
      frecuencia: pago.frecuencia,
      es_tarjeta: false,
      minimo: null,
    })
  }

  const rentaFecha = sumarDias(fechaBase, 6)
  const luzFecha = sumarDias(fechaBase, 8)

  agregarPago({
    descripcion: 'Comedor',
    monto: 900,
    fechaVencimiento: sumarDias(fechaBase, 1),
    frecuencia: 'semanal',
    domiciliado: true,
    cuentaId: 1,
    diaCobro: null,
  })
  agregarPago({
    descripcion: 'Transporte',
    monto: 450,
    fechaVencimiento: fechaBase,
    frecuencia: 'semanal',
    domiciliado: true,
    cuentaId: 1,
    diaCobro: null,
  })
  agregarPago({
    descripcion: 'Internet y teléfono',
    monto: 899,
    fechaVencimiento: sumarDias(fechaBase, 4),
    frecuencia: 'quincenal',
    domiciliado: true,
    cuentaId: 2,
    diaCobro: null,
  })
  agregarPago({
    descripcion: 'Renta',
    monto: 6_500,
    fechaVencimiento: rentaFecha,
    frecuencia: 'mensual',
    domiciliado: true,
    cuentaId: 2,
    diaCobro: diaDe(rentaFecha),
  })
  agregarPago({
    descripcion: 'Luz',
    monto: 480,
    fechaVencimiento: luzFecha,
    frecuencia: 'mensual',
    domiciliado: false,
    cuentaId: null,
    diaCobro: diaDe(luzFecha),
  })
  agregarPago({
    descripcion: 'Seguro del auto',
    monto: 1_200,
    fechaVencimiento: sumarDias(fechaBase, 45),
    frecuencia: 'unico',
    domiciliado: false,
    cuentaId: null,
    diaCobro: null,
  })
  agregarPago({
    descripcion: 'Mantenimiento',
    monto: 900,
    fechaVencimiento: sumarDias(fechaBase, 70),
    frecuencia: 'unico',
    domiciliado: false,
    cuentaId: null,
    diaCobro: null,
  })

  return {
    hoy: fechaBase,
    cuentas,
    movimientos,
    pagos,
    categorias,
    config: {
      horizontePreferido: null,
      horizonteFecha: null,
      proximoIngreso: sumarDias(fechaBase, 10),
      frecuenciaProximoIngreso: 'quincenal',
      actualizado: fechaBase,
      widgetsActivos: [
        'saldo-por-cuenta',
        'flujo-mensual',
        'gastos-categoria',
      ],
      vista: 'movil',
    },
    ajustesCiclo: {},
    siguienteTransaccionId,
    siguientePagoId,
  }
}
