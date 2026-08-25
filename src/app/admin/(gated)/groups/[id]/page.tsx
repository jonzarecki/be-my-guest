import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { createDinnerAction, createHostUnitAction, createPollAction, lockPoll, revealDinner, setGroupAdmin } from "@/app/actions";
import { AdminChrome } from "@/components/admin-chrome";
import { IconCalendar, IconChevron, IconForm, IconLock, IconPeople, IconPhoto } from "@/components/icons";
import { compareDietName, givenName, givenNames, StatusPill } from "@/components/ui";
import {
  dinnersForGroup,
  findToken,
  getGroup,
  getSeason,
  groupAdmins,
  groupMembers,
  hostNames,
  hostUnitsForGroup,
  hostUnitsWithoutDinner,
  mediaForDinner,
  missingBallotPeople,
  pollForGroup,
  scoresForGroup,
  unassignedHostCandidates,
} from "@/lib/queries";
import { formatDateNumeric, formatInZone, googleCalendarTemplateUrl } from "@/lib/time";

export default async function GroupOpsPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTranslations("admin");
  const locale = await getLocale();
  const { id } = await params;
  const group = getGroup(id);
  if (!group) {
    return <p className="p-6">{t("notFound")}</p>;
  }
  const season = getSeason(group.seasonId);
  const dinners = dinnersForGroup(id);
  const poll = pollForGroup(id);
  const admins = groupAdmins(id);
  const members = groupMembers(id);
  const ranked = scoresForGroup(id);
  const paste = members
    .map((m) => m.person)
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .sort((a, b) => compareDietName(a.name, b.name))
    .map((p) => `${givenName(p.name)}: ${p.diet || "—"}`)
    .join("\n");
  const missingAll = dinners.flatMap((d) => missingBallotPeople(d.id));
  const missingNames = [...new Set(missingAll.map((p) => givenName(p.name)))];
  const photos = dinners.flatMap((d) => mediaForDinner(d.id).filter((m) => m.kind === "photo"));
  const photoCount = photos.length;
  const lockedDinners = dinners.filter((d) => !d.scoresRevealedAt);
  const allRevealed = dinners.length > 0 && lockedDinners.length === 0;
  const hostUnits = hostUnitsForGroup(id);
  const availableHostUnits = hostUnitsWithoutDinner(id);
  const unassigned = unassignedHostCandidates(id);
  const hasOpenPoll = Boolean(poll && !poll.poll.lockedAt);
  const nextCal = dinners.find((d) => d.startsAt);
  const calUrl =
    nextCal?.startsAt && season
      ? googleCalendarTemplateUrl(`${season.slug} · ${hostNames(nextCal.hostUnitId)}`, nextCal.startsAt, nextCal.address)
      : null;
  return (
    <AdminChrome seasonId={group.seasonId}>
      <div className="relative mb-8">
        <div className="text-center">
          <h1 className="font-display text-3xl">{t("groupOpsTitle", { n: group.displayNumber })}</h1>
          <form action={setGroupAdmin} className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm text-ink/55">
            <input type="hidden" name="groupId" value={id} />
            <input type="hidden" name="back" value={`/admin/groups/${id}`} />
            <span>{t("groupAdmin")}:</span>
            <select
              className={`rounded-full border border-ink/15 bg-white px-2 py-1 text-sm ${admins[0]?.person ? "text-ink" : "text-terracotta"}`}
              defaultValue={admins[0]?.person?.id ?? ""}
              name="personId"
            >
              <option value="">{t("unassigned")}</option>
              {members.map((row) =>
                row.person ? (
                  <option key={row.person.id} value={row.person.id}>
                    {givenName(row.person.name)}
                  </option>
                ) : null,
              )}
            </select>
            <button className="text-terracotta" type="submit">
              {t("save")}
            </button>
          </form>
        </div>
        <Link className="bmg-btn-ghost mt-3 inline-flex md:absolute md:start-0 md:top-0 md:mt-0" href={`/admin?season=${group.seasonId}`}>
          {t("backToGroups")}
        </Link>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <h2 className="bmg-col-head-muted">{t("dinnersCol")}</h2>
          <ol className="relative space-y-0 p-4">
            {dinners.map((dinner, index) => {
              const menu = mediaForDinner(dinner.id).filter((m) => m.kind === "menu");
              return (
                <li className="relative flex gap-3 pb-5 last:pb-0" key={dinner.id}>
                  {index < dinners.length - 1 ? (
                    <span className="absolute start-[0.85rem] top-7 h-[calc(100%-0.5rem)] w-px bg-terracotta/25" />
                  ) : null}
                  <span className="relative z-[1] flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-terracotta text-sm font-semibold text-white">
                    {index + 1}
                  </span>
                  <div>
                    <div className="font-medium">{t("hostOf", { name: givenNames(hostNames(dinner.hostUnitId), locale === "he" ? " ו" : " & ") })}</div>
                    <div className="text-sm text-ink/60">{dinner.address}</div>
                    <div className="text-sm text-ink/60">
                      {dinner.startsAt ? formatDateNumeric(dinner.startsAt, season?.timezone ?? "UTC", locale) : "—"}
                    </div>
                    <div className="mt-1">
                      <StatusPill
                        alert
                        label={t("pillMenu")}
                        missing={t("missing")}
                        ok={menu.length > 0}
                        ready={t("ready")}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          <details className="border-t border-ink/10 p-4 text-sm">
            <summary className="cursor-pointer list-none text-center font-medium text-terracotta [&::-webkit-details-marker]:hidden">
              {t("showAllDinners")}
            </summary>
            {poll ? (
              <div className="mt-3">
                <p className="mb-2 font-medium text-ink">{t("poll")}</p>
                {poll.options.map((opt) => (
                  <form action={lockPoll} className="mb-2 flex flex-wrap items-center gap-2" key={opt.id}>
                    <input type="hidden" name="groupId" value={id} />
                    <input type="hidden" name="optionId" value={opt.id} />
                    <input type="hidden" name="pollId" value={poll.poll.id} />
                    <span>{opt.startsAt ? formatInZone(opt.startsAt, season?.timezone ?? "UTC", locale) : opt.startsAt}</span>
                    {!poll.poll.lockedAt ? (
                      <button className="text-terracotta" type="submit">
                        {t("lockDate")}
                      </button>
                    ) : null}
                  </form>
                ))}
              </div>
            ) : null}
          </details>
        </section>
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <h2 className="bmg-col-head">{t("missingCol")}</h2>
          <div className="p-5 text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center gap-0.5 rounded-full bg-terracotta/10 text-terracotta">
              <IconPeople className="h-5 w-5" />
              <IconForm className="h-5 w-5" />
            </div>
            <p className="font-display text-5xl text-terracotta">{missingNames.length}</p>
            <p className="mt-2 text-sm text-ink/60">{t("notFilled")}</p>
            <details className="mt-4">
              <summary className="inline-flex cursor-pointer list-none rounded-full bg-terracotta px-4 py-2 text-sm font-semibold text-white [&::-webkit-details-marker]:hidden">
                {t("whoMissing")}
              </summary>
              <p className="mt-3 space-y-1 text-sm">
                {missingNames.length === 0
                  ? "—"
                  : dinners.flatMap((dinner) =>
                      missingBallotPeople(dinner.id).map((person) => {
                        const token = findToken(person.id, "rate_dinner", dinner.id);
                        const label = `${givenName(person.name)} · ${givenNames(hostNames(dinner.hostUnitId), locale === "he" ? " ו" : " & ")}`;
                        return token ? (
                          <a className="block text-terracotta" href={`/rate/${dinner.id}?t=${token.secret}`} key={`${dinner.id}-${person.id}`}>
                            {label}
                          </a>
                        ) : (
                          <span className="block" key={`${dinner.id}-${person.id}`}>
                            {label}
                          </span>
                        );
                      }),
                    )}
              </p>
            </details>
          </div>
          <div className="border-t border-ink/10 p-4">
            <h3 className="mb-2 text-sm font-semibold">{t("pasteKit")}</h3>
            <pre className="whitespace-pre-wrap text-sm text-ink/70">{paste}</pre>
          </div>
        </section>
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm">
          <h2 className="bmg-col-head-muted">{t("toolsCol")}</h2>
          <ul className="divide-y divide-ink/10">
            <li>
              {calUrl ? (
                <a className="flex items-center gap-3 p-4 hover:bg-cream/50" href={calUrl} rel="noreferrer" target="_blank">
                  <IconCalendar className="h-5 w-5 shrink-0 text-terracotta" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{t("calendar")}</span>
                    <span className="block text-xs text-ink/50">{t("calendarSub")}</span>
                  </span>
                  <IconChevron className="h-4 w-4 text-ink/30" />
                </a>
              ) : (
                <div className="flex items-center gap-3 p-4 text-ink/45">
                  <IconCalendar className="h-5 w-5 shrink-0" />
                  <span>{t("calendar")}</span>
                </div>
              )}
            </li>
            <li>
              <details>
                <summary className="flex cursor-pointer list-none items-center gap-3 p-4 hover:bg-cream/50 [&::-webkit-details-marker]:hidden">
                  <IconPhoto className="h-5 w-5 shrink-0 text-terracotta" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{t("gallery")}</span>
                    <span className="block text-xs text-ink/50">{t("gallerySub", { n: photoCount })}</span>
                  </span>
                  <IconChevron className="h-4 w-4 text-ink/30" />
                </summary>
                <div className="px-4 pb-4">
                  {photos.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {photos.map((m) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img alt="" className="h-20 w-20 rounded-xl object-cover" key={m.id} src={m.storageKey} />
                      ))}
                    </div>
                  ) : (
                    <>
                      <Image
                        alt={t("galleryEmpty")}
                        className="mb-2 w-full rounded-2xl object-cover"
                        height={180}
                        src="/brand/bmg-empty-photos.png"
                        width={320}
                      />
                      <p className="text-xs text-ink/50">{t("galleryEmpty")}</p>
                    </>
                  )}
                </div>
              </details>
            </li>
            <li>
              <details>
                <summary className="flex cursor-pointer list-none items-center gap-3 p-4 hover:bg-cream/50 [&::-webkit-details-marker]:hidden">
                  <IconPeople className="h-5 w-5 shrink-0 text-terracotta" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{t("hostUnits")}</span>
                    <span className="block text-xs text-ink/50">{t("hostUnitsSub", { n: hostUnits.length })}</span>
                  </span>
                  <IconChevron className="h-4 w-4 text-ink/30" />
                </summary>
                <div className="space-y-4 px-4 pb-4">
                  {hostUnits.length > 0 ? (
                    <ul className="space-y-1 text-sm text-ink/70">
                      {hostUnits.map((unit) => (
                        <li key={unit.id}>
                          {hostNames(unit.id)} · {unit.kind === "couple" ? t("formatCouple") : t("formatSingles")}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  {unassigned.length > 0 ? (
                    <form action={createHostUnitAction} className="space-y-2 rounded-xl bg-[#f6efe3] p-3">
                      <input type="hidden" name="groupId" value={id} />
                      <p className="text-sm font-medium">{t("pairHostUnit")}</p>
                      <select className="bmg-input mt-0" name="kind">
                        <option value="singles">{t("formatSingles")}</option>
                        <option value="couple">{t("formatCouple")}</option>
                      </select>
                      <div className="space-y-1">
                        {unassigned.map((row) =>
                          row.person ? (
                            <label className="flex items-center gap-2 text-sm" key={row.person.id}>
                              <input name="personIds" type="checkbox" value={row.person.id} />
                              {givenName(row.person.name)}
                            </label>
                          ) : null,
                        )}
                      </div>
                      <button className="bmg-btn-outline w-full py-2 text-xs" type="submit">
                        {t("createHostUnit")}
                      </button>
                    </form>
                  ) : null}
                  {availableHostUnits.length > 0 ? (
                    <form action={createDinnerAction} className="space-y-2 rounded-xl bg-[#f6efe3] p-3">
                      <input type="hidden" name="groupId" value={id} />
                      <p className="text-sm font-medium">{t("addDinner")}</p>
                      <select className="bmg-input mt-0" name="hostUnitId">
                        {availableHostUnits.map((unit) => (
                          <option key={unit.id} value={unit.id}>
                            {hostNames(unit.id)}
                          </option>
                        ))}
                      </select>
                      <button className="bmg-btn-outline w-full py-2 text-xs" type="submit">
                        {t("addDinner")}
                      </button>
                    </form>
                  ) : null}
                  {!hasOpenPoll ? (
                    <form action={createPollAction} className="space-y-2 rounded-xl bg-[#f6efe3] p-3">
                      <input type="hidden" name="groupId" value={id} />
                      <p className="text-sm font-medium">{t("newPoll")}</p>
                      <input className="bmg-input mt-0" name="dateOptions" type="datetime-local" />
                      <input className="bmg-input mt-0" name="dateOptions" type="datetime-local" />
                      <input className="bmg-input mt-0" name="dateOptions" type="datetime-local" />
                      <button className="bmg-btn-outline w-full py-2 text-xs" type="submit">
                        {t("createPoll")}
                      </button>
                    </form>
                  ) : null}
                </div>
              </details>
            </li>
            {lockedDinners.length > 0 ? (
              <li className="p-4">
                <div className="rounded-xl bg-[#f3ece1] p-3">
                  <div className="mb-2 flex items-center gap-2 text-ink/55">
                    <IconLock className="h-5 w-5" />
                    <span className="text-sm">{t("revealLater")}</span>
                  </div>
                  {lockedDinners.map((dinner) => (
                    <form action={revealDinner} className="mb-2 last:mb-0" key={dinner.id}>
                      <input type="hidden" name="dinnerId" value={dinner.id} />
                      <input type="hidden" name="groupId" value={id} />
                      <button className="bmg-btn-outline w-full py-2 text-xs" type="submit">
                        {t("reveal")} · {givenNames(hostNames(dinner.hostUnitId), locale === "he" ? " ו" : " & ")}
                      </button>
                    </form>
                  ))}
                </div>
              </li>
            ) : null}
          </ul>
          {allRevealed && ranked.length > 0 ? (
            <ol className="list-decimal border-t border-ink/10 p-4 ps-8 text-sm">
              {ranked.map((row) => (
                <li key={row.hostUnitId}>
                  {hostNames(row.hostUnitId)} · {row.headline.toFixed(2)}
                </li>
              ))}
            </ol>
          ) : null}
          <Image
            alt=""
            className="mt-auto w-full object-cover"
            height={240}
            src="/brand/bmg-table-illustration.png"
            width={400}
          />
        </section>
      </div>
    </AdminChrome>
  );
}
