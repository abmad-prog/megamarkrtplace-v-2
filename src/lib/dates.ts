import { format, formatDistanceToNow } from "date-fns";
import type { Locale } from "date-fns";
import { ar, enUS, fr } from "date-fns/locale";
import type { Language } from "@/lib/i18n";

export function dateLocale(lang: Language): Locale {
  if (lang === "ar") {
    return ar;
  }
  if (lang === "fr") {
    return fr;
  }
  return enUS;
}

export function relativeDate(value: string, lang: Language): string {
  return formatDistanceToNow(new Date(value), { addSuffix: true, locale: dateLocale(lang) });
}

export function formatJoinDate(value: string, lang: Language): string {
  return format(new Date(value), "d MMM yyyy", { locale: dateLocale(lang) });
}

export function formatDateTime(value: string, pattern: string, lang: Language): string {
  return format(new Date(value), pattern, { locale: dateLocale(lang) });
}
