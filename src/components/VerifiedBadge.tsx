import { BadgeCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export interface SellerVerificationInfo {
  is_verified: boolean | null;
  account_type: string | null;
  email_verified?: boolean | null;
  phone_verified?: boolean | null;
}

/**
 * Individual sellers verify with email + phone.
 * Agencies, stores and service providers verify when an admin approves documents.
 * @param profile Seller profile to check.
 * @returns True when the seller is verified.
 */
export function isVerifiedSeller(
  profile: SellerVerificationInfo | null | undefined,
): boolean {
  if (profile === null || profile === undefined) {
    return false;
  }
  if (profile.account_type === "individual") {
    return profile.email_verified === true && profile.phone_verified === true;
  }
  return profile.is_verified === true;
}

interface VerifiedBadgeProps {
  size?: number;
  className?: string;
}

/**
 * Small verification mark shown next to a seller name.
 * @param {VerifiedBadgeProps} props Badge props.
 * @param size Icon size in pixels.
 * @param className Optional extra class names.
 * @returns The badge element.
 */
export function VerifiedBadge({ size = 14, className }: VerifiedBadgeProps): React.JSX.Element {
  const { t } = useI18n();
  return (
    <span
      title={t("verifiedBadge")}
      aria-label={t("verifiedBadge")}
      className={className ?? "inline-flex shrink-0 items-center text-status-info"}
    >
      <BadgeCheck size={size} aria-hidden />
    </span>
  );
}
