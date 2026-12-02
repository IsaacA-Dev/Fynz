"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils/cn";

export interface AuthView {
  id: string;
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
  const [height, setHeight] = useState<number | null>(null);
  const previousActive = useRef(active);

  // La tarjeta sigue el alto real del panel activo, incluso cuando
  // aparece un error o un estado de éxito dentro del mismo panel.
  useEffect(() => {
    const container = containerRef.current;
    const panel = container?.querySelector<HTMLElement>(
      `[data-auth-view="${active}"]`
    );
    if (!panel) return;

    const measure = () => {
      const next = Math.ceil(panel.getBoundingClientRect().height);
      setHeight((previous) => (previous === next ? previous : next));
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(panel);
    return () => observer.disconnect();
  }, [active]);

  // Al cambiar de estado, el foco pasa al título del nuevo panel.
  useEffect(() => {
    const changed = previousActive.current !== active;
    previousActive.current = active;
    if (!changed) return;

    const panel = containerRef.current?.querySelector<HTMLElement>(
      `[data-auth-view="${active}"]`
    );
    panel
      ?.querySelector<HTMLElement>("[data-auth-focus]")
      ?.focus({ preventScroll: true });
  }, [active]);

  return (
    <div
      ref={containerRef}
      className="auth-transition relative overflow-hidden"
      style={height === null ? undefined : { height }}
    >
      {views.map((view) => {
        const isActive = view.id === active;

        return (
          <div
            key={view.id}
            data-auth-view={view.id}
            aria-hidden={isActive ? undefined : true}
            inert={isActive ? undefined : true}
            className={cn(
              "transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              isActive
                ? "relative z-10 translate-y-0 opacity-100 delay-0"
                : "pointer-events-none absolute inset-x-0 top-0 z-0 translate-y-1.5 opacity-0 delay-0 duration-200"
            )}
          >
            {view.content}
          </div>
        );
      })}
    </div>
  );
}
