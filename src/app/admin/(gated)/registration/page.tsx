import { getLocale, getTranslations } from "next-intl/server";
import { syncRegistration } from "@/app/actions";
import { AdminChrome } from "@/components/admin-chrome";
import { resolveSeasonId, signupsForSeason } from "@/lib/queries";

export default async function RegistrationPage({
  searchParams,
}: {
  searchParams: Promise<{ season?: string; synced?: string }>;
}) {
  const t = await getTranslations("admin");
  const locale = await getLocale();
  const params = await searchParams;
  const seasonId = resolveSeasonId(params.season, locale);
  if (!seasonId) {
    return <p className="p-6">{t("noSeasons")}</p>;
  }
  const rows = signupsForSeason(seasonId);
  return (
    <AdminChrome seasonId={seasonId}>
      {params.synced ? <p className="mb-4 rounded-xl bg-olive/15 px-4 py-2 text-sm text-olive-deep">{t("synced")}</p> : null}
      <form action={syncRegistration} className="mb-4">
        <input type="hidden" name="seasonId" value={seasonId} />
        <button className="bmg-btn" type="submit">
          {t("syncSheet")}
        </button>
      </form>
      {process.env.GOOGLE_SHEETS_SA_JSON ? null : (
        <p className="mb-4 text-sm text-ink/50">{t("noGoogle")}</p>
      )}
      <div className="bmg-table-wrap">
        <table className="bmg-table min-w-0">
          <thead>
            <tr className="text-start">
              <th>{t("name")}</th>
              <th>{t("address")}</th>
              <th>{t("diet")}</th>
              <th>{t("whoIKnow")}</th>
              <th>{t("hostNotes")}</th>
              <th>{t("status")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ signup, person }) => (
              <tr key={signup.id}>
                <td className="font-medium">{person?.name}</td>
                <td>{person?.address}</td>
                <td>{person?.diet}</td>
                <td className="text-ink/60">{signup.whoIKnow || "—"}</td>
                <td className="text-ink/60">{signup.notes || "—"}</td>
                <td>
                  <span className={`bmg-pill ${signup.status === "pending" ? "bmg-pill-missing" : signup.status === "grouped" ? "bmg-pill-ok" : "bmg-pill-alert"}`}>
                    {t(`signupStatus.${signup.status}`)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminChrome>
  );
}
