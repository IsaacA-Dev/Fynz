'use client'

import Link from 'next/link'
import { RotateCcw, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DemoBannerProps {
  onReiniciar: () => void
}

export function DemoBanner({ onReiniciar }: DemoBannerProps) {
  return (
    <div className="border-b border-line bg-brand-softer">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 lg:px-10">
        <div className="flex min-w-0 items-center gap-2">
          <span className="size-2 shrink-0 rounded-full bg-brand" aria-hidden />
          <p className="min-w-0 text-xs leading-snug text-fg-muted">
            <span className="font-semibold text-fg">Modo demo</span>
            <span aria-hidden> · </span>
            Los datos son ficticios y no se guardan
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onReiniciar}
            className="h-9"
          >
            <RotateCcw className="size-3.5" aria-hidden />
            Reiniciar demo
          </Button>
          <Button asChild size="sm" className="h-9">
            <Link href="/login">
              <UserPlus className="size-3.5" aria-hidden />
              Crear cuenta
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
