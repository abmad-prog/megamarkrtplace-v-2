import { Link, useRouterState } from "@tanstack/react-router";
import { Heart, Home, MessageCircle, Plus, User } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Bottom navigation link classes.
 * @param active Whether the link is the current page.
 * @returns The class names for the link.
 */
function linkClass(active: boolean): string {
  return cn(
    "flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors",
    active ? "text-brand-pink" : "text-muted-foreground hover:text-foreground",
  );
}

/**
 * Fixed bottom navigation for mobile screens.
 * @returns The bottom navigation element.
 */
export function MobileBottomNav(): React.JSX.Element {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { userId, unreadMessages } = useAuth();
  const { t } = useI18n();

  const sellTo = userId === null ? "/login" : "/dashboard/create";
  const profileTo = userId === null ? "/login" : "/profile";

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_oklch(0.2_0.02_265/0.08)] backdrop-blur md:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-end px-2">
        <Link to="/" className={cn(linkClass(pathname === "/"), "h-full")}>
          <Home size={21} />
          <span>{t("home")}</span>
        </Link>
        <Link to="/favorites" className={cn(linkClass(pathname.startsWith("/favorites")), "h-full")}>
          <Heart size={21} />
          <span>{t("favorites")}</span>
        </Link>
        <div className="relative flex h-full items-center justify-center">
          <Link
            to={sellTo}
            aria-label={t("sellNow")}
            className="absolute -top-5 flex size-14 items-center justify-center rounded-full bg-brand-gradient text-primary-foreground shadow-card-hover ring-4 ring-card transition-transform duration-200 hover:scale-105"
          >
            <Plus size={26} strokeWidth={2.5} />
          </Link>
          <span className="mt-auto pb-1.5 text-[9px] font-bold text-brand-pink uppercase">
            {t("sellNow")}
          </span>
        </div>
        <Link
          to="/messages"
          className={cn(linkClass(pathname.startsWith("/messages")), "relative h-full")}
        >
          <span className="relative">
            <MessageCircle size={21} />
            {unreadMessages > 0 && (
              <span className="absolute -top-1 -end-1 size-2 rounded-full bg-brand-pink ring-2 ring-card" />
            )}
          </span>
          <span>{t("messages")}</span>
        </Link>
        <Link to={profileTo} className={cn(linkClass(pathname.startsWith("/profile")), "h-full")}>
          <User size={21} />
          <span>{t("profile")}</span>
        </Link>
      </div>
    </nav>
  );
}
