import type { ReactNode } from "react";
import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { FynzLogo } from "@/components/ui/fynz-logo";
import { cn } from "@/lib/utils/cn";

export function AuthContainer({
  children,
  intro,
}: {
  children: ReactNode;
  intro?: ReactNode;
}) {
  return (
    <main className="auth-shell relative flex min-h-dvh flex-col overflow-hidden">
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-2.5 sm:px-8 sm:py-5">
        <div className="auth-enter" style={{ animationDelay: "0ms" }}>
          <FynzLogo height={30} />
        </div>
        <div className="auth-enter" style={{ animationDelay: "0ms" }}>
          <ThemeSwitcher className="auth-theme" />
        </div>
      </header>

      <div
        className={cn(
          "relative z-10 mx-auto flex w-full flex-1 pb-6 pt-2 sm:pb-10 sm:pt-4",
          intro ? "items-start lg:items-center" : "items-center"
        )}
      >
        <div
          className={cn(
            "mx-auto w-full",
            intro
              ? "max-w-6xl px-5 sm:px-8"
              : "max-w-[460px] px-5 sm:px-0"
          )}
        >
          {intro ? (
            <div className="grid gap-6 sm:gap-8 lg:min-h-[560px] lg:grid-cols-[minmax(0,1fr)_minmax(380px,420px)] lg:gap-16 xl:gap-24">
              <div
                className="auth-enter mx-auto w-full max-w-[420px] self-center lg:mx-0 lg:max-w-none lg:py-10"
                style={{ animationDelay: "90ms" }}
              >
                {intro}
              </div>
              <div
                className="auth-enter w-full max-w-[420px] justify-self-center lg:justify-self-end"
                style={{ animationDelay: "180ms" }}
              >
                {children}
              </div>
            </div>
          ) : (
            <div
              className="auth-enter mx-auto w-full max-w-[420px]"
              style={{ animationDelay: "90ms" }}
            >
              {children}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
