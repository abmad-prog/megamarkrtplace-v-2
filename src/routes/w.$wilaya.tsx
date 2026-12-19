import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { PublicShell } from "@/components/PublicShell";
import { AdCard } from "@/components/AdCard";
import { ALGERIA_WILAYAS } from "@/lib/algeria-locations";
import { useI18n } from "@/lib/i18n";
import { fetchAds } from "@/lib/marketplace";

function findWilaya(slug: string) {
  const wanted = decodeURIComponent(slug)
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036F]/gu, "")
    .replaceAll(/[^a-z0-9]/giu, "")
    .toLowerCase();
  return ALGERIA_WILAYAS.find(
    (wilaya) =>
      wilaya.name
        .normalize("NFD")
        .replaceAll(/[\u0300-\u036F]/gu, "")
        .replaceAll(/[^a-z0-9]/giu, "")
        .toLowerCase() === wanted,
  );
}

export const Route = createFileRoute("/w/$wilaya")({
  loader: async ({ params, context }) => {
    const wilaya = findWilaya(params.wilaya);
    if (wilaya === undefined) {
      throw notFound();
    }
    const ads = await context.queryClient.query({
      queryKey: ["wilaya-page", wilaya.name],
      queryFn: () => fetchAds({ wilaya: wilaya.name }),
      staleTime: "static",
    });
    return { wilaya, ads };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.wilaya.name ?? "Wilaya";
    return {
      meta: [
        { title: `Classified ads in ${name} — MEGA Marketplace Algeria` },
        {
          name: "description",
          content: `Buy and sell in ${name}, Algeria. Active listings with prices in DZD and direct contact with sellers.`,
        },
        { property: "og:title", content: `Classified ads in ${name} — MEGA Marketplace` },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: WilayaPage,
});

function WilayaPage(): React.JSX.Element {
  const { wilaya, ads } = Route.useLoaderData();
  const { lang, t } = useI18n();
  const name = lang === "ar" ? wilaya.nameAr : wilaya.name;

  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <header className="mb-6">
          <p className="text-xs font-medium text-muted-foreground">
            <Link to="/" className="hover:text-brand-pink">
              MEGA Marketplace
            </Link>
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight">{name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("listingsIn", { count: ads.length, place: name })}
          </p>
        </header>

        {ads.length === 0 ? (
          <p className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground shadow-card">
            {t("noListingsHere")}
          </p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5 sm:gap-3">
            {ads.map((ad) => (
              <AdCard key={ad.id} ad={ad} />
            ))}
          </div>
        )}
      </div>
    </PublicShell>
  );
}
