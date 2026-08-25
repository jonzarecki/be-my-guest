import { getLocale, getTranslations } from "next-intl/server";
import { saveHostDinner } from "@/app/actions";
import { BrandMarkInk } from "@/components/brand-mark";
import { GuestShell } from "@/components/guest-shell";
import { IconChevron, IconClip } from "@/components/icons";
import { compareDietName, givenName, ReadyMark } from "@/components/ui";
import {
  dietRows,
  getDinner,
  getGroup,
  getSeason,
  mediaForDinner,
  requireToken,
} from "@/lib/queries";
import { toDatetimeLocalValue } from "@/lib/time";

export default async function HostPage({
  params,
  searchParams,
}: {
  params: Promise<{ dinner: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const t = await getTranslations();
  const locale = await getLocale();
  const { dinner: dinnerId } = await params;
  const { t: token } = await searchParams;
  const tok = requireToken(token, "host_dinner", dinnerId);
  if (!tok) {
    return <main className="bmg-guest">{t("errors.unauthorized")}</main>;
  }
  const dinner = getDinner(dinnerId);
  if (!dinner) {
    return <main className="bmg-guest">{t("errors.notFound")}</main>;
  }
  const group = getGroup(dinner.groupId);
  const season = group ? getSeason(group.seasonId) : undefined;
  const menus = mediaForDinner(dinnerId).filter((m) => m.kind === "menu");
  const diets = dietRows(dinner.groupId);
  return (
    <GuestShell locale={locale} wide>
      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-10">
        <div>
      <form action={saveHostDinner} className="space-y-4">
        <input type="hidden" name="dinnerId" value={dinnerId} />
        <input type="hidden" name="t" value={token} />
        <div className="flex min-h-[calc(100dvh-5.5rem)] flex-col gap-4 lg:min-h-0">
      <div className="mb-0">
        <BrandMarkInk logoAlt={t("logoAlt")} subtitle={t("brandAlt")} title={t("brand")} />
      </div>
      <div className="mb-2 flex items-center gap-2">
        <h1 className="font-display text-2xl font-semibold">{t("host.title")}</h1>
        <span className="bmg-pill bg-olive/15 text-olive-deep">{t("host.badge")}</span>
      </div>
      <p className="mb-1 text-sm leading-relaxed text-ink/70">{t("host.intro")}</p>
        <div className="bmg-card divide-y divide-ink/10 border-t-2 border-olive/30 p-0">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <div className="font-medium">{t("admin.address")}</div>
              <div className="text-sm text-ink/60">{dinner.address}</div>
            </div>
            <ReadyMark missing={t("admin.missing")} ok ready={t("admin.ready")} />
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="font-medium">{t("admin.pillMenu")}</span>
            <ReadyMark missing={t("admin.missing")} ok={menus.length > 0} ready={t("admin.ready")} />
          </div>
        </div>
        <label className="bmg-btn-outline w-full cursor-pointer">
          <IconClip className="h-4 w-4" />
          {t("host.attachMenu")}
          <input className="sr-only" name="menu" type="file" />
        </label>
        <button className="bmg-btn w-full" type="submit">
          {t("host.save")}
        </button>
        </div>
        <details className="bmg-card p-0">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2 font-medium">
              {t("host.more")}
              <IconChevron className="h-4 w-4 text-ink/30" />
            </span>
            <span className="flex gap-1">
              <ReadyMark missing={t("admin.missing")} ok={Boolean(dinner.startsAt)} ready={t("admin.ready")} />
              <ReadyMark missing={t("admin.missing")} ok={Boolean(dinner.accessNotes)} ready={t("admin.ready")} />
            </span>
          </summary>
          <div className="space-y-3 px-4 pb-4">
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="font-medium">{t("host.setTime")}</span>
              </div>
              <input
                className="bmg-input mt-0"
                defaultValue={dinner.startsAt && season ? toDatetimeLocalValue(dinner.startsAt, season.timezone) : ""}
                name="startsAt"
                type="datetime-local"
              />
            </div>
            <div>
              <div className="mb-2 font-medium">{t("host.accessNotes")}</div>
              <textarea className="bmg-input mt-0 min-h-20" defaultValue={dinner.accessNotes ?? ""} name="accessNotes" />
            </div>
          </div>
        </details>
      </form>
        </div>
      <section className="mt-16 lg:mt-0">
        <h2 className="bmg-section-title">{t("guest.dietForHosts")}</h2>
        <ul className="bmg-panel-tint">
          {diets
            .slice()
            .sort((a, b) => compareDietName(a.name, b.name))
            .map((row) => (
            <li className="bmg-diet-row" key={row.name}>
              <span className="font-medium">{givenName(row.name)}</span>
              <span className="text-sm text-ink/55">{row.diet || t("guest.dietNone")}</span>
            </li>
          ))}
        </ul>
      </section>
      </div>
    </GuestShell>
  );
}
