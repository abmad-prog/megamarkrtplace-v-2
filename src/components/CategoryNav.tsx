import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, ChevronLeft, ChevronRight, LayoutGrid, Tag } from "lucide-react";
import { getSpecFields, specFieldLabel, specOptionLabel } from "@/lib/category-fields";
import { useI18n } from "@/lib/i18n";
import { fetchCategories, getLocalizedCategoryName } from "@/lib/marketplace";
import type { CategoryWithCount } from "@/lib/marketplace";
import { cn } from "@/lib/utils";
import { CATEGORY_ICONS } from "./CategoryCard";

const CategorySheet = lazy(async () => {
  const mod = await import("./CategorySheet");
  return { default: mod.CategorySheet };
});

/**
 * Select-type spec fields of a category, used as the hover groups.
 * @param category Category to inspect.
 * @returns Up to four select fields with options.
 */
function groupsOf(category: CategoryWithCount): ReturnType<typeof getSpecFields> {
  return getSpecFields(category.slug)
    .filter((field) => field.type === "select" && (field.options?.length ?? 0) > 0)
    .slice(0, 4);
}

function ScrollArrow({
  side,
  label,
  onClick,
}: {
  side: "start" | "end";
  label: string;
  onClick: () => void;
}): React.JSX.Element {
  const Icon = side === "start" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-8 shrink-0 items-center justify-center self-center rounded-full bg-card text-brand-pink shadow-card ring-1 ring-border transition-colors hover:bg-muted"
    >
      <Icon size={18} className="rtl:rotate-180" />
    </button>
  );
}

const CHIP =
  "inline-flex h-12 shrink-0 items-center gap-1.5 whitespace-nowrap px-2 text-[13px] font-medium text-foreground/85 transition-colors hover:text-brand-pink";

const ALL_BUTTON =
  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-brand-gradient px-3 text-xs font-bold text-primary-foreground shadow-card transition-opacity hover:opacity-95";

