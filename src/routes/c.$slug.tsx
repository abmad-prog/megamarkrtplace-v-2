import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { PublicShell } from "@/components/PublicShell";
import { AdCard } from "@/components/AdCard";
import { useI18n } from "@/lib/i18n";
import { ancestorsOf, childrenOf } from "@/lib/category-tree";
import {
  fetchAds,
  fetchAllCategories,
  getLocalizedCategoryDescription,
  getLocalizedCategoryName,
} from "@/lib/marketplace";

export const Route = createFileRoute("/c/$slug")({
  loader: async ({ params, context }) => {
    const categories = await context.queryClient.query({
      queryKey: ["categories", "all", "active"],
      queryFn: () => fetchAllCategories(),
      staleTime: "static",
    });
    const category = categories.find((cat) => cat.slug === params.slug);
    if (category === undefined) {
      throw notFound();
    }
    const parents = ancestorsOf(categories, category.id);
    const children = childrenOf(categories, category.id);
    const ads = await context.queryClient.query({
      queryKey: ["category-page", params.slug],
      queryFn: () => fetchAds({ category: params.slug }),
      staleTime: "static",
    });
    return { category, parents, children, ads };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.category.name ?? "Category";
    const description =
      loaderData?.category.description_en !== null &&
      loaderData?.category.description_en !== undefined &&
      loaderData.category.description_en !== ""
        ? loaderData.category.description_en
        : `Browse ${name} listings across Algeria. Compare prices in DZD and contact sellers directly.`;
    return {
      meta: [
        { title: `${name} — MEGA Marketplace Algeria` },
        { name: "description", content: description },
        { property: "og:title", content: `${name} — MEGA Marketplace` },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: CategoryPage,
});

function CategoryPage(): React.JSX.Element {
  const { category, parents, children, ads } = Route.useLoaderData();
  const { lang, t } = useI18n();
  const name = getLocalizedCategoryName(category, lang);
  const description = getLocalizedCategoryDescription(category, lang);

  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <header className="mb-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-xs font-medium text-muted-foreground">
            <Link to="/" className="hover:text-brand-pink">
              MEGA Marketplace
            </Link>
            {parents.map((parent) => (
              <span key={parent.id} className="inline-flex items-center gap-1">
                <span aria-hidden>/</span>
                <Link
                  to="/c/$slug"
                  params={{ slug: parent.slug }}
                  className="hover:text-brand-pink"
                >
                  {getLocalizedCategoryName(parent, lang)}
                </Link>
              </span>
            ))}
          </nav>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{name}</h1>
            {description !== "" && (
              <p className="text-sm text-muted-foreground">{description}</p>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("listingsIn", { count: ads.length, place: name })}
          </p>
        </header>

        {children.length > 0 && (
          <section className="mb-4">
            <h2 className="mb-2 text-sm font-bold">{t("subcategoriesTitle")}</h2>
            <div className="flex flex-wrap gap-2">
              {children.map((child) => (
                <Link
                  key={child.id}
                  to="/c/$slug"
                  params={{ slug: child.slug }}
                  className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold hover:border-brand-pink hover:text-brand-pink"
                >
                  {getLocalizedCategoryName(child, lang)}
                </Link>
              ))}
            </div>
          </section>
        )}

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
