import { createFileRoute, Link } from "@tanstack/react-router";
import { UserX } from "lucide-react";
import { Logo } from "@/components/Logo";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/account/deleted")({
  head: () => ({
    meta: [
      { title: "Account deleted — MEGA Marketplace" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountDeletedPage,
});

function AccountDeletedPage(): React.JSX.Element {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-surface-soft flex flex-col">
      <header className="bg-dark-surface text-primary-foreground px-5 py-4">
        <Link to="/" className="inline-block">
          <Logo variant="white" />
        </Link>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md bg-card border border-border rounded-3xl p-8 shadow-card text-center space-y-4">
          <span className="w-14 h-14 mx-auto rounded-full bg-muted text-muted-foreground flex items-center justify-center">
            <UserX size={26} />
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold">{t("accountDeletedTitle")}</h1>
          <p className="text-sm text-muted-foreground">{t("accountDeletedBody")}</p>
          <Link
            to="/"
            className="inline-block px-5 h-11 leading-[2.75rem] rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold"
          >
            {t("accountDeletedHome")}
          </Link>
        </div>
      </main>
    </div>
  );
}
