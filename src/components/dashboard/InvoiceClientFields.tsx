import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { TVA_LABEL_KEY, TVA_RATES } from '@/lib/invoice';
import type { TvaRate } from '@/lib/invoice';

export interface InvoiceClientDraft {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  clientAddress: string;
  issueDate: string;
  tvaRate: TvaRate;
}

interface InvoiceClientFieldsProps {
  value: InvoiceClientDraft;
  onChange: (patch: Partial<InvoiceClientDraft>) => void;
}

/**
 * Client details and the TVA rate of a new invoice.
 * @param {InvoiceClientFieldsProps} props Component props.
 * @param value The value value.
 * @param onChange Handles the Change action.
 * @returns The rendered fields.
 */
export function InvoiceClientFields({
  value,
  onChange,
}: InvoiceClientFieldsProps): React.JSX.Element {
  const { t } = useI18n();

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-1.5">
        <Label htmlFor="client-name">{t("invoiceClientName")}</Label>
        <Input
          id="client-name"
          value={value.clientName}
          onChange={(event) =>{  onChange({ clientName: event.target.value }); }}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="client-phone">{t("invoiceClientPhone")}</Label>
        <Input
          id="client-phone"
          value={value.clientPhone}
          onChange={(event) =>{  onChange({ clientPhone: event.target.value }); }}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="client-email">{t("invoiceClientEmail")}</Label>
        <Input
          id="client-email"
          value={value.clientEmail}
          onChange={(event) =>{  onChange({ clientEmail: event.target.value }); }}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="client-address">{t("invoiceClientAddress")}</Label>
        <Input
          id="client-address"
          value={value.clientAddress}
          onChange={(event) =>{  onChange({ clientAddress: event.target.value }); }}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="issue-date">{t("invoiceIssueDate")}</Label>
        <Input
          id="issue-date"
          type="date"
          value={value.issueDate}
          onChange={(event) =>{  onChange({ issueDate: event.target.value }); }}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tva-rate">{t("invoiceTvaRate")}</Label>
        <select
          id="tva-rate"
          value={value.tvaRate}
          onChange={(event) => {
            const next = TVA_RATES.find((rate) => String(rate) === event.target.value) ?? 0;
            onChange({ tvaRate: next });
          }}
          className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-xs"
        >
          {TVA_RATES.map((rate) => (
            <option key={rate} value={rate}>
              {t(TVA_LABEL_KEY[rate])}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
