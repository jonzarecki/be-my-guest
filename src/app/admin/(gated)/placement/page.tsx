import { getLocale, getTranslations } from "next-intl/server";
import { assignSignup, createGroup, lockGroup, setSignupStatus } from "@/app/actions";
import { AdminChrome } from "@/components/admin-chrome";
import { groupAdmins, resolveSeasonId, seasonGroups, signupsForSeason } from "@/lib/queries";

export default async function PlacementPage({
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
  const groups = seasonGroups(seasonId);
  const allSignups = signupsForSeason(seasonId);
  const pending = allSignups.filter((r) => r.signup.status === "pending");
  const waitlisted = allSignups.filter((r) => r.signup.status === "waitlist");
  const rejected = allSignups.filter((r) => r.signup.status === "rejected");
  return (
    <AdminChrome seasonId={seasonId}>
      <form action={createGroup} className="mb-6 flex flex-wrap gap-2">
        <input type="hidden" name="seasonId" value={seasonId} />
        <select className="rounded-full border border-ink/15 bg-white px-3 py-2" name="format">
          <option value="singles">{t("formatSingles")}</option>
          <option value="couple">{t("formatCouple")}</option>
        </select>
        <button className="bmg-btn" type="submit">
          {t("newGroup")}
        </button>
      </form>
      <ul className="mb-8 grid gap-3 sm:grid-cols-2">
        {groups.map((group) => {
          const admins = groupAdmins(group.id);
          return (
            <li className="bmg-card" key={group.id}>
              <p className="font-display text-xl">
                {t("groups")} {group.displayNumber}
              </p>
              <p className="mt-1 text-sm text-ink/55">
                {group.format} · {t("groupAdmin")}: {admins.map((a) => a.person?.name).join(", ") || "—"}
              </p>
              {!group.membershipsLocked ? (
                <form action={lockGroup} className="mt-3">
                  <input type="hidden" name="groupId" value={group.id} />
                  <button className="text-sm text-terracotta" type="submit">
                    {t("lockGroup")}
                  </button>
                </form>
              ) : null}
            </li>
          );
        })}
      </ul>
      <h2 className="mb-3 font-display text-2xl">{t("pending")}</h2>
      {pending.map(({ signup, person }) => (
        <div className="bmg-card mb-3 flex flex-wrap items-start gap-3" key={signup.id}>
          <div className="min-w-[12rem] flex-1">
            <strong>{person?.name}</strong>
            <div className="text-sm text-ink/60">{person?.diet}</div>
            <div className="text-sm text-ink/60">{person?.address}{person?.city ? ` · ${person.city}` : ""}</div>
            {signup.whoIKnow ? <div className="mt-1 text-sm text-ink/50">{t("whoIKnow")}: {signup.whoIKnow}</div> : null}
          </div>
          <form action={assignSignup} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="signupId" value={signup.id} />
            <select className="rounded-full border border-ink/15 bg-white px-3 py-1.5" name="groupId">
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
            <button className="bmg-btn-ink" type="submit">
              {t("place")}
            </button>
          </form>
          <form action={setSignupStatus}>
            <input type="hidden" name="signupId" value={signup.id} />
            <input type="hidden" name="status" value="waitlist" />
            <button className="bmg-btn-ghost" type="submit">
              {t("waitlist")}
            </button>
          </form>
          <form action={setSignupStatus}>
            <input type="hidden" name="signupId" value={signup.id} />
            <input type="hidden" name="status" value="rejected" />
            <button className="bmg-btn-ghost text-terracotta-deep" type="submit">
              {t("decline")}
            </button>
          </form>
        </div>
      ))}
      {waitlisted.length > 0 ? (
        <details className="mt-8">
          <summary className="cursor-pointer font-display text-xl [&::-webkit-details-marker]:hidden">
            {t("waitlisted")} ({waitlisted.length})
          </summary>
          <div className="mt-3 space-y-2">
            {waitlisted.map(({ signup, person }) => (
              <div className="bmg-card flex flex-wrap items-center justify-between gap-3" key={signup.id}>
                <span>{person?.name}</span>
                <form action={setSignupStatus}>
                  <input type="hidden" name="signupId" value={signup.id} />
                  <input type="hidden" name="status" value="pending" />
                  <button className="bmg-link" type="submit">
                    {t("backToPending")}
                  </button>
                </form>
              </div>
            ))}
          </div>
        </details>
      ) : null}
      {rejected.length > 0 ? (
        <details className="mt-4">
          <summary className="cursor-pointer font-display text-xl [&::-webkit-details-marker]:hidden">
            {t("declined")} ({rejected.length})
          </summary>
          <div className="mt-3 space-y-2">
            {rejected.map(({ signup, person }) => (
              <div className="bmg-card flex flex-wrap items-center justify-between gap-3" key={signup.id}>
                <span>{person?.name}</span>
                <form action={setSignupStatus}>
                  <input type="hidden" name="signupId" value={signup.id} />
                  <input type="hidden" name="status" value="pending" />
                  <button className="bmg-link" type="submit">
                    {t("backToPending")}
                  </button>
                </form>
              </div>
            ))}
          </div>
        </details>
      ) : null}
    </AdminChrome>
  );
}
