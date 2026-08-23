import { getTranslations } from "next-intl/server";
import { lockPoll, revealDinner } from "@/app/actions";
import { AdminChrome } from "@/components/admin-chrome";
import {
  ballotsForDinner,
  dinnersForGroup,
  getGroup,
  getSeason,
  groupAdmins,
  groupMembers,
  hostNames,
  mediaForDinner,
  missingBallotPeople,
  pollForGroup,
  scoresForDinner,
  scoresForGroup,
} from "@/lib/queries";

export default async function GroupOpsPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getTranslations("admin");
  const { id } = await params;
  const group = getGroup(id);
  if (!group) {
    return <p>Not found</p>;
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
    .map((p) => `${p.name}: ${p.diet || "—"}`)
    .join("\n");
  return (
    <AdminChrome seasonId={group.seasonId}>
      <h1 className="mb-1 text-2xl">
        {season?.city} · {t("groups")} {group.displayNumber}
      </h1>
      <p className="mb-4 text-sm">
        {t("groupAdmin")}: {admins.map((a) => a.person?.name).join(", ")}
      </p>
      <section className="mb-6">
        <h2 className="mb-2 font-semibold">{t("pasteKit")}</h2>
        <pre className="whitespace-pre-wrap rounded bg-white p-3 text-sm">{paste}</pre>
      </section>
      {poll ? (
        <section className="mb-6 rounded bg-white p-3">
          <h2 className="mb-2 font-semibold">Poll {poll.poll.lockedAt ? "(locked)" : ""}</h2>
          {poll.options.map((opt) => (
            <form action={lockPoll} className="mb-2 flex gap-2" key={opt.id}>
              <input type="hidden" name="groupId" value={id} />
              <input type="hidden" name="optionId" value={opt.id} />
              <input type="hidden" name="dinnerId" value={poll.poll.dinnerId ?? dinners[0]?.id ?? ""} />
              <span>{opt.startsAt}</span>
              {!poll.poll.lockedAt ? (
                <button className="underline" type="submit">
                  Lock
                </button>
              ) : null}
            </form>
          ))}
        </section>
      ) : null}
      <ul className="space-y-4">
        {dinners.map((dinner) => {
          const missing = missingBallotPeople(dinner.id);
          const menu = mediaForDinner(dinner.id).filter((m) => m.kind === "menu");
          const photos = mediaForDinner(dinner.id).filter((m) => m.kind === "photo");
          const ballotCount = ballotsForDinner(dinner.id).length;
          const scores = dinner.scoresRevealedAt ? scoresForDinner(dinner.id) : [];
          return (
            <li className="rounded bg-white p-4" key={dinner.id}>
              <div className="font-medium">{hostNames(dinner.hostUnitId)}</div>
              <div className="text-sm">{dinner.address}</div>
              <div className="text-sm">{dinner.startsAt ?? "—"}</div>
              <div className="mt-2 flex flex-wrap gap-2 text-sm">
                <Pill ok={Boolean(dinner.startsAt)} ready={t("ready")} missing={t("missing")} label="time" />
                <Pill ok={menu.length > 0} ready={t("ready")} missing={t("missing")} label="menu" />
                <Pill ok={Boolean(dinner.accessNotes)} ready={t("ready")} missing={t("missing")} label="access" />
              </div>
              <p className="mt-2 text-sm">
                {t("ballots")}: {missing.map((p) => p.name).join(", ") || "0"} ({ballotCount} in)
              </p>
              <p className="text-sm">
                {t("photos")}: {photos.length} · calendar: {dinner.googleCalendarEventId ?? "—"}
              </p>
              {dinner.scoresRevealedAt ? (
                <p className="mt-2">
                  {t("revealed")}: {scores[0]?.headline.toFixed(2)}
                </p>
              ) : (
                <form action={revealDinner}>
                  <input type="hidden" name="dinnerId" value={dinner.id} />
                  <input type="hidden" name="groupId" value={id} />
                  <button className="mt-2 rounded bg-terracotta px-3 py-1 text-white" type="submit">
                    {t("reveal")}
                  </button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
      {ranked.length > 0 ? (
        <section className="mt-8">
          <h2 className="mb-2 font-semibold">Standings</h2>
          <ol className="list-decimal ps-5">
            {ranked.map((row) => (
              <li key={row.hostUnitId}>
                {hostNames(row.hostUnitId)} · {row.headline.toFixed(2)}
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </AdminChrome>
  );
}

function Pill({
  ok,
  ready,
  missing,
  label,
}: {
  ok: boolean;
  ready: string;
  missing: string;
  label: string;
}) {
  return (
    <span className={`rounded-full px-2 py-0.5 ${ok ? "bg-green-100" : "bg-amber-100"}`}>
      {label}: {ok ? ready : missing}
    </span>
  );
}
