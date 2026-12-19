import { useState } from "react";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Bell, LayoutDashboard, Menu } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useMyAccount } from "@/lib/account-type";
import type { AccountType } from "@/lib/account-type";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";
import { MobileDrawer, Sidebar } from "./Sidebar";

export type DashboardRequirement = AccountType;

function matchesRequirement(
  accountType: AccountType,
  requires: DashboardRequirement | undefined,
): boolean {
  if (requires === undefined) {
    return true;
  }
  return accountType === requires;
}

export function DashboardShell({
  children,
  requires,
  wide = false,
}: {
  children: ReactNode;
  requires?: DashboardRequirement;
  wide?: boolean;
}): React.JSX.Element {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { profile, unreadNotifications } = useAuth();
  const { t } = useI18n();
  const { accountType, isLoading } = useMyAccount();

  const allowed = accountType !== null && matchesRequirement(accountType, requires);

  const initials = (profile?.name ?? "U").slice(0, 2).toUpperCase();
  const hasAvatar = profile?.avatar !== null && profile?.avatar !== undefined;

  let body: ReactNode = children;
  if (isLoading) {
    body = (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />
        ))}
      </div>
    );
  } else if (!allowed) {
    body = (
      <div className="space-y-2 rounded-3xl border border-border bg-card p-8 text-center shadow-card">
        <h1 className="text-xl font-extrabold">{t("bizSectionUnavailable")}</h1>
        <p className="text-sm text-muted-foreground">{t("bizSectionUnavailableHint")}</p>
        <Link
          to="/dashboard"
          className="mt-2 inline-flex items-center gap-2 rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          <LayoutDashboard size={16} /> {t("overview")}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-card">
      <div className="flex min-h-screen w-full">
        <Sidebar stickyClass="lg:top-0 lg:h-screen" showHome />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-3 lg:hidden">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(true);
                }}
                aria-label={t("openMenu")}
                className="inline-flex size-10 items-center justify-center rounded-xl text-foreground/80 transition-colors hover:bg-muted"
              >
                <Menu size={22} />
              </button>
              <Link
                to="/"
                aria-label={t("home")}
                title={t("home")}
                className="inline-flex size-10 items-center justify-center rounded-xl text-foreground/75 transition-colors hover:bg-muted hover:text-brand-pink"
              >
                <ArrowLeft size={20} className="rtl:rotate-180" />
              </Link>
            </div>
            <Link to="/">
              <Logo />
            </Link>
            <div className="flex items-center gap-1.5">
              <Link
                to="/notifications"
                aria-label={t("notifications")}
                className="relative inline-flex size-10 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-muted"
              >
                <Bell size={20} />
                {unreadNotifications > 0 && (
                  <span className="absolute top-1.5 end-1.5 size-2 rounded-full bg-status-error ring-2 ring-card" />
                )}
              </Link>
              <div
                title={profile?.name ?? ""}
                className="flex size-9 items-center justify-center overflow-hidden rounded-full bg-brand-gradient text-[11px] font-bold text-primary-foreground"
              >
                {hasAvatar ? (
                  <img
                    loading="lazy"
                    decoding="async"
                    src={profile.avatar ?? ""}
                    alt={profile.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
            </div>
          </header>

          <div
            className={cn(
              "w-full min-w-0 flex-1 p-4 sm:p-6 lg:p-8",
              wide ? "max-w-none" : "mx-auto max-w-6xl",
            )}
          >
            {body}
          </div>
        </div>
      </div>

      <MobileDrawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false);
        }}
        showHome
      />
    </div>
  );
}
