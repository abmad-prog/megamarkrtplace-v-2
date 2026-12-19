import { createFileRoute } from "@tanstack/react-router";
import { PublicShell } from "@/components/PublicShell";
import { OrderWizard } from "@/components/delivery/OrderWizard";

export const Route = createFileRoute("/order/$adId")({
  head: () => ({
    meta: [{ title: "Order — MEGA Marketplace" }],
  }),
  component: OrderPage,
});

function OrderPage(): React.JSX.Element {
  const { adId } = Route.useParams();
  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <OrderWizard adId={adId} />
      </div>
    </PublicShell>
  );
}
