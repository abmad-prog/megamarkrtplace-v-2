import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { IndividualOverview } from "@/components/dashboard/IndividualOverview";
import { useMyAccount } from "@/lib/account-type";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  head: () => ({
    meta: [
      { title: "Dashboard — MEGA Marketplace" },
      {
        name: "description",
        content: "Manage your listings, messages, and performance on MEGA Marketplace.",
      },
    ],
  }),
  component: DashboardOverviewPage,
});

function DashboardOverviewPage(): React.JSX.Element {
  const { accountType } = useMyAccount();

  if (accountType === null) {
    return (
      <DashboardShell>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <IndividualOverview />
    </DashboardShell>
  );
}
