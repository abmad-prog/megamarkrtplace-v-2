import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/DashboardShell";
import { DeleteAccountSection } from "@/components/DeleteAccountSection";
import { z } from "zod";
import { SettingsSidebar } from "@/components/settings/SettingsSidebar";
import { SETTINGS_SECTIONS } from "@/components/settings/settings-sections";
import type { SettingsSection } from "@/components/settings/settings-sections";
import { AccountVerificationSection } from "@/components/settings/AccountVerificationSection";
import { BlockedUsersSection } from "@/components/settings/BlockedUsersSection";
import { MyInformationSection } from "@/components/settings/MyInformationSection";
import { SecuritySection } from "@/components/settings/SecuritySection";
import { useI18n } from "@/lib/i18n";

const settingsSearchSchema = z.object({
  section: z.enum(SETTINGS_SECTIONS).optional(),
});

export const Route = createFileRoute("/_authenticated/settings")({
  validateSearch: (input) => settingsSearchSchema.parse(input),
  head: () => ({
    meta: [
      { title: "Settings — MEGA Marketplace" },
      {
        name: "description",
        content: "Manage your MEGA Marketplace account, security and privacy settings.",
      },
      { property: "og:title", content: "Settings — MEGA Marketplace" },
      { property: "og:description", content: "Account settings for MEGA Marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage(): React.JSX.Element {
  const { t } = useI18n();
  const search = Route.useSearch();
  const section: SettingsSection = search.section ?? "verification";

  return (
    <DashboardShell wide>
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
        <SettingsSidebar active={section} />
        <div className="flex-1 min-w-0 w-full space-y-6">
          <div className="hidden lg:block">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t("settings")}</h1>
            <p className="text-sm text-muted-foreground mt-1">{t("settingsSubtitle")}</p>
          </div>
          {section === "verification" && <AccountVerificationSection />}
          {section === "security" && <SecuritySection />}
          {section === "information" && <MyInformationSection />}
          {section === "blocked" && <BlockedUsersSection />}
          {section === "delete" && (
            <div className="max-w-3xl">
              <DeleteAccountSection />
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
