import { getTranslations } from "next-intl/server";
import { syncRegistration } from "@/app/actions";
import { AdminChrome } from "@/components/admin-chrome";
import { resolveSeasonId, signupsForSeason } from "@/lib/queries";

export default async function RegistrationPage({
  searchParams,
}: {
  searchParams: Promise<{ season?: string; synced?: string }>;
}) {
  const t = await getTranslations("admin");
  const params = await searchParams;
  const seasonId = resolveSeasonId(params.season);
  if (!seasonId) {
    return <p>No seasons</p>;
  }
  const rows = signupsForSeason(seasonId);
  return (
    <AdminChrome seasonId={seasonId}>
      {params.synced ? <p className="mb-3 text-green-800">{t("synced")}</p> : null}
      <form action={syncRegistration} className="mb-4">
        <input type="hidden" name="seasonId" value={seasonId} />
        <button className="rounded bg-terracotta px-3 py-2 text-white" type="submit">
          {t("syncSheet")}
        </button>
      </form>
      <p className="mb-4 text-sm opacity-70">{t("noGoogle")}</p>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-start">
            <th className="p-2">Name</th>
            <th className="p-2">{t("address")}</th>
            <th className="p-2">{t("diet")}</th>
            <th className="p-2">{t("status")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ signup, person }) => (
            <tr key={signup.id} className="border-b">
              <td className="p-2">{person?.name}</td>
              <td className="p-2">{person?.address}</td>
              <td className="p-2">{person?.diet}</td>
              <td className="p-2">{signup.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminChrome>
  );
}