export function CategoryNav(): React.JSX.Element {
  const { lang, t, isRtl } = useI18n();
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState({ start: false, end: false });

  // Shows an arrow only on the side that still has hidden categories.
  useEffect(() => {
    const element = scrollRef.current;
    if (element === null) {
      return () => {
        // no-op
      };
    }
    const update = (): void => {
      const remaining = element.scrollWidth - element.clientWidth;
      const position = Math.abs(element.scrollLeft);
      const start = position > 4;
      const end = remaining > 4 && position < remaining - 4;
      setHidden((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
    };
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [categories]);

  function scrollCategories(sign: 1 | -1): void {
    const element = scrollRef.current;
    if (element === null) {
      return;
    }
    const step = Math.max(180, element.clientWidth * 0.7);
    element.scrollBy({ left: (isRtl ? -1 : 1) * sign * step, behavior: "smooth" });
  }

  const openCategory = categories.find((cat) => cat.slug === openSlug) ?? null;
  const openGroups = openCategory === null ? [] : groupsOf(openCategory);

  const endFade = isRtl
    ? "linear-gradient(to left, transparent, var(--card))"
    : "linear-gradient(to right, transparent, var(--card))";
  const startFade = isRtl
    ? "linear-gradient(to right, transparent, var(--card))"
    : "linear-gradient(to left, transparent, var(--card))";

  return (
    <nav
      aria-label={t("browseByCategory")}
      className="sticky top-[112px] z-40 w-full border-b border-border bg-card lg:top-[72px]"
      onMouseLeave={() => {
        setOpenSlug(null);
      }}
    >
      <div className="flex h-12 items-center gap-2 px-3 sm:px-5 lg:px-6">
        <button
          type="button"
          onClick={() => {
            setSheetOpen(true);
          }}
          className={cn(ALL_BUTTON, "md:hidden")}
        >
          <LayoutGrid size={15} />
          {t("allShort")}
        </button>
        <Link to="/search" search={{}} className={cn(ALL_BUTTON, "hidden md:inline-flex")}>
          <LayoutGrid size={15} />
          {t("allCategories")}
        </Link>

        <span aria-hidden="true" className="h-6 w-px shrink-0 bg-border" />

        {sheetOpen && (
          <Suspense fallback={null}>
            <CategorySheet
              open={sheetOpen}
              onOpenChange={setSheetOpen}
              categories={categories}
              lang={lang}
              isRtl={isRtl}
              allLabel={t("allCategories")}
              browseLabel={t("browseByCategory")}
            />
          </Suspense>
        )}

        {hidden.start && (
          <ScrollArrow
            side="start"
            label={t("scrollCategoriesBack")}
            onClick={() => {
              scrollCategories(-1);
            }}
          />
        )}

        <div className="relative min-w-0 flex-1">
          {hidden.start && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 start-0 z-10 w-8"
              style={{ backgroundImage: startFade }}
            />
          )}
          <div
            ref={scrollRef}
            className="no-scrollbar flex h-12 min-w-0 items-stretch gap-1 overflow-x-auto"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className="h-4 w-24 animate-pulse rounded bg-muted" />
                ))}
              </span>
            ) : (
              categories.map((cat) => {
                const Icon = CATEGORY_ICONS.get(cat.icon) ?? Tag;
                const isOpen = openSlug === cat.slug;
                return (
                  <Link
                    key={cat.id}
                    to="/c/$slug"
                    params={{ slug: cat.slug }}
                    onMouseEnter={() => {
                      setOpenSlug(cat.slug);
                    }}
                    onFocus={() => {
                      setOpenSlug(cat.slug);
                    }}
                    className={cn(CHIP, isOpen && "text-brand-pink")}
                  >
                    <Icon size={19} className="text-brand-pink" />
                    <span>{getLocalizedCategoryName(cat, lang)}</span>
                  </Link>
                );
              })
            )}
          </div>
          {hidden.end && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 end-0 z-10 w-10"
              style={{ backgroundImage: endFade }}
            />
          )}
        </div>

        {hidden.end && (
          <ScrollArrow
            side="end"
            label={t("scrollCategoriesMore")}
            onClick={() => {
              scrollCategories(1);
            }}
          />
        )}
      </div>

      {openCategory !== null && (
        <div className="absolute inset-x-0 top-full z-40 hidden border-b border-border bg-card shadow-card-hover md:block">
          <div className="grid w-full gap-8 px-4 py-6 sm:px-6 lg:grid-cols-[260px_1fr] lg:px-8">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                {(() => {
                  const Icon = CATEGORY_ICONS.get(openCategory.icon) ?? Tag;
                  return (
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-pink/10">
                      <Icon size={22} className="text-brand-pink" />
                    </span>
                  );
                })()}
                <div>
                  <p className="text-base font-bold text-foreground">
                    {getLocalizedCategoryName(openCategory, lang)}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("browseAds")}</p>
                </div>
              </div>
              <Link
                to="/search"
                search={{ category: openCategory.slug }}
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-pink hover:underline"
              >
                {t("viewAll")} <ArrowRight size={15} className="rtl:rotate-180" />
              </Link>
            </div>

            {openGroups.length === 0 ? (
              <div className="grid grid-cols-2 content-start gap-2 sm:grid-cols-3">
                {[
                  {
                    label: t("conditionNew"),
                    search: { category: openCategory.slug, condition: "NEW" },
                  },
                  {
                    label: t("conditionUsed"),
                    search: { category: openCategory.slug, condition: "USED" },
                  },
                  { label: t("negotiable"), search: { category: openCategory.slug, negotiable: true } },
                ].map((item) => (
                  <Link
                    key={item.label}
                    to="/search"
                    search={item.search}
                    className="text-sm text-muted-foreground hover:text-brand-pink"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
                {openGroups.map((field) => (
                  <div key={field.key}>
                    <p className="mb-2 text-xs font-bold tracking-wide text-muted-foreground uppercase">
                      {specFieldLabel(field, lang)}
                    </p>
                    <ul className="space-y-1.5">
                      {(field.options ?? []).slice(0, 7).map((option) => (
                        <li key={option[0]}>
                          <Link
                            to="/search"
                            search={{
                              category: openCategory.slug,
                              specs: { [field.key]: option[0] },
                            }}
                            className="block text-sm text-muted-foreground hover:text-brand-pink"
                          >
                            {specOptionLabel(field, option[0], lang)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
