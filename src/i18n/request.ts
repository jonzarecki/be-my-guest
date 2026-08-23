import { getRequestConfig } from "next-intl/server";
import { cookies } from "next/headers";
import { defaultLocale, isLocale, type Locale } from "./config";

export default getRequestConfig(async () => {
  const raw = (await cookies()).get("BMG_LOCALE")?.value;
  const locale: Locale = isLocale(raw) ? raw : defaultLocale;
  return {
    locale,
    timeZone: "UTC",
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
