import { BadgeCheck, Mail, Smartphone } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface TrustBadgesProps {
  emailVerified?: boolean | null | undefined;
  phoneVerified?: boolean | null | undefined;
  /** Short labels for tight card layouts. */
  compact?: boolean;
  className?: string;
}

// Trust badges for sellers: green phone, blue email, gold when both are checked.
export function TrustBadges({
  emailVerified = false,
  phoneVerified = false,
  compact = false,
  className,
}: TrustBadgesProps): React.JSX.Element | null {
  const { t } = useI18n();
  const phone = phoneVerified === true;
  const email = emailVerified === true;
  if (!phone && !email) {
    return null;
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {phone && (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full bg-status-success/12 font-semibold text-status-success",
            compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[11px]",
          )}
        >
          <Smartphone size={compact ? 10 : 12} aria-hidden />
          {compact ? t("trustPhoneShort") : t("trustPhone")}
        </span>
      )}
      {email && (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full bg-status-info/12 font-semibold text-status-info",
            compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[11px]",
          )}
        >
          <Mail size={compact ? 10 : 12} aria-hidden />
          {compact ? t("trustEmailShort") : t("trustEmail")}
        </span>
      )}
      {phone && email && (
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full bg-brand-gradient font-semibold text-primary-foreground",
            compact ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[11px]",
          )}
        >
          <BadgeCheck size={compact ? 10 : 12} aria-hidden />
          {compact ? t("trustFullShort") : t("trustFull")}
        </span>
      )}
    </div>
  );
}
