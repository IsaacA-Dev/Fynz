'use client'

import { useMemo, useState } from 'react'
import { ProveedorAcciones } from '@/components/acciones/acciones-provider'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { LogoutButton } from '@/components/dashboard/logout-button'
import { ProfileMenu } from '@/components/dashboard/profile-menu'
import { InstallPwaButton } from '@/components/pwa/install-pwa-button'
import { ThemeSwitcher } from '@/components/theme/theme-switcher'
import {
  actualizarCuenta,
  actualizarProximoPago,
  adelantarPeriodo,
  crearCategoria,
  crearCuenta,
  crearProximoPago,
  eliminarCategoria,
  eliminarCuenta,
  eliminarProximoPago,
  guardarHorizonte,
  guardarMontoManualTarjeta,
  guardarProximoIngreso,
  guardarWidgetsActivos,
  liquidarPago,
  listarCategorias,
  obtenerDatosDashboard,
  ponerAlDia,
  registrarMovimiento,
  renombrarCategoria,
  transferir,
} from '@/lib/acciones-servidor'
import { hoyLocal } from '@/lib/fechas'
import type { AccionesFynz, DatosDashboard } from '@/lib/acciones'

interface DashboardContentProps {
  datos: DatosDashboard
}

export function DashboardContent({ datos: datosInicial }: DashboardContentProps) {
  const [datos, setDatos] = useState(datosInicial)
  const [hoy] = useState(() => hoyLocal())

  const acciones = useMemo<AccionesFynz>(
    () => ({
      registrarMovimiento,
      transferir,
      crearCuenta,
      actualizarCuenta,
      eliminarCuenta,
      crearProximoPago,
      actualizarProximoPago,
      eliminarProximoPago,
      liquidarPago,
      ponerAlDia,
      guardarWidgetsActivos,
      guardarHorizonte,
      guardarProximoIngreso,
      guardarMontoManualTarjeta,
      adelantarPeriodo,
      listarCategorias,
      crearCategoria,
      renombrarCategoria,
      eliminarCategoria,
    }),
    []
  )

  // Fuente de verdad del modo autenticado: cada mutación re-consulta el panel.
  const actualizarDatos = async () => {
    const nuevos = await obtenerDatosDashboard()
    if (nuevos) setDatos(nuevos)
  }

  const menuEscritorio = (
    <>
      <InstallPwaButton />
      <ThemeSwitcher />
      <LogoutButton />
    </>
  )

  return (
    <ProveedorAcciones acciones={acciones}>
      <DashboardShell
        datos={datos}
        hoy={hoy}
        onActualizar={actualizarDatos}
        menuEscritorio={menuEscritorio}
        perfilMovil={<ProfileMenu />}
      />
    </ProveedorAcciones>
  )
}
