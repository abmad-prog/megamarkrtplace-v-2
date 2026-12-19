import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import type { InvoiceLineInput } from "@/lib/invoice";

interface InvoiceLinesEditorProps {
  lines: ReadonlyArray<InvoiceLineInput>;
  onUpdate: (index: number, patch: Partial<InvoiceLineInput>) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

/**
 * The item lines of a new invoice.
 * @param {InvoiceLinesEditorProps} props Component props.
 * @param lines The lines value.
 * @param onUpdate Handles the Update action.
 * @param onAdd Handles the Add action.
 * @param onRemove Handles the Remove action.
 * @returns The editor element.
 */
export function InvoiceLinesEditor({
  lines,
  onUpdate,
  onAdd,
  onRemove,
}: InvoiceLinesEditorProps): React.JSX.Element {
  const { t } = useI18n();

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold">{t("invoiceItems")}</h3>
      {lines.map((line, index) => (
        <div key={index} className="grid gap-2 sm:grid-cols-[1fr_90px_130px_auto]">
          <Input
            placeholder={t("invoiceLineDescription")}
            value={line.description}
            onChange={(event) =>{  onUpdate(index, { description: event.target.value }); }}
          />
          <Input
            type="number"
            min="1"
            step="1"
            aria-label={t("invoiceLineQty")}
            value={line.quantity}
            onChange={(event) =>{  onUpdate(index, { quantity: Number(event.target.value) }); }}
          />
          <Input
            type="number"
            min="0"
            step="0.01"
            aria-label={t("invoiceLineUnitPrice")}
            placeholder={t("invoiceLineUnitPrice")}
            value={line.unitPrice}
            onChange={(event) =>{  onUpdate(index, { unitPrice: Number(event.target.value) }); }}
          />
          <Button
            type="button"
            variant="outline"
            aria-label={t("invoiceRemoveLine")}
            onClick={() =>{  onRemove(index); }}
          >
            <Trash2 size={16} />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        className="inline-flex items-center gap-2"
        onClick={onAdd}
      >
        <Plus size={16} /> {t("invoiceAddLine")}
      </Button>
    </div>
  );
}
