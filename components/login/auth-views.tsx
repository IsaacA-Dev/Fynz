"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils/cn";

export interface AuthView {
  id: string;
  order: number;
  content: ReactNode;
}

export function AuthViews({
  active,
  views,
}: {
  active: string;
  views: AuthView[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const heightRef = useRef<number | null>(null);
  const previousActive = useRef(active);
  const clipTimer = useRef<number | null>(null);

  const [height, setHeight] = useState<number | null>(null);
  const [clipping, setClipping] = useState(false);

  const beginClip = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    setClipping(true);
    if (clipTimer.current !== null) {
      window.clearTimeout(clipTimer.current);
    }
    clipTimer.current = window.setTimeout(() => {
      setClipping(false);
      clipTimer.current = null;
    }, 360);
  }, []);

  useEffect(() => {
    return () => {
      if (clipTimer.current !== null) {
        window.clearTimeout(clipTimer.current);
      }
    };
  }, []);

  const activeOrder =
    views.find((view) => view.id === active)?.order ?? 0;

  // El alto sigue al panel activo. Si cambia el contenido o el estado,
  // se recorta solo durante la transición para no cortar los focus rings.
  useEffect(() => {
    const changed = previousActive.current !== active;
    previousActive.current = active;

    if (changed) {
      beginClip();
    }

    const container = containerRef.current;
    const panel = container?.querySelector<HTMLElement>(
      `[data-auth-view="${active}"]`
    );
    if (!panel) return;

    const measure = () => {
      const next = Math.ceil(panel.getBoundingClientRect().height);
      if (heightRef.current === next) return;

      const firstMeasure = heightRef.current === null;
      heightRef.current = next;
      if (!firstMeasure) {
        beginClip();
      }
      setHeight(next);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);

    if (changed) {
      panel
        .querySelector<HTMLElement>("[data-auth-focus]")
        ?.focus({ preventScroll: true });
    }

    return () => observer.disconnect();
  }, [active, beginClip]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "auth-transition relative",
        clipping && "overflow-hidden"
      )}
      style={height === null ? undefined : { height }}
    >
      {views.map((view) => {
        const isActive = view.id === active;
        const relative = view.order - activeOrder;
        const horizontal =
          relative > 0
            ? "translate-x-3.5"
            : relative < 0
              ? "-translate-x-3.5"
              : "translate-x-0";

        return (
          <div
            key={view.id}
            data-auth-view={view.id}
            aria-hidden={isActive ? undefined : true}
            inert={isActive ? undefined : true}
            className={cn(
              "transition-[opacity,transform,translate] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              horizontal,
              isActive
                ? "relative z-10 opacity-100"
                : "pointer-events-none absolute inset-x-0 top-0 z-0 opacity-0"
            )}
          >
            {view.content}
          </div>
        );
      })}
    </div>
  );
}
