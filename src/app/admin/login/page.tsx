import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { loginAdmin } from "@/app/actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const t = await getTranslations();
  const params = await searchParams;
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden p-6">
      <Image
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.16]"
        height={900}
        src="/brand/bmg-pebbles.png"
        width={1200}
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-cream via-cream/90 to-cream" />
      <div className="relative z-10 flex w-full max-w-sm flex-col items-center">
        <Image
          alt={t("logoAlt")}
          className="mb-4 h-16 w-16 rounded-full object-cover shadow-card"
          height={128}
          src="/brand/bmg-logo-mark.png"
          width={128}
        />
        <p className="font-display text-3xl text-terracotta">{t("brand")}</p>
        <p className="mb-6 mt-1 text-sm text-ink/50">{t("tagline")}</p>
        <div className="w-full rounded-2xl bg-white p-6 shadow-card">
          <h1 className="mb-4 font-display text-xl">{t("admin.loginTitle")}</h1>
          {params.error ? <p className="mb-3 text-sm text-terracotta-deep">{t("admin.badPassword")}</p> : null}
          <form action={loginAdmin} className="flex flex-col gap-4">
            <input type="hidden" name="next" value={params.next ?? "/admin"} />
            <label className="bmg-label">
              {t("admin.password")}
              <input className="bmg-input" name="password" type="password" />
            </label>
            <button className="bmg-btn" type="submit">
              {t("admin.signIn")}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
