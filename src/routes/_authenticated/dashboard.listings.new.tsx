import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard/listings/new")({
  head: () => ({ meta: [{ title: "Post a New Ad — MEGA Marketplace" }] }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard/create" });
  },
});
