import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import type { LinkProps } from "@tanstack/react-router";

export function StatCard({
  label,
  value,
  icon: Icon,
  href,
}: {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  href?: LinkProps["to"] | undefined;
}): React.JSX.Element {
  const content = (
    <>
      <div className="w-10 h-10 rounded-xl bg-secondary text-brand-pink flex items-center justify-center mb-3">
        <Icon size={20} />
      </div>
      <p className="text-2xl font-extrabold">{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
    </>
  );
  if (href === undefined) {
    return <div className="bg-card border border-border rounded-2xl p-5 shadow-card">{content}</div>;
  }
  return (
    <Link
      to={href}
      className="block bg-card border border-border rounded-2xl p-5 shadow-card hover:border-brand-pink transition-colors"
    >
      {content}
    </Link>
  );
}

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  hint,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
}): React.JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <div className="w-16 h-16 rounded-2xl bg-secondary text-brand-pink flex items-center justify-center">
        <Icon size={32} />
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="text-sm text-muted-foreground max-w-md">{hint}</p>
    </div>
  );
}

export function statusPillClass(status: string): string {
  if (status === "ACTIVE") {
    return "border-status-success/30 bg-status-success/10 text-status-success";
  }
  if (status === "SOLD") {
    return "border-status-info/30 bg-status-info/10 text-status-info";
  }
  if (status === "PENDING") {
    return "border-brand-purple/30 bg-brand-purple/10 text-brand-purple";
  }
  return "border-border bg-muted text-muted-foreground";
}

export function StatusPill({ status, label }: { status: string; label: string }): React.JSX.Element {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusPillClass(status)}`}
    >
      {label}
    </span>
  );
}
