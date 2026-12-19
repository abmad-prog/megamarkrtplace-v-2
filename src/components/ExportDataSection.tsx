import { useState } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { exportMyAccountData } from "@/lib/account-deletion";
import { useI18n } from "@/lib/i18n";

// Lets a signed-in user download a JSON copy of their data.
export function ExportDataSection(): React.JSX.Element {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);

  async function handleExport(): Promise<void> {
    setBusy(true);
    try {
      await exportMyAccountData();
      toast.success(t("exportDataSuccess"));
    } catch (error) {
      const raw = error instanceof Error ? error.message : "";
      toast.error(raw === "" ? t("exportDataFailed") : `${t("exportDataFailed")}: ${raw}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-card space-y-3">
      <p className="text-xs text-muted-foreground">{t("exportDataBody")}</p>
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleExport()}
        className="inline-flex items-center gap-2 px-6 h-11 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold disabled:opacity-60"
      >
        <Download size={17} />
        {busy ? t("updating") : t("exportDataButton")}
      </button>
    </section>
  );
}
