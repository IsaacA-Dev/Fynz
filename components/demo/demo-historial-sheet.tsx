'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { MovimientoRow } from '@/components/dashboard/rows/movimiento-row'
import type { MovimientoLista } from '@/lib/acciones'

interface DemoHistorialSheetProps {
  open: boolean
  onClose: () => void
  movimientos: MovimientoLista[]
  categorias: Record<string, string>
}

export function DemoHistorialSheet({
  open,
  onClose,
  movimientos,
  categorias,
}: DemoHistorialSheetProps) {
  return (
    <Sheet open={open} title="Historial de la demo" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-xs leading-relaxed text-fg-muted">
          Estos movimientos viven solo en tu navegador. En la versión con
          cuenta puedes filtrarlos y abrir el detalle de cada operación.
        </p>

        {movimientos.length === 0 ? (
          <p className="py-8 text-center text-sm text-fg-muted">
            Todavía no hay movimientos.
          </p>
        ) : (
          <div className="-mx-6 divide-y divide-line">
            {movimientos.map((movimiento) => (
              <div key={movimiento.transaccion_id} className="px-6">
                <MovimientoRow
                  movimiento={movimiento}
                  categoria={
                    movimiento.categoria_id != null
                      ? categorias[String(movimiento.categoria_id)] ?? null
                      : null
                  }
                />
              </div>
            ))}
          </div>
        )}

        <Button asChild variant="secondary" className="w-full">
          <Link href="/login">Crear cuenta</Link>
        </Button>
      </div>
    </Sheet>
  )
}
