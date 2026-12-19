import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { en } from "./i18n/en";

export type Language = "en" | "fr" | "ar";

type Dict = { readonly [K in keyof typeof en]: string };

export type TranslationKey = keyof Dict;

export type TranslationVars = Record<string, string | number>;

// Only the active language is downloaded. English is the fallback and is
// bundled, so a slow or failed load still shows text instead of blank keys.
const loaders: Record<Language, () => Promise<Dict>> = {
  en: async () => (await import("./i18n/en")).en,
  fr: async () => (await import("./i18n/fr")).fr,
  ar: async () => (await import("./i18n/ar")).ar,
};

interface I18nContextValue {
  lang: Language;
  isRtl: boolean;
  setLang: (next: Language) => void;
  t: (key: TranslationKey, vars?: TranslationVars) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const LANG_STORAGE_KEY = "mega_marketplace_lang";
export const LANG_COOKIE = "mega_lang";

export function normalizeLang(value: string | undefined): Language {
  if (value === "fr" || value === "en") {
    return value;
  }
  // Arabic is the default language, and the default direction is RTL.
  return "ar";
}

function readStoredLang(): Language | null {
  if (typeof window === "undefined") {
    return null;
  }
  const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
  if (saved === "en" || saved === "fr" || saved === "ar") {
    return saved;
  }
  return null;
}

function interpolate(template: string, vars?: TranslationVars): string {
  if (vars === undefined) {
    return template;
  }
  return template.replaceAll(/\{\w+\}/gu, (match) => {
    const name = match.slice(1, -1);
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

export function followersCountLabel(
  count: number,
  t: (key: TranslationKey, vars?: TranslationVars) => string,
): string {
  if (count === 1) {
    return `${count} ${t("followersOne")}`;
  }
  if (count === 2) {
    return `${count} ${t("followersTwo")}`;
  }
  if (count >= 3 && count <= 10) {
    return `${count} ${t("followersFew")}`;
  }
  return `${count} ${t("followersMany")}`;
}

export function I18nProvider({
  children,
  initialLang = "en",
}: {
  children: ReactNode;
  initialLang?: Language;
}): React.JSX.Element {
  // The first render must match the server, so it uses initialLang only.
  // The stored choice is applied after mount, in the effect below.
  const [lang, setLangState] = useState<Language>(initialLang);
  const [dicts, setDicts] = useState<Partial<Record<Language, Dict>>>({ en });
  const loadingRef = useRef<ReadonlySet<Language>>(new Set());
  const storedSyncedRef = useRef(false);

  useEffect(() => {
    if (storedSyncedRef.current) {
      return;
    }
    storedSyncedRef.current = true;
    const stored = readStoredLang();
    if (stored !== null && stored !== lang) {
      setLangState(stored);
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => {
    if (dicts[lang] !== undefined || loadingRef.current.has(lang)) {
      return () => {};
    }
    let cancelled = false;
    loadingRef.current = new Set([...loadingRef.current, lang]);
    void loaders[lang]()
      .then((loaded) => {
        if (cancelled) {
          return loaded;
        }
        setDicts((prev) => ({ ...prev, [lang]: loaded }));
        return loaded;
      })
      .catch(() => {
        // Keep the English fallback. The next language switch tries again.
      })
      .finally(() => {
        const next = new Set(loadingRef.current);
        next.delete(lang);
        loadingRef.current = next;
      });
    return () => {
      cancelled = true;
    };
  }, [dicts, lang]);

  function setLang(next: Language): void {
    setLangState(next);
    window.localStorage.setItem(LANG_STORAGE_KEY, next);
    document.cookie = `${LANG_COOKIE}=${next};path=/;max-age=31536000;SameSite=Lax`;
  }

  function t(key: TranslationKey, vars?: TranslationVars): string {
    const active = dicts[lang];
    const template = active?.[key] ?? en[key];
    return interpolate(template, vars);
  }

  return (
    <I18nContext.Provider value={{ lang, isRtl: lang === "ar", setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (ctx === null) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}
