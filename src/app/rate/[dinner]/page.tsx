import { getLocale, getTranslations } from "next-intl/server";
import { submitBallot } from "@/app/actions";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ballotsForDinner, getDinner, requireToken } from "@/lib/queries";

export default async function RatePage({
  params,
  searchParams,
}: {
  params: Promise<{ dinner: string }>;
  searchParams: Promise<{ t?: string; done?: string }>;
}) {
  const t = await getTranslations();
  const locale = await getLocale();
  const { dinner: dinnerId } = await params;
  const { t: token, done } = await searchParams;
  const tok = requireToken(token, "rate_dinner", dinnerId);
  if (!tok) {
    return <main className="p-6">Unauthorized</main>;
  }
  const dinner = getDinner(dinnerId);
  if (!dinner) {
    return <main className="p-6">Not found</main>;
  }
  const already = ballotsForDinner(dinnerId).some((b) => b.graderId === tok.personId);
  if (already || done) {
    return (
      <main className="mx-auto max-w-md p-6">
        <p>{t("rate.thanks")}</p>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-md p-4">
      <div className="mb-4 flex justify-between">
        <h1 className="text-2xl text-terracotta">{t("rate.title")}</h1>
        <LanguageSwitcher back={`/rate/${dinnerId}?t=${token}`} locale={locale} />
      </div>
      <p className="mb-4 text-sm opacity-70">
        {t("rate.jokeLow")} · {t("rate.jokeHigh")}
      </p>
      <form action={submitBallot} className="space-y-4">
        <input type="hidden" name="dinnerId" value={dinnerId} />
        <input type="hidden" name="t" value={token} />
        {(["food", "hagasha", "hospitality", "general"] as const).map((axis) => (
          <label className="block" key={axis}>
            {t(`rate.${axis}`)}
            <input className="mt-1 w-full" max={10} min={1} name={axis} required type="number" />
          </label>
        ))}
        <button className="w-full rounded bg-terracotta py-2 text-white" type="submit">
          {t("rate.submit")}
        </button>
      </form>
    </main>
  );
}
