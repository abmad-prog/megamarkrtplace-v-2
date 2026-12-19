import { useEffect, useState } from "react";
import { relativeDate } from "@/lib/dates";
import type { Language } from "@/lib/i18n";

/**
 * Keep a "last seen" text fresh, so the counter moves without a reload.
 * @param value Timestamp in ISO form, or null.
 * @param lang Current interface language.
 * @returns The relative time text, or null when there is no timestamp.
 */
export function useRelativeTime(value: string | null, lang: Language): string | null {
  const [text, setText] = useState<string | null>(null);

  useEffect(() => {
    if (value === null) {
      setText(null);
      return () => {};
    }
    const update = (): void => {
      setText(relativeDate(value, lang));
    };
    update();
    const timer = window.setInterval(update, 30_000);
    return () => {
      window.clearInterval(timer);
    };
  }, [value, lang]);

  return text;
}
