import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Globe,
  Heart,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MessageCircle,
  Moon,
  Package,
  Settings,
  Shield,
  ShoppingBag,
  Sun,
  Truck,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { Language, TranslationKey } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

type IconType = typeof LayoutDashboard;

type PrimaryRoute =
  | "/dashboard"
  | "/messages"
  | "/favorites"
  | "/notifications"
  | "/profile"
  | "/settings";

type SecondaryRoute =
  | "/dashboard/ads"
  | "/dashboard/orders"
  | "/dashboard/delivery"
  | "/orders"
  | "/dashboard/analytics";

interface NavItem {
  to: PrimaryRoute;
  labelKey: TranslationKey;
  icon: IconType;
  exact?: boolean;
  badge?: "messages" | "notifications";
}

interface SecondaryLink {
  to: SecondaryRoute;
  labelKey: TranslationKey;
  icon: IconType;
}

const PRIMARY_LINKS: ReadonlyArray<NavItem> = [
  { to: "/dashboard", labelKey: "overview", icon: LayoutDashboard, exact: true },
  { to: "/messages", labelKey: "messages", icon: MessageCircle, badge: "messages" },
  { to: "/favorites", labelKey: "favorites", icon: Heart },
  { to: "/notifications", labelKey: "notifications", icon: Bell, badge: "notifications" },
  { to: "/profile", labelKey: "profile", icon: User },
  { to: "/settings", labelKey: "settings", icon: Settings },
];

const SECONDARY_LINKS: ReadonlyArray<SecondaryLink> = [
  { to: "/dashboard/ads", labelKey: "myAds", icon: ListChecks },
  { to: "/dashboard/orders", labelKey: "navOrderTracking", icon: Package },
  { to: "/dashboard/delivery", labelKey: "navDelivery", icon: Truck },
  { to: "/orders", labelKey: "navMyOrders", icon: ShoppingBag },
  { to: "/dashboard/analytics", labelKey: "analytics", icon: BarChart3 },
];

const LANGUAGES: ReadonlyArray<{ code: Language; label: string }> = [
  { code: "en", label: "EN" },
  { code: "fr", label: "FR" },
  { code: "ar", label: "عر" },
];

const SIDEBAR_STORAGE_KEY = "mega_marketplace_sidebar_collapsed";
const SIDEBAR_EVENT = "mega-sidebar-change";

function readStoredCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

interface SidebarCollapsedState {
  collapsed: boolean;
  setCollapsed: (next: boolean) => void;
}

/**
 * Collapsed state of the desktop sidebar, saved in localStorage.
 * @returns The collapsed flag and a setter.
 */
