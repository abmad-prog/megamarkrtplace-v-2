import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, MessageCircle, PlusCircle, ShieldCheck } from "lucide-react";
import { PublicShell } from "@/components/PublicShell";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/how-it-works")({
  head: () => ({
    meta: [
      { title: "How It Works — MEGA Marketplace Algeria" },
      {
        name: "description",
        content:
          "Learn how to buy and sell safely across Algeria's 69 Wilayas on MEGA Marketplace.",
      },
      { property: "og:title", content: "How It Works — MEGA Marketplace" },
      {
        property: "og:description",
        content: "Post ads, chat with sellers, and pay safely in DZD.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HowItWorksPage,
});

function HowItWorksPage(): React.JSX.Element {
  const { t } = useI18n();
  const steps = [
    { icon: PlusCircle, title: t("hiwStep1Title"), desc: t("hiwStep1Desc") },
    { icon: MessageCircle, title: t("hiwStep2Title"), desc: t("hiwStep2Desc") },
    { icon: CheckCircle2, title: t("hiwStep3Title"), desc: t("hiwStep3Desc") },
  ];

  return (
    <PublicShell>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="text-center max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-extrabold">{t("hiwTitle")}</h1>
          <p className="text-muted-foreground mt-3">{t("hiwSubtitle")}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step) => (
            <div
              key={step.title}
              className="bg-card border border-border rounded-3xl p-6 shadow-card space-y-3"
            >
              <div className="w-12 h-12 rounded-2xl bg-brand-gradient text-primary-foreground flex items-center justify-center">
                <step.icon size={24} />
              </div>
              <h2 className="text-lg font-bold">{step.title}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ShieldCheck size={28} className="text-brand-pink shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold">{t("hiwSafetyTitle")}</h3>
              <p className="text-sm text-muted-foreground mt-1">{t("hiwSafetyDesc")}</p>
            </div>
          </div>
          <Link
            to="/dashboard/create"
            className="shrink-0 px-5 py-3 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold"
          >
            {t("postAd")}
          </Link>
        </div>
      </div>
    </PublicShell>
  );
}
