import { getTranslations } from "next-intl/server";
import Link from "next/link";

export default async function HomePage() {
  const t = await getTranslations();
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-semibold text-terracotta">{t("brand")}</h1>
      <p>
        <Link className="underline" href="/admin">
          {t("nav.admin")}
        </Link>
      </p>
    </main>
  );
}
