import Image from "next/image";
import { getTranslations } from "next-intl/server";
import Link from "next/link";

export default async function HomePage() {
  const t = await getTranslations();
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center p-8">
      <Image
        alt={t("logoAlt")}
        className="mb-5 h-16 w-16 rounded-full object-cover"
        height={128}
        src="/brand/bmg-logo-mark.png"
        width={128}
      />
      <p className="font-display text-4xl leading-tight text-terracotta">{t("brand")}</p>
      <p className="mt-2 text-sm tracking-wide text-ink/45">{t("brandAlt")}</p>
      <p className="mt-4 max-w-sm text-ink/70">{t("tagline")}</p>
      <Image
        alt=""
        className="mt-8 w-full rounded-3xl object-cover"
        height={240}
        src="/brand/bmg-hero-table.png"
        width={640}
      />
      <div className="bmg-panel-tint mt-8 py-4">
        <p className="font-display text-lg font-semibold">{t("home.guestTitle")}</p>
        <p className="mt-2 text-sm leading-relaxed text-ink/70">{t("home.guestBody")}</p>
      </div>
      <Link className="bmg-link mt-6 w-fit" href="/admin">
        {t("home.staffLink")}
      </Link>
    </main>
  );
}
