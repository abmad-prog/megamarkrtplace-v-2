import { createFileRoute } from "@tanstack/react-router";
import { PublicShell } from "@/components/PublicShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/legal")({
  head: () => ({
    meta: [
      { title: "Terms & Privacy — MEGA Marketplace Algeria" },
      {
        name: "description",
        content: "Terms of use and privacy policy for MEGA Marketplace Algeria.",
      },
      { property: "og:title", content: "Terms & Privacy — MEGA Marketplace" },
      { property: "og:description", content: "Read our terms of service and privacy guidelines." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LegalPage,
});

function LegalPage(): React.JSX.Element {
  const { t } = useI18n();
  return (
    <PublicShell>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-card border border-border rounded-3xl p-7 sm:p-10 shadow-card space-y-6">
          <h1 className="text-3xl font-extrabold">{t("legalTitle")}</h1>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">{t("legalRulesTitle")}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{t("legalRulesBody")}</p>
          </section>
          <section className="space-y-2">
            <h2 className="text-lg font-bold">{t("legalPrivacyTitle")}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{t("legalPrivacyBody")}</p>
          </section>
        </div>
      </div>
    </PublicShell>
  );
}
