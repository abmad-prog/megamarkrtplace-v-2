import { lazy, Suspense, useState } from "react";
import { CheckCircle2, Clock, Mail, Smartphone, XCircle } from "lucide-react";
import { toast } from "sonner";
import { TrustBadges } from "@/components/TrustBadges";
import { supabase } from "@/integrations/supabase/client";
import { useMyAccount } from "@/lib/account-type";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

const VerifyPhoneModal = lazy(async () => {
  const mod = await import("@/components/VerifyPhoneModal");
  return { default: mod.VerifyPhoneModal };
});

type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

function statusCopy(t: ReturnType<typeof useI18n>["t"], status: VerificationStatus): string {
  if (status === "verified") {
    return t("verificationStatusVerified");
  }
  if (status === "pending") {
    return t("verificationStatusPending");
  }
  if (status === "rejected") {
    return t("verificationStatusRejected");
  }
  return t("verificationStatusUnverified");
}

function StatusBanner({ status }: { status: VerificationStatus }): React.JSX.Element {
  const { t } = useI18n();
  const tone =
    status === "verified"
      ? "bg-status-success/12 text-status-success"
      : status === "rejected"
        ? "bg-status-error/12 text-status-error"
        : status === "pending"
          ? "bg-secondary text-brand-pink"
          : "bg-muted text-muted-foreground";
  const Icon = status === "verified" ? CheckCircle2 : status === "rejected" ? XCircle : Clock;
  return (
    <div className="flex items-center gap-3">
      <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>
        <Icon size={20} />
      </span>
      <div>
        <p className="text-xs text-muted-foreground">{t("verificationStatusLabel")}</p>
        <p className="font-bold">{statusCopy(t, status)}</p>
      </div>
    </div>
  );
}

// Verification screen that adapts to the real account type.
export function AccountVerificationSection(): React.JSX.Element {
  const { accountType, isLoading } = useMyAccount();

  if (isLoading || accountType === null) {
    return (
      <div className="space-y-3">
        <div className="h-28 rounded-3xl bg-muted animate-pulse" />
        <div className="h-48 rounded-3xl bg-muted animate-pulse" />
      </div>
    );
  }

  if (accountType === "individual") {
    return <IndividualVerification />;
  }

  return <IndividualVerification />;
}

function RequirementRow({ done, label }: { done: boolean; label: string }): React.JSX.Element {
  return (
    <li className="flex items-start gap-2.5 text-sm">
      {done ? (
        <CheckCircle2 size={17} className="text-status-success shrink-0 mt-0.5" />
      ) : (
        <Clock size={17} className="text-muted-foreground shrink-0 mt-0.5" />
      )}
      <span className={done ? "text-muted-foreground line-through" : ""}>{label}</span>
    </li>
  );
}

function IndividualVerification(): React.JSX.Element {
  const { t } = useI18n();
  const { email, profile, refreshProfile } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const emailVerified = profile?.email_verified === true;
  const phoneVerified = profile?.phone_verified === true;
  const verifiedCount = (emailVerified ? 1 : 0) + (phoneVerified ? 1 : 0);
  const status: VerificationStatus =
    verifiedCount === 2 ? "verified" : verifiedCount === 1 ? "pending" : "unverified";

  async function resendEmail(): Promise<void> {
    if (email === null) {
      return;
    }
    setSending(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/settings?section=verification` },
    });
    setSending(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(t("verificationEmailSent", { email }));
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          {t("settingsSectionVerification")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{t("verificationIndividualNote")}</p>
      </div>

      <section className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <StatusBanner status={status} />
          <TrustBadges emailVerified={emailVerified} phoneVerified={phoneVerified} />
        </div>
        <div className="rounded-2xl bg-muted border border-border p-4 space-y-2">
          <p className="text-sm font-bold">{t("verificationRequirements")}</p>
          <p className="text-xs text-muted-foreground">{t("verificationSubtitle")}</p>
          <ul className="space-y-2 pt-1">
            <RequirementRow done={emailVerified} label={t("verificationReqEmail")} />
            <RequirementRow done={phoneVerified} label={t("verificationReqPhone")} />
          </ul>
        </div>
      </section>

      <section className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-card space-y-4">
        <div>
          <h2 className="text-lg font-bold">{t("verificationTitle")}</h2>
          <p className="text-xs text-muted-foreground mt-1">{t("verificationSubtitle")}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-border p-4 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-full bg-status-info/12 text-status-info flex items-center justify-center shrink-0">
                <Mail size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{t("verifyEmailOption")}</p>
                <p
                  className={
                    emailVerified
                      ? "text-[11px] font-semibold text-status-info"
                      : "text-[11px] text-muted-foreground"
                  }
                >
                  {emailVerified ? t("emailVerifiedLabel") : t("emailNotVerifiedLabel")}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">{t("emailVerificationHint")}</p>
            {!emailVerified && (
              <button
                type="button"
                disabled={sending || email === null}
                onClick={() => void resendEmail()}
                className="h-10 w-full rounded-xl border border-border text-xs font-semibold hover:bg-muted disabled:opacity-60"
              >
                {sending ? t("sendingCode") : t("resendVerificationEmail")}
              </button>
            )}
          </div>

          <div className="rounded-2xl border border-border p-4 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-9 h-9 rounded-full bg-status-success/12 text-status-success flex items-center justify-center shrink-0">
                <Smartphone size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{t("verifyPhoneOption")}</p>
                <p
                  className={
                    phoneVerified
                      ? "text-[11px] font-semibold text-status-success"
                      : "text-[11px] text-muted-foreground"
                  }
                >
                  {phoneVerified ? t("phoneVerifiedLabel") : t("phoneNotVerifiedLabel")}
                </p>
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">{t("phoneVerificationHint")}</p>
            <button
              type="button"
              onClick={() => {
                setModalOpen(true);
              }}
              className="h-10 w-full rounded-xl bg-brand-gradient text-xs font-semibold text-primary-foreground"
            >
              {phoneVerified ? t("verifyPhoneOption") : t("sendCode")}
            </button>
          </div>
        </div>
      </section>

      {modalOpen && (
        <Suspense fallback={null}>
          <VerifyPhoneModal
            open={modalOpen}
            onOpenChange={setModalOpen}
            initialPhone={profile?.phone ?? ""}
            onVerified={() => {
              void refreshProfile();
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
