import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";
import type { ReportReason } from "@/lib/marketplace";

const REPORT_REASONS: Array<{ value: ReportReason; key: TranslationKey }> = [
  { value: "SPAM", key: "reasonSpam" },
  { value: "FRAUD", key: "reasonFraud" },
  { value: "INAPPROPRIATE", key: "reasonInappropriate" },
  { value: "FAKE_LISTING", key: "reasonFakeListing" },
  { value: "HARASSMENT", key: "reasonHarassment" },
  { value: "OTHER", key: "reasonOther" },
];

function isReportReason(value: string): value is ReportReason {
  return REPORT_REASONS.some((option) => option.value === value);
}

interface ChatReportDialogProps {
  open: boolean;
  sending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (reason: ReportReason, details: string) => Promise<void>;
}

/**
 * Report form for the chat partner.
 * @param {ChatReportDialogProps} props Component props.
 * @param open The open value.
 * @param sending The sending value.
 * @param onOpenChange Handles the OpenChange action.
 * @param onSubmit Handles the Submit action.
 * @returns The dialog element.
 */
export function ChatReportDialog({
  open,
  sending,
  onOpenChange,
  onSubmit,
}: ChatReportDialogProps): React.JSX.Element {
  const { t } = useI18n();
  const [reason, setReason] = useState<ReportReason>("SPAM");
  const [details, setDetails] = useState("");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("reportChatTitle")}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1.5">{t("reportReasonLabel")}</label>
            <select
              value={reason}
              onChange={(e) => {
                if (isReportReason(e.target.value)) {
                  setReason(e.target.value);
                }
              }}
              className="w-full h-11 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
            >
              {REPORT_REASONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.key)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">
              {t("reportDetailsLabel")}
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => {
                setDetails(e.target.value);
              }}
              className="w-full p-3 rounded-xl bg-muted border border-border text-sm outline-none"
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              onOpenChange(false);
            }}
          >
            {t("cancel")}
          </Button>
          <Button
            type="button"
            disabled={sending}
            onClick={() => {
              void onSubmit(reason, details);
            }}
          >
            {t("sendReport")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
