import { getTranslations } from "next-intl/server";
import { mintAgentKey, revokeKeyAction, saveSeasonSettings } from "@/app/actions";
import { AdminChrome } from "@/components/admin-chrome";
import { getSeason, listAgentKeys, resolveSeasonId, seasonPeople } from "@/lib/queries";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ season?: string; newKey?: string }>;
}) {
  const t = await getTranslations("admin");
  const params = await searchParams;
  const seasonId = resolveSeasonId(params.season);
  if (!seasonId) {
    return <p>No seasons</p>;
  }
  const season = getSeason(seasonId);
  const people = seasonPeople(seasonId);
  const keys = listAgentKeys();
  return (
    <AdminChrome seasonId={seasonId}>
      {params.newKey ? (
        <p className="mb-4 break-all rounded bg-amber-50 p-3">
          {t("keyOnce")}: <code>{params.newKey}</code>
        </p>
      ) : null}
      <form action={saveSeasonSettings} className="mb-8 max-w-lg space-y-3 rounded bg-white p-4">
        <input type="hidden" name="seasonId" value={seasonId} />
        <h2 className="font-semibold">{t("formIds")}</h2>
        <label className="block text-sm">
          Form ID
          <input
            className="mt-1 w-full rounded border p-2"
            defaultValue={season?.googleFormId ?? ""}
            name="googleFormId"
          />
        </label>
        <label className="block text-sm">
          Sheet ID
          <input
            className="mt-1 w-full rounded border p-2"
            defaultValue={season?.googleResponseSheetId ?? ""}
            name="googleResponseSheetId"
          />
        </label>
        <h2 className="font-semibold">{t("seasonAdmins")}</h2>
        {people.map((person) => (
          <label className="block text-sm" key={person.id}>
            <input
              className="me-2"
              defaultChecked={person.seasonAdmin}
              name="seasonAdmin"
              type="checkbox"
              value={person.id}
            />
            {person.name}
          </label>
        ))}
        <button className="rounded bg-terracotta px-3 py-2 text-white" type="submit">
          {t("save")}
        </button>
      </form>
      <section className="max-w-lg rounded bg-white p-4">
        <h2 className="mb-2 font-semibold">{t("agentKeys")}</h2>
        <form action={mintAgentKey} className="mb-4 flex gap-2">
          <input className="flex-1 rounded border p-2" name="name" placeholder="name" />
          <button className="rounded bg-ink px-3 py-2 text-white" type="submit">
            {t("createKey")}
          </button>
        </form>
        <ul>
          {keys.map((key) => (
            <li className="mb-2 flex items-center justify-between text-sm" key={key.id}>
              <span>
                {key.name} · {key.prefix}… {key.revokedAt ? "(revoked)" : ""}
              </span>
              {!key.revokedAt ? (
                <form action={revokeKeyAction}>
                  <input type="hidden" name="id" value={key.id} />
                  <button className="underline" type="submit">
                    {t("revoke")}
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </AdminChrome>
  );
}
