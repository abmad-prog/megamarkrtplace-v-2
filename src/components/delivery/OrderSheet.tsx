import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useI18n } from "@/lib/i18n";
import { OrderWizard } from "@/components/delivery/OrderWizard";

export function OrderSheet({
  adId,
  open,
  onOpenChange,
}: {
  adId: string | null;
  open: boolean;
  onOpenChange: (value: boolean) => void;
}): React.JSX.Element {
  const { lang, t } = useI18n();
  const isRtl = lang === "ar";
  if (adId === null) {
    return <></>;
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={isRtl ? "left" : "right"}
        className="w-full sm:max-w-lg p-0 overflow-y-auto"
      >
        <SheetHeader className="px-5 pt-5 pb-3 border-b border-border text-start">
          <SheetTitle className="text-start">{t("orderFormTitle")}</SheetTitle>
        </SheetHeader>
        <div className="p-4 sm:p-5">
          <OrderWizard adId={adId} embedded onClose={() =>{  onOpenChange(false); }} />
        </div>
      </SheetContent>
    </Sheet>
  );
}