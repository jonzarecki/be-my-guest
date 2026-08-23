import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { SeasonSelect } from "@/components/season-select";
import { listSeasons } from "@/lib/queries";

export async function AdminChrome({
  seasonId,
  children,
}: {
  seasonId: string | undefined;
  children: React.ReactNode;
}) {
  const t = await getTranslations();
  const locale = await getLocale();
  const seasons = listSeasons();
  const current = seasonId ?? seasons[0]?.id ?? "";
  const q = `?season=${current}`;
  return (
    <div className="min-h-screen">
      <header className="flex flex-wrap items-center gap-3 border-b border-terracotta/30 bg-white/60 px-4 py-3">
        <SeasonSelect current={current} label={t("nav.season")} seasons={seasons} />
        <nav className="flex flex-wrap gap-3 text-sm underline">
          <Link href={`/admin${q}`}>{t("nav.admin")}</Link>
          <Link href={`/admin/registration${q}`}>{t("nav.registration")}</Link>
          <Link href={`/admin/placement${q}`}>{t("nav.placement")}</Link>
          <Link href={`/admin/settings${q}`}>{t("nav.settings")}</Link>
        </nav>
        <div className="ms-auto">
          <LanguageSwitcher back={`/admin${q}`} locale={locale} />
        </div>
      </header>
      <main className="p-4">{children}</main>
    </div>
  );
}
