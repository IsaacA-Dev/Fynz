import type { Metadata } from 'next'
import { DemoDashboard } from '@/components/demo/demo-dashboard'
import { hoyLocal } from '@/lib/fechas'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Demo · Fynz',
  description:
    'Prueba Fynz sin crear una cuenta: Disponible Real, pagos, tarjeta y simulador con datos ficticios.',
}

export default function DemoPage() {
  return <DemoDashboard hoyInicial={hoyLocal()} />
}
