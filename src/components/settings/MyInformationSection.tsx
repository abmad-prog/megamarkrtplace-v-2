import { ExportDataSection } from "@/components/ExportDataSection";
import { useI18n } from "@/lib/i18n";

// My Information section: explains the data export and lets the user download it.
export function MyInformationSection(): React.JSX.Element {
  const { t } = useI18n();
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          {t("settingsSectionInformation")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{t("myInformationBody")}</p>
      </div>
      <ExportDataSection />
    </div>
  );
}
