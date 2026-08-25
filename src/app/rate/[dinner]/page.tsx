import { getLocale, getTranslations } from "next-intl/server";
import { GuestShell } from "@/components/guest-shell";
import { IconBowl, IconGrapes, IconGlasses, IconPlatter, IconStar, IconUser, IconWarn } from "@/components/icons";
import { RateForm } from "@/components/rate-form";
import { givenName, givenNames } from "@/components/ui";
import { ballotsForDinner, getDinner, getPerson, hostNames, requireToken } from "@/lib/queries";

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
    return <main className="bmg-guest">{t("errors.unauthorized")}</main>;
  }
  const dinner = getDinner(dinnerId);
  if (!dinner) {
    return <main className="bmg-guest">{t("errors.notFound")}</main>;
  }
  const me = getPerson(tok.personId);
  const hosts = givenNames(hostNames(dinner.hostUnitId), locale === "he" ? " ו" : " & ");
  const already = ballotsForDinner(dinnerId).some((b) => b.graderId === tok.personId);
  if (already || done) {
    return (
      <GuestShell locale={locale} title={t("rate.title")} titleAccent>
        <div className="bmg-card text-center">{t("rate.thanks")}</div>
      </GuestShell>
    );
  }
  const iconClass = "h-4 w-4";
  return (
    <GuestShell locale={locale} title={t("rate.title")} titleAccent>
      <p className="text-center text-sm text-ink/60">{t("rate.hosts", { name: hosts })}</p>
      <div className="mt-2 mb-4 flex justify-center">
        <p className="inline-flex items-center gap-2 rounded-full bg-[#efe8dc] px-3 py-1 text-sm">
          <IconUser className="h-4 w-4 text-ink/50" />
          {t("rate.me", { name: givenName(me?.name ?? "") })}
        </p>
      </div>
      <div className="mb-6 mt-1 flex items-center gap-3 text-terracotta">
        <span className="h-px flex-1 bg-terracotta/35" />
        <IconGrapes className="h-5 w-5" />
        <span className="h-px flex-1 bg-terracotta/35" />
      </div>
      <RateForm
        dinnerId={dinnerId}
        jokeHigh={t("rate.jokeHigh")}
        jokeLow={t("rate.jokeLow")}
        rows={[
          { icon: <IconBowl className={iconClass} />, label: t("rate.food"), name: "food" },
          { icon: <IconPlatter className={iconClass} />, label: t("rate.hagasha"), name: "hagasha" },
          { icon: <IconGlasses className={iconClass} />, label: t("rate.hospitality"), name: "hospitality" },
          { icon: <IconStar className={iconClass} />, label: t("rate.general"), name: "general" },
        ]}
        submitLabel={t("rate.submit")}
        token={token ?? ""}
        warning={
          <p className="flex items-center gap-2 rounded-xl border border-ink/10 bg-[#f3ece1] px-3 py-2 text-sm text-ink/70">
            <IconWarn className="h-4 w-4 shrink-0 text-terracotta" />
            {t("rate.lockedHint")}
          </p>
        }
      />
    </GuestShell>
  );
}
