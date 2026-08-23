import { setLocale } from "@/app/actions";

export function LanguageSwitcher({ locale, back }: { locale: string; back: string }) {
  return (
    <form action={setLocale} className="flex gap-2 text-sm">
      <input type="hidden" name="back" value={back} />
      <button
        className={locale === "he" ? "font-bold text-terracotta" : "underline"}
        name="locale"
        type="submit"
        value="he"
      >
        עב
      </button>
      <button
        className={locale === "en" ? "font-bold text-terracotta" : "underline"}
        name="locale"
        type="submit"
        value="en"
      >
        EN
      </button>
    </form>
  );
}
