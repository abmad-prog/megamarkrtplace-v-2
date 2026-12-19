import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { Flag, ShieldAlert, User, X } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { supabase } from "@/integrations/supabase/client";
import type { ReportStatus } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

const adminReportsOptions = queryOptions({
  queryKey: ["admin-reports"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("reports")
      .select(
        "*, ads(title, images), profiles!reports_reported_by_id_fkey(name, email, created_at)",
      )
      .order("created_at", { ascending: false });
    if (error !== null) {
      throw new Error(error.message);
    }
    return data ?? [];
  },
});

export const Route = createFileRoute("/_authenticated/admin/reports")({
  head: () => ({
    meta: [
      { title: "Moderation Reports — MEGA Admin" },
      { name: "description", content: "Review and resolve user reports on MEGA Marketplace." },
      { property: "og:title", content: "Moderation Reports — MEGA Admin" },
      { property: "og:description", content: "Reports moderation queue." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    context.queryClient.query({ ...adminReportsOptions, staleTime: "static" }),
  component: AdminReportsPage,
});

/**
 * Tailwind classes for each report status.
 * @param status Report status from the database.
 * @returns The badge classes.
 */
function statusStyle(status: string): string {
  if (status === "PENDING") {
    return "bg-status-warning/15 text-status-warning";
  }
  if (status === "RESOLVED") {
    return "bg-status-success/15 text-status-success";
  }
  return "bg-muted text-muted-foreground";
}

function AdminReportsPage(): React.JSX.Element {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data: reports = [] } = useQuery(adminReportsOptions);

  const pending = reports.filter((report) => report.status === "PENDING").length;
  const selected = reports.find((report) => report.id === selectedId) ?? reports[0] ?? null;

  async function updateReport(id: string, status: ReportStatus): Promise<void> {
    const { error } = await supabase.from("reports").update({ status }).eq("id", id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(`Report marked ${status}`);
    await queryClient.invalidateQueries({ queryKey: ["admin-reports"] });
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Moderation Reports
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Review flagged listings and keep the marketplace safe.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <span className="px-3 py-1.5 rounded-full bg-card border border-border">
              {reports.length} total
            </span>
            <span className="px-3 py-1.5 rounded-full bg-status-warning/15 text-status-warning">
              {pending} pending
            </span>
          </div>
        </header>

        {reports.length === 0 ? (
          <div className="bg-card border border-border rounded-3xl p-12 text-center shadow-card">
            <ShieldAlert size={30} className="mx-auto text-status-success" />
            <p className="mt-3 text-sm font-semibold">No reports in the queue.</p>
            <p className="mt-1 text-xs text-muted-foreground">Everything looks clean.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_380px] gap-6 items-start">
            <div className="space-y-3">
              {reports.map((report) => {
                const active = selected !== null && selected.id === report.id;
                return (
                  <button
                    key={report.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(report.id);
                    }}
                    className={cn(
                      "w-full text-start bg-card border rounded-2xl p-4 sm:p-5 shadow-card transition-colors",
                      active ? "border-brand-pink" : "border-border hover:border-brand-pink/40",
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-secondary text-brand-pink text-[11px] font-bold uppercase tracking-wide">
                        {report.reason.replaceAll("_", " ")}
                      </span>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[11px] font-semibold",
                          statusStyle(report.status),
                        )}
                      >
                        {report.status}
                      </span>
                      <span className="ms-auto text-[11px] text-muted-foreground">
                        {new Date(report.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-2.5 font-bold text-sm truncate">
                      {report.ads?.title ?? "Listing removed"}
                    </p>
                    {report.description !== null && (
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                        {report.description}
                      </p>
                    )}
                    <p className="mt-2 text-[11px] text-muted-foreground inline-flex items-center gap-1">
                      <User size={12} /> {report.profiles?.name ?? "Unknown reporter"}
                    </p>
                  </button>
                );
              })}
            </div>

            {selected !== null && (
              <aside className="xl:sticky xl:top-6 bg-card border border-border rounded-3xl shadow-card overflow-hidden">
                <div className="flex items-start justify-between gap-3 p-5 border-b border-border">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Report
                    </p>
                    <h2 className="mt-0.5 text-lg font-extrabold">
                      {selected.ads?.title ?? "Listing removed"}
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Close details"
                    onClick={() => {
                      setSelectedId(null);
                    }}
                    className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="p-5 space-y-5">
                  <div className="flex flex-wrap gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-secondary text-brand-pink text-[11px] font-bold uppercase tracking-wide">
                      {selected.reason.replaceAll("_", " ")}
                    </span>
                    <span
                      className={cn(
                        "px-2.5 py-1 rounded-full text-[11px] font-semibold",
                        statusStyle(selected.status),
                      )}
                    >
                      {selected.status}
                    </span>
                  </div>

                  {selected.ads?.images?.[0] !== undefined && (
                    <div className="rounded-2xl overflow-hidden bg-muted aspect-[16/10]">
                      <img
                        loading="lazy"
                        decoding="async"
                        src={selected.ads.images[0]}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  {selected.description !== null && (
                    <p className="rounded-2xl bg-surface-soft border border-border p-4 text-sm leading-relaxed text-foreground/85">
                      “{selected.description}”
                    </p>
                  )}

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      Reporter
                    </p>
                    <div className="flex items-center gap-3 rounded-2xl bg-surface-soft border border-border p-3">
                      <div className="w-10 h-10 rounded-full bg-secondary text-secondary-foreground font-bold text-xs flex items-center justify-center shrink-0">
                        {(selected.profiles?.name ?? "U").slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {selected.profiles?.name ?? "Unknown"}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {selected.profiles?.email ?? "No email"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                      Timeline
                    </p>
                    <div className="relative ps-4 space-y-3">
                      <span className="absolute start-1 top-1.5 bottom-1.5 w-px bg-border" />
                      <div className="relative">
                        <span className="absolute -start-3 top-1.5 w-2 h-2 rounded-full bg-status-warning" />
                        <p className="text-xs font-semibold">Report submitted</p>
                        <p className="text-[11px] text-muted-foreground">
                          {new Date(selected.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div className="relative">
                        <span className="absolute -start-3 top-1.5 w-2 h-2 rounded-full bg-border" />
                        <p className="text-xs font-semibold">Status: {selected.status}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 border-t border-border flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => void updateReport(selected.id, "RESOLVED")}
                    className="h-11 rounded-full bg-status-success text-primary-foreground text-sm font-semibold hover:opacity-95"
                  >
                    Mark resolved
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateReport(selected.id, "DISMISSED")}
                    className="h-11 rounded-full border border-border text-sm font-semibold hover:bg-muted inline-flex items-center justify-center gap-2"
                  >
                    <Flag size={15} /> Dismiss
                  </button>
                </div>
              </aside>
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
