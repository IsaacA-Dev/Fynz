'use client'

import { createContext, useContext, type ReactNode } from 'react'
import type { AccionesFynz } from '@/lib/acciones'

const AccionesContext = createContext<AccionesFynz | null>(null)

export function ProveedorAcciones({
  acciones,
  children,
}: {
  acciones: AccionesFynz
  children: ReactNode
}) {
  return (
    <AccionesContext.Provider value={acciones}>
      {children}
    </AccionesContext.Provider>
  )
}

export function useAcciones(): AccionesFynz {
  const acciones = useContext(AccionesContext)
  if (!acciones) {
    throw new Error('useAcciones debe usarse dentro de ProveedorAcciones')
  }
  return acciones
}
