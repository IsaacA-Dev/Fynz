'use client'

import Link from 'next/link'
import type { ReactNode } from 'react'
import { FynzLogo } from '@/components/ui/fynz-logo'
import {
  BentoDashboard,
  type BentoDashboardProps,
} from '@/components/dashboard/bento-dashboard'

interface DashboardEscritorioProps extends BentoDashboardProps {
  menu?: ReactNode
  hrefInicio?: string
}

export function DashboardEscritorio({
  menu,
  hrefInicio = '/',
  ...props
}: DashboardEscritorioProps) {
  return (
    <main className="min-h-dvh bg-surface-muted p-6 lg:p-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex select-none items-center justify-between gap-2">
          <Link href={hrefInicio} aria-label="Ir a Inicio" className="inline-flex">
            <FynzLogo height={30} />
          </Link>
          <div className="flex items-center gap-2">{menu}</div>
        </header>

        <div className="mt-6">
          <BentoDashboard {...props} />
        </div>
      </div>
    </main>
  )
}
