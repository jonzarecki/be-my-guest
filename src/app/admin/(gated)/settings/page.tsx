import { getLocale, getTranslations } from "next-intl/server";
import { backupNowAction, mintAgentKey, restoreBackupAction, revokeKeyAction, saveSeasonSettings } from "@/app/actions";
import { AdminChrome } from "@/components/admin-chrome";
import { READ_SCOPES, WRITE_SCOPES, type AgentScope } from "@/lib/agent-auth";
import { isBackupStorageConfigured, listBackups } from "@/lib/backup";
import { getSeason, listAgentKeys, resolveSeasonId, seasonPeople } from "@/lib/queries";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ season?: string; newKey?: string; restored?: string; restoreError?: string }>;
}) {
  const t = await getTranslations("admin");
  const locale = await getLocale();
  const params = await searchParams;
  const seasonId = resolveSeasonId(params.season, locale);
  if (!seasonId) {
    return <p className="p-6">{t("noSeasons")}</p>;
  }
  const season = getSeason(seasonId);
  const people = seasonPeople(seasonId);
  const keys = listAgentKeys();
  const backups = listBackups();
  const scopeLabel = (scope: AgentScope): string => t(`scopeLabels.${scope}`);
  return (
    <AdminChrome seasonId={seasonId}>
      {params.newKey ? (
        <p className="mb-4 break-all rounded-2xl border border-terracotta/30 bg-terracotta/10 p-4 text-sm">
          {t("keyOnce")}: <code className="font-medium">{params.newKey}</code>
        </p>
      ) : null}
      <form action={saveSeasonSettings} className="bmg-card mb-8 max-w-lg space-y-4">
        <input type="hidden" name="seasonId" value={seasonId} />
        <h2 className="font-display text-xl">{t("formIds")}</h2>
        <label className="bmg-label">
          {t("formId")}
          <input className="bmg-input" defaultValue={season?.googleFormId ?? ""} name="googleFormId" />
        </label>
        <label className="bmg-label">
          {t("sheetId")}
          <input className="bmg-input" defaultValue={season?.googleResponseSheetId ?? ""} name="googleResponseSheetId" />
        </label>
        <h2 className="font-display text-xl">{t("seasonAdmins")}</h2>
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
        <button className="bmg-btn" type="submit">
          {t("save")}
        </button>
      </form>
      <section className="bmg-card max-w-lg">
        <h2 className="mb-3 font-display text-xl">{t("agentKeys")}</h2>
        <form action={mintAgentKey} className="mb-4 space-y-3">
          <input className="bmg-input mt-0" name="name" placeholder={t("keyName")} />
          <div className="rounded-xl border border-ink/10 bg-[#fbf7f1] p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">{t("scopesReadLabel")}</p>
            <div className="mb-3 flex flex-wrap gap-3">
              {READ_SCOPES.map((scope) => (
                <label className="flex items-center gap-1.5 text-sm" key={scope}>
                  <input defaultChecked name="scopes" type="checkbox" value={scope} />
                  {scopeLabel(scope)}
                </label>
              ))}
            </div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/50">{t("scopesWriteLabel")}</p>
            <div className="flex flex-wrap gap-3">
              {WRITE_SCOPES.map((scope) => (
                <label className="flex items-center gap-1.5 text-sm" key={scope}>
                  <input name="scopes" type="checkbox" value={scope} />
                  {scopeLabel(scope)}
                </label>
              ))}
            </div>
          </div>
          <button className="bmg-btn-ink" type="submit">
            {t("createKey")}
          </button>
        </form>
        <ul>
          {keys.map((key) => (
            <li className="mb-3 border-b border-ink/10 pb-3 text-sm last:border-0 last:pb-0" key={key.id}>
              <div className="flex items-center justify-between">
                <span>
                  {key.name} · {key.prefix}… {key.revokedAt ? `(${t("revoked")})` : ""}
                </span>
                {!key.revokedAt ? (
                  <form action={revokeKeyAction}>
                    <input type="hidden" name="id" value={key.id} />
                    <button className="text-terracotta" type="submit">
                      {t("revoke")}
                    </button>
                  </form>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-ink/45">
                {key.scopes
                  .split(",")
                  .filter(Boolean)
                  .map((scope) => scopeLabel(scope as AgentScope))
                  .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
      </section>
      <section className="bmg-card mt-8 max-w-lg">
        <h2 className="mb-3 font-display text-xl">{t("backupsTitle")}</h2>
        {params.restored ? (
          <p className="mb-3 rounded-xl bg-olive/15 px-3 py-2 text-sm text-olive-deep">{t("restoredOk")}</p>
        ) : null}
        {params.restoreError ? (
          <p className="mb-3 rounded-xl bg-terracotta/10 px-3 py-2 text-sm text-terracotta-deep">
            {t("restoreFailed", { error: params.restoreError })}
          </p>
        ) : null}
        {!isBackupStorageConfigured() ? (
          <p className="mb-3 text-xs text-ink/50">{t("backupStorageWarning")}</p>
        ) : null}
        <form action={backupNowAction} className="mb-4">
          <input type="hidden" name="seasonId" value={seasonId} />
          <button className="bmg-btn-ink" type="submit">
            {t("backupNow")}
          </button>
        </form>
        {backups.length === 0 ? (
          <p className="text-sm text-ink/50">{t("noBackupsYet")}</p>
        ) : (
          <ul>
            {backups.map((backup) => (
              <li className="mb-2 flex items-center justify-between border-b border-ink/10 pb-2 text-sm last:border-0" key={backup.id}>
                <span>
                  {backup.reason} · {(backup.sizeBytes / 1024).toFixed(0)} KB ·{" "}
                  {new Date(backup.createdAt).toLocaleString(locale === "he" ? "he-IL" : "en-US")}
                </span>
                <form action={restoreBackupAction}>
                  <input type="hidden" name="seasonId" value={seasonId} />
                  <input type="hidden" name="backupId" value={backup.id} />
                  <button className="text-terracotta" title={t("restoreConfirm")} type="submit">
                    {t("restoreBackup")}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AdminChrome>
  );
}
