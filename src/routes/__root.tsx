import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import type { ReactNode } from "react";
import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { I18nProvider, LANG_COOKIE, normalizeLang, useI18n } from "../lib/i18n";
import type { Language } from "../lib/i18n";

const readLangCookie = createIsomorphicFn()
  .server((): string | undefined => getCookie(LANG_COOKIE))
  .client((): string | undefined => {
    try {
      const cookieMatch = document.cookie.match(
        new RegExp(`(?:^|; )${LANG_COOKIE}=([^;]*)`, "u"),
      );
      return cookieMatch?.[1] === undefined ? undefined : decodeURIComponent(cookieMatch[1]);
    } catch {
      return undefined;
    }
  });

function requestLang(): Language {
  return normalizeLang(readLangCookie());
}
import { AuthProvider } from "../lib/auth";
import { ThemeProvider } from "../lib/theme";

function RoutePendingInner(): React.JSX.Element {
  return (
    <div className="min-h-[50dvh] px-4 py-10" aria-hidden="true">
      <div className="mx-auto w-full max-w-5xl space-y-3">
        <div className="h-10 w-56 rounded-2xl bg-muted animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-3xl bg-muted animate-pulse" />
      </div>
    </div>
  );
}

function NotFoundInner() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t("pageNotFound")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("pageNotFoundDesc")}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("goHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorInner({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const { t } = useI18n();
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">{t("loadFailed")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("loadFailedDesc")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("tryAgain")}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {t("goHome")}
          </a>
        </div>
      </div>
    </div>
  );
}

function NotFoundComponent(): React.JSX.Element {
  return (
    <I18nProvider initialLang={requestLang()}>
      <NotFoundInner />
    </I18nProvider>
  );
}

function ErrorComponent(props: ErrorComponentProps): React.JSX.Element {
  return (
    <I18nProvider initialLang={requestLang()}>
      <ErrorInner {...props} />
    </I18nProvider>
  );
}

function RoutePending(): React.JSX.Element {
  return (
    <I18nProvider initialLang={requestLang()}>
      <RoutePendingInner />
    </I18nProvider>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "MEGA Marketplace — Buy, Sell & Connect in Algeria" },
      {
        name: "description",
        content:
          "MEGA Marketplace is Algeria's classifieds platform across all 69 Wilayas. Post free ads in DZD, chat in real time, and contact sellers via phone or WhatsApp.",
      },
      { property: "og:title", content: "MEGA Marketplace — Buy, Sell & Connect in Algeria" },
      {
        property: "og:description",
        content:
          "Buy and sell cars, real estate, phones, electronics and more across Algeria's 69 Wilayas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  pendingComponent: RoutePending,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const lang = requestLang();
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const lang = requestLang();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <I18nProvider initialLang={lang}>
          <AuthProvider>
            <Outlet />
            <Toaster position="top-center" />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
