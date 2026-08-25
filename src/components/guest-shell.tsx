import type { ReactNode } from "react";
import { LanguageSwitcher } from "@/components/language-switcher";

export function GuestShell({
  locale,
  title,
  children,
  titleAccent = false,
  wide = false,
}: {
  locale: string;
  title?: string;
  titleAccent?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={wide ? "bmg-host" : "bmg-guest"}>
      <header className="relative mb-6 min-h-10">
        {title ? (
          <h1
            className={`px-16 text-center font-display text-[1.65rem] font-semibold leading-tight ${
              titleAccent ? "text-terracotta-deep" : "text-ink"
            }`}
          >
            {title}
          </h1>
        ) : null}
        <div className="absolute end-0 top-0">
          <LanguageSwitcher locale={locale} />
        </div>
      </header>
      {children}
    </div>
  );
}
