import type { ReactNode } from "react";

export function AuthIntro({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: ReactNode;
  description: ReactNode;
}) {
  return (
    <div className="max-w-[34rem]">
      <p className="flex items-center gap-2.5 text-eyebrow uppercase text-brand">
        <span aria-hidden className="h-px w-7 bg-brand/40" />
        {eyebrow}
      </p>

      <h1 className="mt-4 text-balance text-[1.875rem] font-semibold leading-[1.06] tracking-[-0.035em] text-fg sm:mt-5 sm:text-[2.5rem] lg:text-[3rem]">
        {title}
      </h1>

      <p className="mt-3 max-w-[31rem] text-pretty text-sm leading-[1.7] text-fg-muted sm:mt-5 sm:text-[0.9375rem]">
        {description}
      </p>
    </div>
  );
}
