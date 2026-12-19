import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, Heart, Menu, Plus, Search, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { LangCapsule, MobileDrawer, ThemeButton } from "./Sidebar";
import { MessagesPopover } from "./MessagesPopover";
import { NotificationsPopover } from "./NotificationsPopover";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";

function SearchForm({
  query,
  setQuery,
  onSubmit,
  className,
}: {
  query: string;
  setQuery: (value: string) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
  className?: string;
}): React.JSX.Element {
  const { t } = useI18n();
  return (
    <form onSubmit={onSubmit} className={className}>
      <div className="relative">
        <Search
          size={18}
          className="absolute start-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
          placeholder={t("searchPlaceholder")}
          className="h-11 w-full rounded-full border border-border bg-muted pe-4 ps-10 text-sm outline-none transition-colors focus:border-brand-pink focus:bg-card"
        />
      </div>
    </form>
  );
}

export function Header(): React.JSX.Element {
  const [query, setQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { userId, profile, unreadNotifications } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  function submitSearch(e: React.SyntheticEvent<HTMLFormElement>): void {
    e.preventDefault();
    setDrawerOpen(false);
    const trimmed = query.trim();
    void navigate({ to: "/search", search: trimmed === "" ? {} : { q: trimmed } });
  }

  function handleSell(): void {
    if (userId === null) {
      void navigate({ to: "/login" });
    } else {
      void navigate({ to: "/dashboard/create" });
    }
  }

  const initials = (profile?.name ?? "U").slice(0, 2).toUpperCase();
  const hasAvatar = profile?.avatar !== null && profile?.avatar !== undefined;

  const avatar =
    userId === null ? (
      <Link
        to="/login"
        aria-label={t("login")}
        className="flex size-10 items-center justify-center rounded-full border border-border bg-muted text-foreground/75 transition-colors hover:bg-accent"
      >
        <UserRound size={19} />
      </Link>
    ) : (
      <div
        title={profile?.name ?? ""}
        className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-gradient text-xs font-bold text-primary-foreground shadow-card"
      >
        {hasAvatar ? (
          <img
            loading="lazy"
            decoding="async"
            src={profile?.avatar ?? ""}
            alt={profile?.name ?? ""}
            className="h-full w-full object-cover"
          />
        ) : (
          initials
        )}
      </div>
    );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-card">
      <div className="flex h-14 items-center gap-2 px-3 sm:px-5 lg:grid lg:h-[72px] lg:grid-cols-[1fr_auto_1fr] lg:gap-0 lg:px-0">
        {userId !== null && (
          <button
            type="button"
            onClick={() => {
              setDrawerOpen(true);
            }}
            aria-label={t("openMenu")}
            className="inline-flex size-10 items-center justify-center rounded-xl text-foreground/80 transition-colors hover:bg-muted lg:hidden"
          >
            <Menu size={22} />
          </button>
        )}

        <Link to="/" className="shrink-0 lg:justify-self-center">
          <Logo />
        </Link>

        <SearchForm
          query={query}
          setQuery={setQuery}
          onSubmit={submitSearch}
          className={cn(
            "hidden min-w-0 justify-self-center lg:block lg:max-w-none",
            userId === null
              ? "lg:w-[min(28rem,calc(100vw_-_51rem))] xl:w-[min(28rem,calc(100vw_-_58.5rem))]"
              : "lg:w-[min(28rem,calc(100vw_-_45rem))]",
          )}
        />

        <div
          className={cn(
            "hidden items-center lg:flex lg:justify-self-center",
            userId === null ? "lg:gap-1 2xl:gap-1" : "lg:gap-1.5 xl:gap-2",
          )}
        >
          {userId === null ? (
            <>
              <ThemeButton collapsed={false} />
              <div className="2xl:hidden">
                <LangCapsule collapsed menuBelow />
              </div>
              <div className="hidden 2xl:block">
                <LangCapsule collapsed={false} compact />
              </div>
              <Link
                to="/login"
                className="rounded-xl border-2 border-brand-pink px-4 py-2 text-sm font-semibold text-brand-pink transition-all hover:border-transparent hover:bg-brand-gradient hover:text-primary-foreground lg:px-3 lg:py-1.5 lg:text-xs xl:px-4 xl:py-2 xl:text-sm"
              >
                {t("login")}
              </Link>
              <Link
                to="/signup"
                className="rounded-xl border-2 border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted lg:px-3 lg:py-1.5 lg:text-xs xl:px-4 xl:py-2 xl:text-sm"
              >
                {t("signup")}
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/favorites"
                aria-label={t("favorites")}
                title={t("favorites")}
                className="rounded-full p-2.5 text-foreground/75 transition-colors hover:bg-muted hover:text-brand-pink"
              >
                <Heart size={20} />
              </Link>
              <MessagesPopover />
              <NotificationsPopover />
            </>
          )}
          <button
            type="button"
            onClick={handleSell}
            className="ms-1.5 inline-flex items-center gap-1.5 rounded-xl bg-brand-gradient px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-card transition-opacity hover:opacity-95 lg:ms-1 lg:px-3 lg:py-2 lg:text-xs xl:ms-1.5 xl:px-4 xl:py-2.5 xl:text-sm"
          >
            <Plus size={17} /> {t("sellNow")}
          </button>
          {userId !== null && avatar}
        </div>

        <div className="ms-auto flex items-center gap-1.5 lg:hidden">
          {userId === null && (
            <>
              <ThemeButton collapsed />
              <LangCapsule collapsed menuBelow />
            </>
          )}
          <Link
            to="/notifications"
            aria-label={t("notifications")}
            className="relative inline-flex size-10 items-center justify-center rounded-full text-foreground/75 transition-colors hover:bg-muted"
          >
            <Bell size={21} />
            {unreadNotifications > 0 && (
              <span className="absolute top-1.5 end-1.5 min-w-4 h-4 px-1 rounded-full bg-status-error text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                {unreadNotifications > 9 ? "9+" : unreadNotifications}
              </span>
            )}
          </Link>
          <div className="scale-90">{avatar}</div>
        </div>
      </div>

      <div className="px-3 pb-3 sm:px-5 lg:hidden">
        <SearchForm
          query={query}
          setQuery={setQuery}
          onSubmit={submitSearch}
          className="w-full"
        />
      </div>

      {userId !== null && (
        <MobileDrawer
          open={drawerOpen}
          onClose={() => {
            setDrawerOpen(false);
          }}
        />
      )}
    </header>
  );
}
