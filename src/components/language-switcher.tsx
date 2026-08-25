"use client";

import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { setLocale } from "@/app/actions";

function LanguageSwitcherInner({ locale }: { locale: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const back = query ? `${pathname}?${query}` : pathname;
  return (
    <form action={setLocale} className="inline-flex scale-90 rounded-full border border-ink/15 bg-white/80 p-0.5 text-[10px]" dir="ltr">
      <input type="hidden" name="back" value={back} />
      <button
        className={`rounded-full px-2.5 py-1 ${locale === "en" ? "bg-terracotta text-white" : "text-ink/60"}`}
        name="locale"
        type="submit"
        value="en"
      >
        EN
      </button>
      <button
        className={`rounded-full px-2.5 py-1 ${locale === "he" ? "bg-terracotta text-white" : "text-ink/60"}`}
        name="locale"
        type="submit"
        value="he"
      >
        עב
      </button>
    </form>
  );
}

export function LanguageSwitcher({ locale }: { locale: string }) {
  return (
    <Suspense fallback={null}>
      <LanguageSwitcherInner locale={locale} />
    </Suspense>
  );
}
