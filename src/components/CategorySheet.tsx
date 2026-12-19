import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LayoutGrid, Tag } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { childrenOf } from "@/lib/category-tree";
import { fetchAllCategories, getLocalizedCategoryName } from "@/lib/marketplace";
import type { CategoryWithCount } from "@/lib/marketplace";
import type { Language } from "@/lib/i18n";
import { CATEGORY_ICONS } from "./CategoryCard";

export function CategorySheet({
  open,
  onOpenChange,
  categories,
  lang,
  isRtl,
  allLabel,
  browseLabel,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  categories: Array<CategoryWithCount>;
  lang: Language;
  isRtl: boolean;
  allLabel: string;
  browseLabel: string;
}): React.JSX.Element {
  const { data: allCategories = [] } = useQuery({
    queryKey: ["categories", "all", "active"],
    queryFn: () => fetchAllCategories(),
    enabled: open,
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isRtl ? "left" : "right"}
        className="flex h-full flex-col w-[86vw] sm:max-w-sm p-0"
      >
        <SheetHeader className="shrink-0 px-5 pt-5 pb-3 border-b border-border text-start">
          <SheetTitle className="text-start">{browseLabel}</SheetTitle>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain py-2">
          <Link
            to="/search"
            search={{}}
            onClick={() => {
              onOpenChange(false);
            }}
            className="flex items-center gap-3 px-5 py-3 text-sm font-semibold text-foreground hover:bg-muted"
          >
            <LayoutGrid size={20} className="text-brand-pink" />
            {allLabel}
          </Link>
          {categories.map((cat) => {
            const Icon = CATEGORY_ICONS.get(cat.icon) ?? Tag;
            const children = childrenOf(allCategories, cat.id);
            return (
              <div key={cat.id} className="border-t border-border/60">
                <Link
                  to="/search"
                  search={{ category: cat.slug }}
                  onClick={() => {
                    onOpenChange(false);
                  }}
                  className="flex items-center justify-between gap-2 px-5 pt-3 pb-1 text-sm font-semibold text-foreground hover:text-brand-pink"
                >
                  <span className="inline-flex items-center gap-3">
                    <Icon size={20} className="text-brand-pink" />
                    {getLocalizedCategoryName(cat, lang)}
                  </span>
                  <span className="text-xs text-muted-foreground">{cat.adCount}</span>
                </Link>
                {children.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 px-5 pb-3 ps-12">
                    {children.map((child) => (
                      <Link
                        key={child.id}
                        to="/search"
                        search={{ category: cat.slug, sub: child.slug }}
                        onClick={() => {
                          onOpenChange(false);
                        }}
                        className="rounded-full border border-border bg-card px-2.5 py-1 text-[11px] text-muted-foreground hover:border-brand-pink hover:text-brand-pink"
                      >
                        {getLocalizedCategoryName(child, lang)}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
