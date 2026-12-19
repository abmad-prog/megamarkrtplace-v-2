import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard/messages")({
  head: () => ({ meta: [{ title: "Messages — MEGA Marketplace" }] }),
  beforeLoad: () => {
    throw redirect({ to: "/messages" });
  },
});
