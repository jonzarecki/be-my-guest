import { getTranslations } from "next-intl/server";
import { loginAdmin } from "@/app/actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const t = await getTranslations("admin");
  const params = await searchParams;
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center p-6">
      <h1 className="mb-4 text-2xl text-terracotta">{t("loginTitle")}</h1>
      {params.error ? <p className="mb-2 text-red-700">{t("badPassword")}</p> : null}
      <form action={loginAdmin} className="flex flex-col gap-3">
        <input type="hidden" name="next" value={params.next ?? "/admin"} />
        <label>
          {t("password")}
          <input className="mt-1 w-full rounded border p-2" name="password" type="password" />
        </label>
        <button className="rounded bg-terracotta px-4 py-2 text-white" type="submit">
          {t("signIn")}
        </button>
      </form>
    </main>
  );
}
