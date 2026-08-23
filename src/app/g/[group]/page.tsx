import { getLocale, getTranslations } from "next-intl/server";
import { uploadPhoto, votePoll } from "@/app/actions";
import { LanguageSwitcher } from "@/components/language-switcher";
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
import { formatInZone } from "@/lib/time";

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
    return <main className="p-6">Unauthorized</main>;
  }
  const group = getGroup(groupId);
  if (!group) {
    return <main className="p-6">Not found</main>;
  }
  const season = getSeason(group.seasonId);
  const dinners = dinnersForGroup(groupId);
  const next = dinners.find((d) => d.status === "scheduled") ?? dinners[0];
  const poll = pollForGroup(groupId);
  const diets = dietRows(groupId);
  const tz = season?.timezone ?? "UTC";
  return (
    <main className="mx-auto max-w-md p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl text-terracotta">{t("brand")}</h1>
        <LanguageSwitcher back={`/g/${groupId}?t=${token}`} locale={locale} />
      </div>
      {next ? (
        <section className="mb-6 rounded-xl bg-white p-4 shadow-sm">
          <h2 className="mb-2 font-semibold">{t("guest.dayOf")}</h2>
          <p>
            {t("guest.host")}: {hostNames(next.hostUnitId)}
          </p>
          <p>{next.address}</p>
          <p>
            {t("guest.time")}: {next.startsAt ? formatInZone(next.startsAt, tz, locale) : "—"}
          </p>
          <p>
            {t("guest.access")}: {next.accessNotes ?? "—"}
          </p>
          {next.googleCalendarEventId ? <p className="mt-2 text-sm">{t("guest.invitePending")}</p> : null}
          {mediaForDinner(next.id)
            .filter((m) => m.kind === "menu")
            .map((m) => (
              <p key={m.id}>
                <a className="text-terracotta underline" href={m.storageKey}>
                  {t("guest.menu")}
                </a>
              </p>
            ))}
          {(() => {
            const rateTok = findToken(tok.personId, "rate_dinner", next.id);
            return rateTok ? (
              <p className="mt-3">
                <a className="underline" href={`/rate/${next.id}?t=${rateTok.secret}`}>
                  {t("guest.score")}
                </a>
              </p>
            ) : null;
          })()}
        </section>
      ) : null}
      <section className="mb-6">
        <h2 className="mb-2 font-semibold">{t("guest.dietList")}</h2>
        <ul className="space-y-1">
          {diets.map((row) => (
            <li key={row.name}>
              <strong>{row.name}</strong>: {row.diet || "—"}
            </li>
          ))}
        </ul>
      </section>
      {poll && !poll.poll.lockedAt ? (
        <section className="mb-6">
          <h2 className="mb-2 font-semibold">{t("guest.poll")}</h2>
          {poll.options.map((opt) => (
            <form action={votePoll} className="mb-3 rounded bg-white p-3" key={opt.id}>
              <input type="hidden" name="t" value={token} />
              <input type="hidden" name="groupId" value={groupId} />
              <input type="hidden" name="optionId" value={opt.id} />
              <div className="mb-2">{formatInZone(opt.startsAt, tz, locale)}</div>
              <div className="flex flex-wrap gap-2">
                <button className="rounded border px-2 py-1" name="choice" type="submit" value="can_host">
                  {t("guest.canHost")}
                </button>
                <button className="rounded border px-2 py-1" name="choice" type="submit" value="attend_only">
                  {t("guest.attendOnly")}
                </button>
                <button className="rounded border px-2 py-1" name="choice" type="submit" value="cannot">
                  {t("guest.cannot")}
                </button>
              </div>
            </form>
          ))}
        </section>
      ) : null}
      {poll?.poll.lockedAt ? <p>{t("poll.locked")}</p> : null}
      {next ? (
        <section>
          <h2 className="mb-2 font-semibold">{t("guest.gallery")}</h2>
          <div className="flex flex-wrap gap-2">
            {mediaForDinner(next.id)
              .filter((m) => m.kind === "photo")
              .map((m) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img alt="" className="h-24 w-24 object-cover" key={m.id} src={m.storageKey} />
              ))}
          </div>
          <form action={uploadPhoto} className="mt-3" encType="multipart/form-data">
            <input type="hidden" name="t" value={token} />
            <input type="hidden" name="groupId" value={groupId} />
            <input type="hidden" name="dinnerId" value={next.id} />
            <input name="photo" type="file" />
            <button className="ms-2 underline" type="submit">
              Upload
            </button>
          </form>
        </section>
      ) : null}
    </main>
  );
}
