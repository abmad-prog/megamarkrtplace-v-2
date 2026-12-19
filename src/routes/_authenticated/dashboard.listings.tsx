import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard/listings")({
  head: () => ({ meta: [{ title: "My Listings — MEGA Marketplace" }] }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard/ads" });
  },
});
