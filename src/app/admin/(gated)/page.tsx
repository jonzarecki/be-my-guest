import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { setGroupAdmin } from "@/app/actions";
import { AdminChrome } from "@/components/admin-chrome";
import {
  dinnersForGroup,
  groupAdmins,
  groupMembers,
  mediaForDinner,
  missingBallotPeople,
  nextDinner,
  resolveSeasonId,
  seasonGroups,
  seasonKpis,
} from "@/lib/queries";

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ season?: string }>;
}) {
  const t = await getTranslations("admin");
  const params = await searchParams;
  const seasonId = resolveSeasonId(params.season);
  if (!seasonId) {
    return <p>No seasons. Run npm run db:seed</p>;
  }
  const kpis = seasonKpis(seasonId);
  const groups = seasonGroups(seasonId);
  return (
    <AdminChrome seasonId={seasonId}>
      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Kpi label={t("kpis.responses")} value={kpis.responses} />
        <Kpi label={t("kpis.ungrouped")} value={kpis.ungrouped} />
        <Kpi label={t("kpis.thisWeek")} value={kpis.thisWeek} />
      </div>
      <h2 className="mb-2 text-xl">{t("groups")}</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead>
            <tr className="border-b text-start">
              <th className="p-2">#</th>
              <th className="p-2">{t("nextDinner")}</th>
              <th className="p-2">{t("menu")}</th>
              <th className="p-2">{t("ballots")}</th>
              <th className="p-2">{t("photos")}</th>
              <th className="p-2">{t("groupAdmin")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => {
              const next = nextDinner(group.id);
              const dinners = dinnersForGroup(group.id);
              const menuReady = dinners.some((d) => mediaForDinner(d.id).some((m) => m.kind === "menu"));
              const missing = next ? missingBallotPeople(next.id).length : 0;
              const photos = dinners.reduce((n, d) => n + mediaForDinner(d.id).filter((m) => m.kind === "photo").length, 0);
              const members = groupMembers(group.id);
              const admins = groupAdmins(group.id);
              return (
                <tr key={group.id} className="border-b">
                  <td className="p-2">{group.displayNumber}</td>
                  <td className="p-2">
                    {next ? `${next.address} · ${next.startsAt ?? "—"}` : "—"}
                  </td>
                  <td className="p-2">{menuReady ? t("ready") : t("missing")}</td>
                  <td className="p-2">{missing}</td>
                  <td className="p-2">{photos}</td>
                  <td className="p-2">
                    <form action={setGroupAdmin}>
                      <input type="hidden" name="groupId" value={group.id} />
                      <select className="rounded border p-1" name="personId" defaultValue={admins[0]?.person?.id ?? ""}>
                        {members.map((row) =>
                          row.person ? (
                            <option key={row.person.id} value={row.person.id}>
                              {row.person.name}
                            </option>
                          ) : null,
                        )}
                      </select>
                      <button className="ms-1 underline" type="submit">
                        {t("save")}
                      </button>
                    </form>
                  </td>
                  <td className="p-2">
                    <Link className="text-terracotta underline" href={`/admin/groups/${group.id}`}>
                      {t("open")}
                    </Link>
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

function Kpi({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-white p-4 shadow-sm">
      <div className="text-sm opacity-70">{label}</div>
      <div className="text-2xl font-semibold">{value}</div>
    </div>
  );
}
