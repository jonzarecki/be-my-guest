import type { ReactNode } from "react";
import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { AdminNav } from "@/components/admin-nav";
import { BrandMark } from "@/components/brand-mark";
import { IconMenu } from "@/components/icons";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SeasonSelect } from "@/components/season-select";
import { seasonOptionLabel } from "@/components/ui";
import { listSeasons } from "@/lib/queries";

export async function AdminChrome({
  seasonId,
  children,
}: {
  seasonId: string | undefined;
  children: ReactNode;
}) {
  const t = await getTranslations();
  const locale = await getLocale();
  const seasons = listSeasons();
  const current = seasonId ?? seasons[0]?.id ?? "";
  const q = `?season=${current}`;
  const labels = {
    home: t("nav.home"),
    placement: t("nav.placement"),
    registration: t("nav.registration"),
    settings: t("nav.settings"),
  };
  const namedSeasons: Record<string, string> = {
    "il-9": t("admin.seasonIl9"),
    "nyc-2026": t("admin.seasonNyc2026"),
  };
  const seasonOptions = seasons.map((season) => ({
    id: season.id,
    label: seasonOptionLabel(season.slug, season.city, namedSeasons),
  }));
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-[15.5rem] shrink-0 flex-col bg-[#f3e6d4] md:flex">
        <div className="bg-terracotta px-4 py-6">
          <BrandMark stacked logoAlt={t("logoAlt")} subtitle={t("brandAlt")} title={t("brand")} />
        </div>
        <AdminNav labels={labels} seasonQuery={q} variant="side" />
        <div className="mt-auto overflow-hidden px-2 pb-2">
          <Image
            alt=""
            className="h-28 w-full rounded-xl object-cover object-bottom"
            height={224}
            src="/brand/bmg-pebbles.png"
            width={320}
          />
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="border-b border-ink/10 bg-cream/90 px-4 py-3">
          <div className="mb-1 flex items-center gap-2 md:hidden" dir="ltr">
            <details className="relative">
              <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full bg-white text-terracotta shadow-sm [&::-webkit-details-marker]:hidden">
                <IconMenu className="h-5 w-5" />
              </summary>
              <div className="absolute start-0 z-30 mt-2 w-52 rounded-2xl bg-white p-1 shadow-lg">
                <AdminNav labels={labels} seasonQuery={q} variant="side" />
              </div>
            </details>
            <div className="min-w-0 flex-1">
              <SeasonSelect current={current} label={t("nav.season")} seasons={seasonOptions} />
            </div>
            <LanguageSwitcher locale={locale} />
          </div>
          <div className="mb-2 flex flex-col items-center md:hidden">
            <Image
              alt={t("logoAlt")}
              className="h-12 w-12 rounded-full object-cover"
              height={80}
              src="/brand/bmg-logo-mark.png"
              width={80}
            />
            <p className="mt-1 max-w-[11rem] text-center font-display text-sm leading-tight text-terracotta">{t("brand")}</p>
          </div>
          <div className="hidden items-center justify-between gap-3 md:flex" dir="ltr">
            <SeasonSelect current={current} label={t("nav.season")} seasons={seasonOptions} />
            <LanguageSwitcher locale={locale} />
          </div>
        </header>
        <main className="p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
