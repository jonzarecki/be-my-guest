import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { uploadPhoto, votePoll } from "@/app/actions";
import { FileField } from "@/components/file-field";
import { GuestShell } from "@/components/guest-shell";
import { IconCalendar, IconChevron, IconFork } from "@/components/icons";
import { asPollChoice, choiceButtonClass, compareDietName, givenName, type PollChoice } from "@/components/ui";
import {
  dietRows,
  dinnersForGroup,
  findToken,
  getGroup,
  getSeason,
  hostNames,
  mediaForDinner,
  pollForGroup,
  requireToken,
} from "@/lib/queries";
import { dinnerParts, googleCalendarTemplateUrl } from "@/lib/time";

const POLL_CHOICES: PollChoice[] = ["can_host", "attend_only", "cannot"];

export default async function GroupPage({
  params,
  searchParams,
}: {
  params: Promise<{ group: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const t = await getTranslations();
  const locale = await getLocale();
  const { group: groupId } = await params;
  const { t: token } = await searchParams;
  const tok = requireToken(token, "group", groupId);
  if (!tok) {
    return <main className="bmg-guest">{t("errors.unauthorized")}</main>;
  }
  const group = getGroup(groupId);
  if (!group) {
    return <main className="bmg-guest">{t("errors.notFound")}</main>;
  }
  const season = getSeason(group.seasonId);
  const dinners = dinnersForGroup(groupId);
  const next = dinners.find((d) => d.status === "scheduled") ?? dinners[0];
  const poll = pollForGroup(groupId);
  const diets = dietRows(groupId);
  const tz = season?.timezone ?? "UTC";
  const rateTok = next ? findToken(tok.personId, "rate_dinner", next.id) : undefined;
  const parts = next?.startsAt ? dinnerParts(next.startsAt, tz, locale) : null;
  const photos = next ? mediaForDinner(next.id).filter((m) => m.kind === "photo") : [];
  const menus = next ? mediaForDinner(next.id).filter((m) => m.kind === "menu") : [];
  const pollLabels: Record<PollChoice, string> = {
    attend_only: t("guest.attendOnly"),
    can_host: t("guest.canHost"),
    cannot: t("guest.cannot"),
  };
  const calUrl =
    next?.startsAt && season
      ? googleCalendarTemplateUrl(`${t("brand")} · ${hostNames(next.hostUnitId)}`, next.startsAt, next.address)
      : null;
  return (
    <GuestShell locale={locale} title={t("guest.groupTitle")}>
      <div className="flex min-h-[calc(100dvh-5.5rem)] flex-col">
      {next ? (
        <section className="bmg-card mb-5">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{parts ? `${parts.weekday}, ${parts.dayMonth}` : t("guest.dayOf")}</p>
              {parts ? <p className="text-sm font-medium text-terracotta">{parts.time}</p> : null}
              <p className="mt-1 text-sm text-ink/70">{next.address}</p>
              {next.accessNotes ? <p className="mt-1 text-sm text-ink/55">{next.accessNotes}</p> : null}
            </div>
            {parts ? (
              <div className="w-[5.4rem] shrink-0 rounded-2xl border border-ink/15 bg-white py-3 text-center">
                <div className="text-[11px] text-ink/50">{parts.weekdayShort}</div>
                <div className="font-display text-[2rem] font-semibold leading-none">{parts.day}</div>
                <div className="mt-1 text-[11px] text-ink/50">{parts.month}</div>
              </div>
            ) : null}
          </div>
          {calUrl ? (
            <a className="bmg-btn mt-4 w-full" href={calUrl} rel="noreferrer" target="_blank">
              <IconCalendar className="h-4 w-4" />
              {t("guest.calendar")}
            </a>
          ) : null}
          <p className="mt-2 text-center text-[11px] text-ink/45">{t("guest.inviteHint")}</p>
          {menus.length > 0 ? (
            menus.map((m) => (
              <a className="bmg-btn-outline mt-3 w-full" href={m.storageKey} key={m.id}>
                <IconFork className="h-4 w-4" />
                {t("guest.menu")}
              </a>
            ))
          ) : (
            <span className="bmg-btn-outline mt-3 w-full">
              <IconFork className="h-4 w-4" />
              {t("guest.menu")}
            </span>
          )}
        </section>
      ) : null}
      <section className="mb-6">
        <h2 className="bmg-section-title font-display">{t("guest.dietForHosts")}</h2>
        <ul className="bmg-panel-tint">
          {diets
            .slice()
            .sort((a, b) => compareDietName(a.name, b.name))
            .map((row) => (
            <li className="bmg-diet-row" key={row.name}>
              <span className="font-display font-medium">{givenName(row.name)}</span>
              <span className="text-sm text-ink/55">{row.diet || t("guest.dietNone")}</span>
            </li>
          ))}
        </ul>
      </section>
      </div>
      <details className="bmg-card mt-2 p-0">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
          {t("guest.more")}
          <IconChevron className="h-4 w-4 text-ink/30" />
        </summary>
        <div className="divide-y divide-ink/10 border-t border-ink/10">
        {rateTok && next ? (
          <a className="flex items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-terracotta" href={`/rate/${next.id}?t=${rateTok.secret}`}>
            {t("guest.score")}
            <IconChevron className="h-4 w-4 text-ink/30" />
          </a>
        ) : null}
        {poll && !poll.poll.lockedAt ? (
          <details>
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
              {t("guest.poll")}
              <IconChevron className="h-4 w-4 text-ink/30" />
            </summary>
            <div className="space-y-3 px-4 pb-4">
              {poll.options.map((opt) => {
                const mine = asPollChoice(
                  poll.votes.find((v) => v.optionId === opt.id && v.personId === tok.personId)?.choice ?? "",
                );
                const night = dinnerParts(opt.startsAt, tz, locale);
                return (
                  <form action={votePoll} className="rounded-xl bg-cream/80 p-3" key={opt.id}>
                    <input type="hidden" name="t" value={token} />
                    <input type="hidden" name="groupId" value={groupId} />
                    <input type="hidden" name="optionId" value={opt.id} />
                    <div className="mb-3 text-sm font-medium">
                      {night ? `${night.weekday} · ${night.time}` : opt.startsAt}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {POLL_CHOICES.map((choice) => (
                        <button className={choiceButtonClass(choice, mine === choice)} key={choice} name="choice" type="submit" value={choice}>
                          {pollLabels[choice]}
                        </button>
                      ))}
                    </div>
                  </form>
                );
              })}
            </div>
          </details>
        ) : null}
        {poll?.poll.lockedAt ? <p className="px-4 py-3 text-sm text-ink/60">{t("poll.locked")}</p> : null}
        {next ? (
          <details>
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
              {t("guest.gallery")}
              <IconChevron className="h-4 w-4 text-ink/30" />
            </summary>
            <div className="px-4 pb-4">
              {photos.length > 0 ? (
                <div className="mb-3 flex flex-wrap gap-2">
                  {photos.map((m) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img alt="" className="h-20 w-20 rounded-xl object-cover" key={m.id} src={m.storageKey} />
                  ))}
                </div>
              ) : (
                <Image
                  alt={t("guest.gallery")}
                  className="mb-3 w-full rounded-2xl object-cover"
                  height={220}
                  src="/brand/bmg-empty-photos.png"
                  width={400}
                />
              )}
              <form action={uploadPhoto} className="space-y-3">
                <input type="hidden" name="t" value={token} />
                <input type="hidden" name="groupId" value={groupId} />
                <input type="hidden" name="dinnerId" value={next.id} />
                <FileField choose={t("chooseFile")} empty={t("noFile")} label="" name="photo" />
                <button className="bmg-btn w-full" type="submit">
                  {t("guest.upload")}
                </button>
              </form>
            </div>
          </details>
        ) : null}
        </div>
      </details>
    </GuestShell>
  );
}
