import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import { setGroupAdmin } from "@/app/actions";
import { AdminChrome } from "@/components/admin-chrome";
import { IconCalendar, IconFork, IconForm, IconPeople } from "@/components/icons";
import { givenName, givenNames, StatusPill } from "@/components/ui";
import {
  dinnersForGroup,
  groupAdmins,
  groupMembers,
  getSeason,
  hostNames,
  mediaForDinner,
  missingBallotPeople,
  nextDinner,
  resolveSeasonId,
  seasonGroups,
  seasonKpis,
} from "@/lib/queries";
import { dinnerParts, formatDateNumeric } from "@/lib/time";

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ season?: string }>;
}) {
  const t = await getTranslations("admin");
  const locale = await getLocale();
  const params = await searchParams;
  const seasonId = resolveSeasonId(params.season, locale);
  if (!seasonId) {
    return <p className="p-6">{t("noSeasons")}</p>;
  }
  const season = getSeason(seasonId);
  const tz = season?.timezone ?? "UTC";
  const kpis = seasonKpis(seasonId);
  const groups = seasonGroups(seasonId)
    .map((group) => {
      const next = nextDinner(group.id);
      const dinners = dinnersForGroup(group.id);
      const menuReady = dinners.some((d) => mediaForDinner(d.id).some((m) => m.kind === "menu"));
      const missing = next ? missingBallotPeople(next.id).length : 0;
      const photoFiles = dinners.flatMap((d) => mediaForDinner(d.id).filter((m) => m.kind === "photo"));
      return {
        group,
        next,
        menuReady,
        missing,
        photos: photoFiles,
        host: next ? hostNames(next.hostUnitId) : "",
        members: groupMembers(group.id),
        admins: groupAdmins(group.id),
        when: next?.startsAt ? dinnerParts(next.startsAt, tz, locale) : null,
      };
    })
    .filter((row) => row.members.length > 0);
  const heading =
    season?.slug === "il-9"
      ? t("seasonIl9")
      : season?.slug === "nyc-2026"
        ? t("seasonNyc2026")
        : t("seasonTitle", { city: `${season?.slug ?? ""} · ${season?.city ?? ""}` });
  return (
    <AdminChrome seasonId={seasonId}>
      <h1 className="mb-6 text-center font-display text-2xl text-terracotta md:text-3xl md:text-ink">
        <span className="md:hidden">{t("groupManagement")}</span>
        <span className="hidden md:inline">{heading}</span>
        <span className="mt-2 hidden justify-center gap-1 text-terracotta md:flex">
          <span>◆</span>
          <span>◆</span>
          <span>◆</span>
        </span>
      </h1>
      <div className="mb-8 hidden md:grid md:grid-cols-3 md:gap-3">
        <Kpi icon={<IconForm className="h-6 w-6" />} label={t("kpis.responses")} value={kpis.responses} />
        <Kpi icon={<IconPeople className="h-6 w-6" />} label={t("kpis.ungrouped")} value={kpis.ungrouped} />
        <Kpi icon={<IconFork className="h-6 w-6" />} label={t("kpis.thisWeek")} value={kpis.thisWeek} />
      </div>
      <h2 className="mb-3 hidden font-display text-2xl md:block">{t("groups")}</h2>
      <div className="grid gap-3 md:hidden">
        {groups.map((row) => (
          <Link className="bmg-card bmg-card-hover grid grid-cols-[1fr_auto] gap-3" href={`/admin/groups/${row.group.id}`} key={row.group.id}>
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-terracotta/10 text-terracotta">
                  <IconPeople className="h-4 w-4" />
                </span>
                <p className="font-display text-xl text-terracotta">{t("groupTitle", { n: row.group.displayNumber })}</p>
              </div>
              <p className="mt-3 text-xs text-ink/45">{t("nextMeeting")}</p>
              <p className="flex items-center gap-1.5 text-sm">
                <IconCalendar className="h-4 w-4 shrink-0 text-terracotta" />
                {row.when ? `${row.when.weekday}, ${row.when.dayMonthYear}` : "—"}
              </p>
            </div>
            <div className="w-[7.5rem] border-s border-dotted border-ink/20 ps-3 text-center">
              <p className="text-[11px] text-ink/45">{t("ballotsPhone")}</p>
              <p className="font-display text-3xl text-terracotta">{row.missing}</p>
              <div className="my-2 border-t border-dotted border-ink/20" />
              <p className="text-[11px] text-ink/45">{t("groupAdminPhone")}</p>
              <p className={`text-sm font-medium ${row.admins[0]?.person ? "" : "text-terracotta"}`}>
                {row.admins[0]?.person ? givenName(row.admins[0].person.name) : t("missingAdmin")}
              </p>
            </div>
          </Link>
        ))}
      </div>
      <div className="bmg-table-wrap hidden md:block">
        <table className="bmg-table">
          <thead>
            <tr className="text-start">
              <th>{t("groups")}</th>
              <th>{t("nextHost")}</th>
              <th>{t("formAddress")}</th>
              <th>{t("menu")}</th>
              <th>{t("date")}</th>
              <th>{t("ballots")}</th>
              <th>{t("photos")}</th>
              <th>{t("groupAdmin")}</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((row) => {
              const missingAdmin = !row.admins[0]?.person;
              const startsAt = row.next?.startsAt ? new Date(row.next.startsAt).getTime() : null;
              const soon = startsAt !== null && startsAt > Date.now() && startsAt - Date.now() <= 7 * 24 * 60 * 60 * 1000;
              return (
              <tr className={missingAdmin ? "bg-terracotta/[0.06]" : soon ? "bg-olive/[0.06]" : undefined} key={row.group.id}>
                <td className="font-display text-lg text-terracotta">
                  <Link className="hover:underline" href={`/admin/groups/${row.group.id}`}>
                    {t("groupTitle", { n: row.group.displayNumber })}
                  </Link>
                </td>
                <td>{row.host ? givenNames(row.host, locale === "he" ? " ו" : " & ") : "—"}</td>
                <td>{row.next?.address ?? "—"}</td>
                <td>
                  <StatusPill alert label={row.menuReady ? t("ready") : t("missing")} ok={row.menuReady} />
                </td>
                <td>
                  {row.next?.startsAt ? formatDateNumeric(row.next.startsAt, tz, locale) : "—"}
                </td>
                <td className="font-semibold text-terracotta">{row.missing}</td>
                <td>
                  <div className="flex gap-1">
                    {row.photos.slice(0, 3).map((photo) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img alt="" className="h-10 w-10 rounded object-cover" key={photo.id} src={photo.storageKey} />
                    ))}
                    {row.photos.length === 0 ? "—" : null}
                  </div>
                </td>
                <td>
                  <AdminPicker
                    admins={row.admins}
                    groupId={row.group.id}
                    members={row.members}
                    saveLabel={t("save")}
                    unassigned={t("unassigned")}
                  />
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </AdminChrome>
  );
}

function AdminPicker({
  groupId,
  members,
  admins,
  saveLabel,
  unassigned,
}: {
  groupId: string;
  saveLabel: string;
  unassigned: string;
  members: ReturnType<typeof groupMembers>;
  admins: ReturnType<typeof groupAdmins>;
}) {
  return (
    <form action={setGroupAdmin} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="groupId" value={groupId} />
      <select
        className={`rounded-full border border-ink/15 bg-white px-2 py-1 text-sm ${admins[0]?.person ? "" : "text-terracotta"}`}
        defaultValue={admins[0]?.person?.id ?? ""}
        name="personId"
      >
        <option value="">{unassigned}</option>
        {members.map((row) =>
          row.person ? (
            <option key={row.person.id} value={row.person.id}>
              {givenName(row.person.name)}
            </option>
          ) : null,
        )}
      </select>
      <button className="text-sm text-terracotta" type="submit">
        {saveLabel}
      </button>
    </form>
  );
}

function Kpi({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <div className="bmg-kpi">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-terracotta/10 text-terracotta">{icon}</span>
      <div>
        <div className="font-display text-3xl text-terracotta">{value}</div>
        <div className="text-sm text-ink/50">{label}</div>
      </div>
    </div>
  );
}
