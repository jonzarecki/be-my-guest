import { getTranslations } from "next-intl/server";
import { assignSignup, createGroup, lockGroup } from "@/app/actions";
import { AdminChrome } from "@/components/admin-chrome";
import { groupAdmins, resolveSeasonId, seasonGroups, signupsForSeason } from "@/lib/queries";

export default async function PlacementPage({
  searchParams,
}: {
  searchParams: Promise<{ season?: string }>;
}) {
  const t = await getTranslations("admin");
  const params = await searchParams;
  const seasonId = resolveSeasonId(params.season);
  if (!seasonId) {
    return <p>No seasons</p>;
  }
  const groups = seasonGroups(seasonId);
  const pending = signupsForSeason(seasonId).filter((r) => r.signup.status === "pending");
  return (
    <AdminChrome seasonId={seasonId}>
      <form action={createGroup} className="mb-6 flex gap-2">
        <input type="hidden" name="seasonId" value={seasonId} />
        <select className="rounded border p-2" name="format">
          <option value="singles">singles</option>
          <option value="couple">couple</option>
        </select>
        <button className="rounded bg-terracotta px-3 py-2 text-white" type="submit">
          {t("newGroup")}
        </button>
      </form>
      <ul className="mb-8 space-y-2">
        {groups.map((group) => {
          const admins = groupAdmins(group.id);
          return (
            <li key={group.id} className="rounded bg-white p-3">
              Group {group.displayNumber} · {group.format} · admins:{" "}
              {admins.map((a) => a.person?.name).join(", ") || "—"}
              {!group.membershipsLocked ? (
                <form action={lockGroup} className="mt-2">
                  <input type="hidden" name="groupId" value={group.id} />
                  <button className="underline" type="submit">
                    {t("lockGroup")}
                  </button>
                </form>
              ) : null}
            </li>
          );
        })}
      </ul>
      <h2 className="mb-2 text-lg">Pending</h2>
      {pending.map(({ signup, person }) => (
        <form action={assignSignup} className="mb-3 flex flex-wrap items-center gap-2 rounded bg-white p-3" key={signup.id}>
          <div className="min-w-[12rem]">
            <strong>{person?.name}</strong>
            <div className="text-sm">{person?.diet}</div>
            <div className="text-sm">{person?.address}</div>
          </div>
          <input type="hidden" name="signupId" value={signup.id} />
          <select className="rounded border p-1" name="groupId">
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.displayNumber}
              </option>
            ))}
          </select>
          <label className="text-sm">
            <input className="me-1" name="asAdmin" type="checkbox" />
            {t("groupAdmin")}
          </label>
          <button className="rounded bg-ink px-3 py-1 text-white" type="submit">
            {t("place")}
          </button>
        </form>
      ))}
    </AdminChrome>
  );
}
