import { Link } from "@tanstack/react-router";
import { Ban, FileCheck, Info, Lock, Trash2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";
import type { SettingsSection } from "./settings-sections";

interface SettingsItem {
  id: SettingsSection;
  labelKey: TranslationKey;
  icon: typeof FileCheck;
}

const ITEMS: ReadonlyArray<SettingsItem> = [
  { id: "verification", labelKey: "settingsSectionVerification", icon: FileCheck },
  { id: "security", labelKey: "settingsSectionSecurity", icon: Lock },
  { id: "information", labelKey: "settingsSectionInformation", icon: Info },
  { id: "blocked", labelKey: "settingsSectionBlocked", icon: Ban },
  { id: "delete", labelKey: "settingsSectionDelete", icon: Trash2 },
];

// Second column of the dashboard on settings pages. The main sidebar stays first.
export function SettingsSidebar({ active }: { active: SettingsSection }): React.JSX.Element {
  const { t } = useI18n();
  return (
    <aside className="w-full lg:w-64 shrink-0 lg:sticky lg:top-6">
      <div className="bg-card border border-border rounded-3xl p-3 shadow-card">
        <p className="hidden lg:block px-3 pt-2 pb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("settings")}
        </p>
        <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
          {ITEMS.map((item) => {
            const isActive = item.id === active;
            return (
              <Link
                key={item.id}
                to="/settings"
                search={{ section: item.id }}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "shrink-0 lg:w-full inline-flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold bg-secondary text-brand-pink"
                    : "shrink-0 lg:w-full inline-flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-foreground/75 hover:bg-muted"
                }
              >
                <item.icon size={18} className={isActive ? "text-brand-pink" : ""} />
                <span className="whitespace-nowrap">{t(item.labelKey)}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
