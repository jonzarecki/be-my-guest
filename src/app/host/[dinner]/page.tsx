import { getLocale, getTranslations } from "next-intl/server";
import { saveHostDinner } from "@/app/actions";
import { LanguageSwitcher } from "@/components/language-switcher";
import {
  dietRows,
  getDinner,
  getGroup,
  getSeason,
  mediaForDinner,
  requireToken,
} from "@/lib/queries";

export default async function HostPage({
  params,
  searchParams,
}: {
  params: Promise<{ dinner: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const t = await getTranslations();
  const locale = await getLocale();
  const { dinner: dinnerId } = await params;
  const { t: token } = await searchParams;
  const tok = requireToken(token, "host_dinner", dinnerId);
  if (!tok) {
    return <main className="p-6">Unauthorized</main>;
  }
  const dinner = getDinner(dinnerId);
  if (!dinner) {
    return <main className="p-6">Not found</main>;
  }
  const group = getGroup(dinner.groupId);
  const season = group ? getSeason(group.seasonId) : undefined;
  const menus = mediaForDinner(dinnerId).filter((m) => m.kind === "menu");
  const diets = dietRows(dinner.groupId);
  return (
    <main className="mx-auto max-w-md p-4">
      <div className="mb-4 flex justify-between">
        <h1 className="text-2xl text-terracotta">{t("host.title")}</h1>
        <LanguageSwitcher back={`/host/${dinnerId}?t=${token}`} locale={locale} />
      </div>
      <p className="mb-1 text-sm opacity-70">{t("host.addressReadonly")}</p>
      <p className="mb-4">{dinner.address}</p>
      <form action={saveHostDinner} className="space-y-3" encType="multipart/form-data">
        <input type="hidden" name="dinnerId" value={dinnerId} />
        <input type="hidden" name="t" value={token} />
        <label className="block">
          {t("host.setTime")}
          <input
            className="mt-1 w-full rounded border p-2"
            defaultValue={dinner.startsAt?.slice(0, 16) ?? ""}
            name="startsAt"
            type="datetime-local"
          />
        </label>
        <label className="block">
          {t("host.accessNotes")}
          <textarea className="mt-1 w-full rounded border p-2" defaultValue={dinner.accessNotes ?? ""} name="accessNotes" />
        </label>
        <label className="block">
          {t("host.attachMenu")}
          <input className="mt-1" name="menu" type="file" />
        </label>
        <div className="flex gap-2 text-sm">
          <Pill ok={Boolean(dinner.startsAt)} label="time" />
          <Pill ok={menus.length > 0} label="menu" />
          <Pill ok={Boolean(dinner.accessNotes)} label="access" />
        </div>
        <button className="rounded bg-terracotta px-4 py-2 text-white" type="submit">
          {t("host.save")}
        </button>
      </form>
      <section className="mt-8">
        <h2 className="mb-2 font-semibold">{t("guest.dietList")}</h2>
        <ul>
          {diets.map((row) => (
            <li key={row.name}>
              {row.name}: {row.diet || "—"}
            </li>
          ))}
        </ul>
      </section>
      <p className="mt-4 text-xs opacity-50">{season?.timezone}</p>
    </main>
  );
}

function Pill({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-sm ${ok ? "bg-green-100" : "bg-amber-100"}`}>
      {label}
    </span>
  );
}
