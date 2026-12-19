import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { RealtimeAlerts } from "@/components/RealtimeAlerts";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data } = await supabase.auth.getUser();
    if (data.user === null) {
      throw redirect({ to: "/login" });
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("onboarding_completed, status")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profile?.status === "PENDING_DELETION") {
      throw redirect({ to: "/account/deletion-pending", replace: true });
    }
    if (profile?.status === "DELETED") {
      await supabase.auth.signOut();
      throw redirect({ to: "/account/deleted", replace: true });
    }
    if (location.pathname.startsWith("/admin") && profile?.status !== "ACTIVE") {
      throw redirect({ to: "/login", replace: true });
    }
    const needsOnboarding = profile !== null && !profile.onboarding_completed;
    if (needsOnboarding && location.pathname !== "/onboarding") {
      throw redirect({ to: "/onboarding" });
    }
  },
  component: AuthenticatedLayout,
});

function AuthenticatedLayout(): React.JSX.Element {
  return (
    <>
      <RealtimeAlerts />
      <Outlet />
    </>
  );
}
