import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Flag, Package, ShieldCheck, Users } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { supabase } from "@/integrations/supabase/client";
import { fetchCategories } from "@/lib/marketplace";

const AdminChart = lazy(async () => {
  const mod = await import("@/components/AdminChart");
  return { default: mod.AdminChart };
});

export const Route = createFileRoute("/_authenticated/admin/")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — MEGA Marketplace" },
      {
        name: "description",
        content: "Platform analytics and moderation overview for MEGA Marketplace.",
      },
      { property: "og:title", content: "Admin Dashboard — MEGA Marketplace" },
      { property: "og:description", content: "MEGA Marketplace moderation dashboard." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminDashboardPage,
});

function AdminDashboardPage(): React.JSX.Element {
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [usersRes, adsRes, activeRes, reportsRes] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("ads").select("id", { count: "exact", head: true }),
        supabase.from("ads").select("id", { count: "exact", head: true }).eq("status", "ACTIVE"),
        supabase
          .from("reports")
          .select("id", { count: "exact", head: true })
          .eq("status", "PENDING"),
      ]);
      return {
        totalUsers: usersRes.count ?? 0,
        totalAds: adsRes.count ?? 0,
        activeAds: activeRes.count ?? 0,
        pendingReports: reportsRes.count ?? 0,
      };
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });

  const chartData = categories.map((c) => ({ name: c.name, ads: c.adCount }));

  return (
    <AdminShell>
      <div className="space-y-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold">Admin Overview</h1>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Users", value: stats?.totalUsers ?? 0, icon: Users },
            { label: "Total Listings", value: stats?.totalAds ?? 0, icon: Package },
            { label: "Active Listings", value: stats?.activeAds ?? 0, icon: ShieldCheck },
            { label: "Pending Reports", value: stats?.pendingReports ?? 0, icon: Flag },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-card border border-border rounded-2xl p-5 shadow-card"
            >
              <div className="w-10 h-10 rounded-xl bg-secondary text-brand-pink flex items-center justify-center mb-3">
                <item.icon size={20} />
              </div>
              <p className="text-2xl font-extrabold">{item.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{item.label}</p>
            </div>
          ))}
        </div>

        <div className="bg-card border border-border rounded-3xl p-6 shadow-card">
          <h2 className="text-lg font-bold mb-4">Active Listings by Category</h2>
          <div className="h-72 w-full">
            <Suspense fallback={<div className="h-full w-full rounded-xl bg-muted animate-pulse" />}>
              <AdminChart data={chartData} />
            </Suspense>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
