import { useState } from "react";
import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
  FileCheck,
  Flag,
  FolderTree,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Mail,
  Package,
  Plus,
  Share2,
  Truck,
  ShieldAlert,
  UserX,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { Logo } from "./Logo";

export function AdminShell({ children }: { children: ReactNode }): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { isAdmin, isSuperAdmin, isLoading, profile, signOut } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-soft">
        Loading...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-surface-soft flex items-center justify-center p-6">
        <div className="max-w-md bg-card border border-border rounded-3xl p-8 text-center shadow-card space-y-4">
          <ShieldAlert size={36} className="mx-auto text-status-error" />
          <h1 className="text-xl font-extrabold">Admin access required</h1>
          <p className="text-sm text-muted-foreground">
            Your account does not have administrator permissions for MEGA Marketplace.
          </p>
          <Link
            to="/"
            className="inline-block px-5 py-2.5 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold"
          >
            Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  const nav: ReadonlyArray<{
    to:
      | "/admin"
      | "/admin/users"
      | "/admin/listings"
      | "/admin/queue"
      | "/admin/reports"
      | "/admin/categories"
      | "/admin/contact"
      | "/admin/verifications"
      | "/admin/delivery"
      | "/admin/social"
      | "/admin/account-deletions";
    label: string;
    icon: typeof LayoutDashboard;
    exact: boolean;
  }> = [
    { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { to: "/admin/users", label: "Users", icon: Users, exact: false },
    { to: "/admin/listings", label: "Listings", icon: Package, exact: false },
    { to: "/admin/queue", label: "Review queue", icon: ListChecks, exact: false },
    { to: "/admin/reports", label: "Reports", icon: Flag, exact: false },
    { to: "/admin/categories", label: "Categories", icon: FolderTree, exact: false },
    { to: "/admin/verifications", label: "Verification / التوثيق", icon: FileCheck, exact: false },
    {
      to: "/admin/account-deletions",
      label: "Deletion requests",
      icon: UserX,
      exact: false,
    },
    ...(isSuperAdmin
      ? [
          {
            to: "/admin/delivery",
            label: "Delivery Companies / شركات التوصيل",
            icon: Truck,
            exact: false,
          } satisfies {
            to: "/admin/delivery";
            label: string;
            icon: typeof LayoutDashboard;
            exact: boolean;
          },
        ]
      : []),
    ...(isSuperAdmin
      ? [
          {
            to: "/admin/social",
            label: "Social links / حسابات التواصل",
            icon: Share2,
            exact: false,
          } satisfies {
            to: "/admin/social";
            label: string;
            icon: typeof LayoutDashboard;
            exact: boolean;
          },
        ]
      : []),
    ...(isSuperAdmin
      ? [
          { to: "/admin/contact", label: "Contact Inbox", icon: Mail, exact: false } satisfies {
            to: "/admin/contact";
            label: string;
            icon: typeof LayoutDashboard;
            exact: boolean;
          },
        ]
      : []),
  ];

  const sidebar = (
    <div className="flex flex-col h-full bg-dark-surface text-primary-foreground">
      <div className="px-6 pt-6 pb-5 border-b border-primary-foreground/10">
        <Link
          to="/"
          onClick={() => {
            setOpen(false);
          }}
          className="block"
        >
          <Logo variant="white" />
        </Link>
        <p className="mt-1.5 text-[11px] uppercase tracking-wider text-primary-foreground/50">
          Marketplace Admin
        </p>
      </div>
      <nav className="flex-1 p-4 space-y-1.5">
        {nav.map((item) => {
          const active = item.exact ? pathname === item.to : pathname.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => {
                setOpen(false);
              }}
              className={cn(
                "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors",
                active
                  ? "bg-brand-gradient text-primary-foreground"
                  : "text-primary-foreground/70 hover:bg-primary-foreground/10",
              )}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-primary-foreground/10 space-y-1">
        <Link
          to="/dashboard/create"
          className="flex items-center justify-center gap-2 w-full h-11 mb-2 rounded-full bg-brand-gradient text-primary-foreground text-sm font-semibold hover:opacity-95"
        >
          <Plus size={17} /> New Listing
        </Link>
        <Link
          to="/"
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-primary-foreground/70 hover:bg-primary-foreground/10"
        >
          <ArrowLeft size={17} /> Back to site
        </Link>
        <div className="px-3.5 py-2 text-xs text-primary-foreground/60 truncate">
          {profile?.email}
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-status-error hover:bg-primary-foreground/10"
        >
          <LogOut size={17} /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-soft flex">
      <aside className="hidden lg:block w-64 sticky top-0 h-screen shrink-0">{sidebar}</aside>
      {open && (
        <>
          <div
            className="lg:hidden fixed inset-0 z-40 bg-dark-surface/60"
            onClick={() => {
              setOpen(false);
            }}
          />
          <aside className="lg:hidden fixed inset-y-0 start-0 z-50 w-64">{sidebar}</aside>
        </>
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-dark-surface text-primary-foreground px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setOpen(true);
            }}
            className="p-2"
          >
            <Menu size={20} />
          </button>
          <span className="font-bold text-sm">MEGA Admin</span>
          {open ? (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
              }}
              className="p-2"
            >
              <X size={20} />
            </button>
          ) : (
            <div className="w-8" />
          )}
        </header>
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</div>
      </div>
    </div>
  );
}
