'use client'

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { ProveedorAcciones } from '@/components/acciones/acciones-provider'
import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { DemoBanner } from '@/components/demo/demo-banner'
import { DemoHistorialSheet } from '@/components/demo/demo-historial-sheet'
import { DemoMenu } from '@/components/demo/demo-menu'
import { ThemeSwitcher } from '@/components/theme/theme-switcher'
import { crearAccionesDemo } from '@/lib/demo/acciones'
import { construirDatosDemo, type EstadoDemo } from '@/lib/demo/estado'
import { crearEstadoDemo } from '@/lib/demo/seed'
import { hoyLocal } from '@/lib/fechas'
import type { AccionesFynz } from '@/lib/acciones'

interface DemoDashboardProps {
  hoyInicial: string
}

/**
 * Store síncrono y mínimo para la demo. Permite que una acción lea el estado
 * inmediatamente después de escribir (por ejemplo, recargar categorías) sin
 * usar refs durante el render. `useSyncExternalStore` se encarga de pintar.
 */
class DemoStore {
  private estado: EstadoDemo
  private listeners = new Set<() => void>()
  interactuado = false

  constructor(estado: EstadoDemo) {
    this.estado = estado
  }

  getSnapshot = (): EstadoDemo => this.estado

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  setEstado = (estado: EstadoDemo): void => {
    this.interactuado = true
    this.estado = estado
    for (const listener of this.listeners) listener()
  }
}

export function DemoDashboard({ hoyInicial }: DemoDashboardProps) {
  const [store] = useState(
    () => new DemoStore(crearEstadoDemo(hoyInicial))
  )
  const estado = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot
  )
  const [revision, setRevision] = useState(0)
  const [historialAbierto, setHistorialAbierto] = useState(false)
  const { addToast } = useToast()

  const acciones = useMemo<AccionesFynz>(
    () => crearAccionesDemo(store.getSnapshot, store.setEstado),
    [store]
  )

  const datos = useMemo(() => construirDatosDemo(estado), [estado])

  const reiniciar = () => {
    store.setEstado(crearEstadoDemo(hoyLocal()))
    setRevision((actual) => actual + 1)
    setHistorialAbierto(false)
    addToast('Demo reiniciada', 'success')
  }

  // El servidor puede estar en UTC. Si el navegador está en otro día, se
  // vuelve a sembrar una sola vez, antes de que el visitante interactúe.
  useEffect(() => {
    if (store.interactuado) return
    const local = hoyLocal()
    if (local === store.getSnapshot().hoy) return

    store.setEstado(crearEstadoDemo(local))
  }, [store])

  const actualizar = () => {}

  const menuEscritorio = (
    <>
      <ThemeSwitcher />
      <Button asChild variant="secondary" size="sm">
        <Link href="/login">Crear cuenta</Link>
      </Button>
    </>
  )

  return (
    <div className="min-h-dvh bg-surface-muted">
      <DemoBanner onReiniciar={reiniciar} />

      <ProveedorAcciones acciones={acciones}>
        <DashboardShell
          key={revision}
          datos={datos}
          hoy={estado.hoy}
          onActualizar={actualizar}
          onVerHistorial={() => setHistorialAbierto(true)}
          menuEscritorio={menuEscritorio}
          perfilMovil={<DemoMenu onReiniciar={reiniciar} />}
          hrefInicio="/demo"
          mostrarPwa={false}
        />
      </ProveedorAcciones>

      <DemoHistorialSheet
        open={historialAbierto}
        onClose={() => setHistorialAbierto(false)}
        movimientos={datos.movimientos}
        categorias={datos.categorias}
      />
    </div>
  )
}
