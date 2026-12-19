import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Check, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { CATEGORY_ICONS } from "@/components/CategoryCard";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  createAccount,
  fetchCategories,
  getLocalizedCategoryName,
  saveOnboarding,
} from "@/lib/marketplace";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Welcome — MEGA Marketplace" },
      {
        name: "description",
        content: "Set up your MEGA Marketplace account and personalize your feed.",
      },
    ],
  }),
  component: OnboardingPage,
});

const LANGUAGES = [
  { code: "ar", label: "العربية" },
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
] as const;

function OnboardingPage(): React.JSX.Element {
  const { lang, setLang, t } = useI18n();
  const { userId, profile, isLoading, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Array<string>>([]);
  const [saving, setSaving] = useState(false);

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  });

  useEffect(() => {
    if (!isLoading && profile?.onboarding_completed === true) {
      void navigate({ to: "/", replace: true });
    }
  }, [isLoading, navigate, profile?.onboarding_completed]);

  async function finish(favoriteCategories: Array<string>): Promise<void> {
    if (userId === null) {
      return;
    }
    setSaving(true);
    try {
      await saveOnboarding(userId, "individual", favoriteCategories);
      const displayName = profile?.name ?? "Account";
      await createAccount(userId, "individual", displayName);
      await refreshProfile();
      toast.success(t("onboardingSaved"));
      void navigate({ to: "/", replace: true });
    } catch {
      toast.error(t("onboardingError"));
    } finally {
      setSaving(false);
    }
  }

  function toggleCategory(slug: string): void {
    setSelected((current) =>
      current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug],
    );
  }

  return (
    <div className="min-h-screen bg-surface-soft flex flex-col">
      <header className="bg-brand-gradient px-5 py-5 sm:px-10 sm:py-6">
        <div className="flex w-full items-center justify-between gap-4">
          <Logo variant="white" />
          <span className="rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-semibold text-primary-foreground">
            1 / 1
          </span>
        </div>
      </header>

      <main className="w-full flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <div className="mb-7 flex flex-wrap items-center justify-center gap-2">
          {LANGUAGES.map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => {
                setLang(item.code);
              }}
              aria-pressed={lang === item.code}
              className={cn(
                "rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors",
                lang === item.code
                  ? "border-brand-pink bg-brand-pink/10 text-brand-pink"
                  : "border-border bg-card text-muted-foreground hover:border-brand-pink/60 hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <section className="space-y-4 pb-2">
          <div className="space-y-1.5 text-start">
            <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              {t("onboardingInterestsTitle")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t("onboardingInterestsSubtitle")}
            </p>
          </div>

          <div className="mt-12 grid grid-cols-3 gap-3 sm:mt-16 sm:grid-cols-4 lg:grid-cols-6">
            {categories.map((category) => {
              const Icon = CATEGORY_ICONS.get(category.icon) ?? UserRound;
              const active = selected.includes(category.slug);
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    toggleCategory(category.slug);
                  }}
                  className={`relative flex flex-col items-center gap-3 rounded-2xl border p-4 text-center transition-all ${
                    active
                      ? "border-brand-pink bg-brand-pink/5 shadow-card"
                      : "border-border bg-card hover:border-brand-pink/60"
                  }`}
                >
                  {active && (
                    <span className="absolute end-2 top-2 flex size-5 items-center justify-center rounded-full bg-brand-pink text-primary-foreground">
                      <Check size={12} />
                    </span>
                  )}
                  <span
                    className={`flex size-12 items-center justify-center rounded-xl ${
                      active
                        ? "bg-brand-gradient text-primary-foreground"
                        : "bg-muted text-brand-pink"
                    }`}
                  >
                    <Icon size={22} />
                  </span>
                  <span className="text-sm font-semibold leading-tight text-foreground">
                    {getLocalizedCategoryName(category, lang)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-2 border-t border-border bg-surface-soft/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
            <button
              type="button"
              disabled={saving}
              onClick={() => {
                if (selected.length === 0) {
                  toast.error(t("onboardingPickCategory"));
                  return;
                }
                void finish(selected);
              }}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 text-sm font-semibold text-primary-foreground shadow-card hover:opacity-95 disabled:opacity-60"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : null}
              {saving ? t("onboardingSaving") : t("onboardingConfirm")}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
