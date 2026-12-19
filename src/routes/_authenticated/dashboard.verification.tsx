import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard/verification")({
  beforeLoad: () => {
    throw redirect({ to: "/settings", search: { section: "verification" } });
  },
});
