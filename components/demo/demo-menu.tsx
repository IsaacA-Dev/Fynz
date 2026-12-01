'use client'

import { useState } from 'react'
import Link from 'next/link'
import { RotateCcw, Settings, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { ThemeSwitcher } from '@/components/theme/theme-switcher'

interface DemoMenuProps {
  onReiniciar: () => void
}

export function DemoMenu({ onReiniciar }: DemoMenuProps) {
  const [abierto, setAbierto] = useState(false)

  const reiniciar = () => {
    setAbierto(false)
    onReiniciar()
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => setAbierto(true)}
        aria-label="Abrir opciones de la demo"
        title="Apariencia y demo"
        className="size-9 text-fg-muted hover:bg-surface-muted hover:text-fg"
      >
        <Settings className="size-4" aria-hidden />
      </Button>

      <Sheet
        open={abierto}
        title="Modo demo"
        onClose={() => setAbierto(false)}
      >
        <div className="select-none space-y-5">
          <section>
            <p className="text-eyebrow uppercase text-fg-subtle">
              Apariencia
            </p>
            <ThemeSwitcher variant="panel" className="mt-2" />
          </section>

          <section className="space-y-2 border-t border-line pt-4">
            <p className="text-eyebrow uppercase text-fg-subtle">Demo</p>
            <p className="text-xs leading-relaxed text-fg-muted">
              Los datos son ficticios y viven solo en este navegador. Nada de
              lo que registres se guarda.
            </p>
            <Button
              type="button"
              variant="secondary"
              onClick={reiniciar}
              className="w-full justify-start"
            >
              <RotateCcw className="size-4" aria-hidden />
              Reiniciar demo
            </Button>
            <Button asChild className="w-full justify-start">
              <Link href="/login" onClick={() => setAbierto(false)}>
                <UserPlus className="size-4" aria-hidden />
                Crear cuenta
              </Link>
            </Button>
          </section>
        </div>
      </Sheet>
    </>
  )
}