export function useSidebarCollapsed(): SidebarCollapsedState {
  const [collapsed, setCollapsedState] = useState(false);

  useEffect(() => {
    const sync = (): void => {
      setCollapsedState(readStoredCollapsed());
    };
    sync();
    window.addEventListener(SIDEBAR_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SIDEBAR_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  function setCollapsed(next: boolean): void {
    setCollapsedState(next);
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Storage is optional; the sidebar still collapses in memory.
    }
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  }

  return { collapsed, setCollapsed };
}

function isPrimaryActive(pathname: string, item: NavItem): boolean {
  if (item.exact === true) {
    return pathname === item.to;
  }
  if (item.to === "/settings") {
    return pathname === "/settings" || pathname.startsWith("/settings/");
  }
  if (item.to === "/profile") {
    return pathname === "/profile";
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
}

function isSecondaryActive(pathname: string, to: SecondaryRoute): boolean {
  if (to === "/orders") {
    return pathname === "/orders" || pathname.startsWith("/orders/");
  }
  return pathname === to || pathname.startsWith(`${to}/`);
}

interface LangCapsuleProps {
  collapsed: boolean;
  compact?: boolean;
  menuBelow?: boolean;
}

/**
 * Language switcher. Shows a dropdown menu when collapsed.
 * @param props Component props.
 * @returns The language switcher element.
 */
export function LangCapsule(props: LangCapsuleProps): React.JSX.Element {
  const { collapsed, compact = false, menuBelow = false } = props;
  const { lang, setLang, t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const step = compact ? "2rem" : "2.25rem";
  const activeIndex = LANGUAGES.findIndex((item) => item.code === lang);

  if (collapsed) {
    return (
      <div className="relative flex justify-center">
        <button
          type="button"
          onClick={() => {
            setMenuOpen((open) => !open);
          }}
          aria-label={t("language")}
          aria-expanded={menuOpen}
          className="inline-flex size-10 items-center justify-center rounded-full bg-brand-gradient text-primary-foreground shadow-[0_0_14px_oklch(0.55_0.2_347/0.5)] transition-transform duration-200 hover:scale-105"
        >
          <Globe size={18} />
        </button>
        {menuOpen && (
          <div
            className={cn(
              "absolute start-1/2 z-50 flex -translate-x-1/2 flex-col gap-1 rounded-2xl border border-border bg-card p-1.5 shadow-card-hover",
              menuBelow ? "top-full mt-2" : "bottom-full mb-2",
            )}
          >
            {LANGUAGES.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  setLang(item.code);
                  setMenuOpen(false);
                }}
                className={cn(
                  "size-9 rounded-full text-xs font-bold transition-all duration-200",
                  lang === item.code
                    ? "bg-brand-gradient text-primary-foreground shadow-[0_0_12px_oklch(0.55_0.2_347/0.5)]"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={cn("flex min-w-0 items-center", compact ? "gap-1" : "gap-1.5")}>
      <Globe size={compact ? 15 : 16} className="shrink-0 text-muted-foreground" />
      <div className="relative flex min-w-0 flex-1 items-center rounded-full border border-border bg-muted p-0.5">
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-0.5 bottom-0.5 rounded-full bg-brand-gradient shadow-[0_0_12px_oklch(0.55_0.2_347/0.45)] transition-[inset-inline-start] duration-300 ease-out",
            compact ? "w-8" : "w-9",
          )}
          style={{ insetInlineStart: `calc(0.125rem + ${Math.max(activeIndex, 0)} * ${step})` }}
        />
        {LANGUAGES.map((item) => (
          <button
            key={item.code}
            type="button"
            onClick={() => {
              setLang(item.code);
            }}
            aria-pressed={lang === item.code}
            className={cn(
              "relative z-10 rounded-full font-bold transition-colors duration-200",
              compact ? "h-8 w-8 text-[11px]" : "h-8 w-9 text-[11px]",
              lang === item.code ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ThemeButtonProps {
  collapsed: boolean;
  compact?: boolean;
}

/**
 * Light and dark mode toggle.
 * @param props Component props.
 * @returns The theme toggle button.
 */
export function ThemeButton(props: ThemeButtonProps): React.JSX.Element {
  const { collapsed, compact = false } = props;
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? t("lightMode") : t("darkMode")}
      title={theme === "dark" ? t("lightMode") : t("darkMode")}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-border bg-muted text-foreground/80 transition-colors duration-200 hover:bg-accent",
        compact ? "size-9" : "size-10",
        collapsed && "mx-auto",
      )}
    >
      {theme === "dark" ? <Sun size={compact ? 17 : 18} /> : <Moon size={compact ? 17 : 18} />}
    </button>
  );
}

interface SidebarPanelProps {
  collapsed: boolean;
  onNavigate?: () => void;
  onClose?: () => void;
  onToggleCollapse?: () => void;
  showHome?: boolean;
}

function SidebarPanel({
  collapsed,
  onNavigate,
  onClose,
  onToggleCollapse,
  showHome = false,
}: SidebarPanelProps): React.JSX.Element {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { userId, isAdmin, unreadNotifications, unreadMessages, signOut } = useAuth();
  const { isRtl, t } = useI18n();

  const ToggleIcon = collapsed === isRtl ? ChevronLeft : ChevronRight;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative flex h-12 shrink-0 items-center justify-end px-3">
        {showHome && (
          <Link
            to="/"
            onClick={onNavigate}
            aria-label={t("home")}
            title={t("home")}
            className="absolute start-4 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-muted hover:text-brand-pink"
          >
            <ArrowLeft size={18} className="rtl:rotate-180" />
          </Link>
        )}
        {onToggleCollapse !== undefined && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={t("toggleSidebar")}
            title={t("toggleSidebar")}
            className="absolute -end-3 top-1/2 z-20 inline-flex size-7 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-brand-pink shadow-card transition-colors hover:bg-muted"
          >
            <ToggleIcon size={15} />
          </button>
        )}
        {onClose !== undefined && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t("closeMenu")}
            className="inline-flex size-9 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-muted"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-3">
        {PRIMARY_LINKS.map((item) => {
          const active = isPrimaryActive(pathname, item);
          const badgeCount =
            item.badge === "messages"
              ? unreadMessages
              : item.badge === "notifications"
                ? unreadNotifications
                : 0;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              title={collapsed ? t(item.labelKey) : undefined}
              aria-label={collapsed ? t(item.labelKey) : undefined}
              className={cn(
                "relative flex items-center rounded-xl text-sm font-medium transition-colors duration-200",
                collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3.5 py-2.5",
                active
                  ? "bg-brand-gradient font-semibold text-primary-foreground shadow-card"
                  : "text-foreground/75 hover:bg-muted hover:text-foreground",
              )}
            >
              <span className="flex size-5 shrink-0 items-center justify-center">
                <item.icon size={18} />
              </span>
              {!collapsed && <span className="flex-1 truncate">{t(item.labelKey)}</span>}
              {badgeCount > 0 &&
                (collapsed ? (
                  <span
                    className={cn(
                      "absolute top-1.5 end-1.5 size-2 rounded-full ring-2 ring-card",
                      item.badge === "notifications" ? "bg-status-error" : "bg-brand-pink",
                    )}
                  />
                ) : (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground",
                      item.badge === "notifications" ? "bg-status-error" : "bg-brand-pink",
                    )}
                  >
                    {badgeCount > 9 ? "9+" : badgeCount}
                  </span>
                ))}
            </Link>
          );
        })}

        <div className={cn("mt-4 border-t border-border pt-4", collapsed && "px-1")}>
          <p
            className={cn(
              "pb-2 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase",
              collapsed ? "text-center" : "px-3.5",
            )}
          >
            {collapsed ? "•••" : t("moreTools")}
          </p>
          <div className="space-y-1">
            {SECONDARY_LINKS.map((item) => {
              const active = isSecondaryActive(pathname, item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={onNavigate}
                  title={collapsed ? t(item.labelKey) : undefined}
                  aria-label={collapsed ? t(item.labelKey) : undefined}
                  className={cn(
                    "flex items-center rounded-xl text-sm font-medium transition-colors duration-200",
                    collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3.5 py-2.5",
                    active
                      ? "bg-brand-gradient font-semibold text-primary-foreground shadow-card"
                      : "text-foreground/75 hover:bg-muted hover:text-foreground",
                  )}
                >
                  <span className="flex size-5 shrink-0 items-center justify-center">
                    <item.icon size={18} />
                  </span>
                  {!collapsed && <span className="flex-1 truncate">{t(item.labelKey)}</span>}
                </Link>
              );
            })}

            {isAdmin && (
              <Link
                to="/admin"
                onClick={onNavigate}
                title={collapsed ? t("adminPanel") : undefined}
                aria-label={collapsed ? t("adminPanel") : undefined}
                className={cn(
                  "flex items-center rounded-xl text-sm font-medium text-brand-pink transition-colors hover:bg-secondary",
                  collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-3.5 py-2.5",
                )}
              >
                <span className="flex size-5 shrink-0 items-center justify-center">
                  <Shield size={18} />
                </span>
                {!collapsed && <span className="truncate">{t("adminPanel")}</span>}
              </Link>
            )}
          </div>
        </div>
      </nav>

      <div className="shrink-0 space-y-2 border-t border-border bg-card ps-6 pe-3 py-3">
        {collapsed ? (
          <div className="space-y-2">
            <LangCapsule collapsed />
            <ThemeButton collapsed />
            {userId === null ? (
              <Link
                to="/login"
                onClick={onNavigate}
                aria-label={t("login")}
                className="mx-auto flex size-10 items-center justify-center rounded-full bg-brand-gradient text-primary-foreground"
              >
                <User size={18} />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onNavigate?.();
                  void signOut();
                }}
                aria-label={t("logout")}
                title={t("logout")}
                className="mx-auto flex size-10 items-center justify-center rounded-full bg-status-error/10 text-status-error transition-colors hover:bg-status-error/20"
              >
                <LogOut size={18} />
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1">
              <LangCapsule collapsed={false} />
              <ThemeButton collapsed={false} />
            </div>
            {userId === null ? (
              <div className="flex gap-2">
                <Link
                  to="/login"
                  onClick={onNavigate}
                  className="flex-1 rounded-xl border-2 border-brand-pink px-3 py-2 text-center text-sm font-semibold text-brand-pink transition-colors hover:bg-brand-gradient hover:text-primary-foreground"
                >
                  {t("login")}
                </Link>
                <Link
                  to="/signup"
                  onClick={onNavigate}
                  className="flex-1 rounded-xl bg-brand-gradient px-3 py-2 text-center text-sm font-semibold text-primary-foreground"
                >
                  {t("signup")}
                </Link>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onNavigate?.();
                  void signOut();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-status-error/10 px-3 py-2.5 text-sm font-medium text-status-error transition-colors hover:bg-status-error/20"
              >
                <LogOut size={18} /> {t("logout")}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

interface SidebarProps {
  stickyClass?: string;
  showHome?: boolean;
}

/**
 * Collapsible desktop sidebar. Hidden on mobile; use MobileDrawer there.
 * @param props Component props.
 * @returns The sidebar element.
 */
export function Sidebar(props: SidebarProps): React.JSX.Element {
  const { stickyClass, showHome = false } = props;
  const { collapsed, setCollapsed } = useSidebarCollapsed();

  return (
    <aside
      className={cn(
        "hidden shrink-0 flex-col border-e border-border bg-card transition-[width] duration-300 ease-out lg:sticky lg:flex",
        collapsed ? "w-[84px]" : "w-[220px]",
        stickyClass ?? "lg:top-4 lg:h-[calc(100vh-2rem)]",
      )}
    >
      <SidebarPanel
        collapsed={collapsed}
        showHome={showHome}
        onToggleCollapse={() => {
          setCollapsed(!collapsed);
        }}
      />
    </aside>
  );
}

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  showHome?: boolean;
}

/**
 * Slide-in navigation drawer for mobile screens.
 * @param props Component props.
 * @returns The drawer element.
 */
export function MobileDrawer(props: MobileDrawerProps): React.JSX.Element {
  const { open, onClose, showHome = false } = props;
  useEffect(() => {
    if (!open) {
      return () => {
        // no-op
      };
    }
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <div
      className={cn("fixed inset-0 z-[70] lg:hidden", open ? "pointer-events-auto" : "pointer-events-none")}
      aria-hidden={!open}
    >
      <div
        className={cn(
          "absolute inset-0 bg-black/45 transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0",
        )}
        onClick={onClose}
      />
      <aside
        className={cn(
          "absolute inset-y-0 start-0 flex w-[300px] max-w-[86vw] flex-col bg-card shadow-card-hover transition-transform duration-300 ease-out",
          open ? "translate-x-0" : "-translate-x-full rtl:translate-x-full",
        )}
      >
        <SidebarPanel collapsed={false} onNavigate={onClose} onClose={onClose} showHome={showHome} />
      </aside>
    </div>
  );
}
