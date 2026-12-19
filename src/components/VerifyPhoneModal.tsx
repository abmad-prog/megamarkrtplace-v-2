import { useEffect, useState } from "react";
import { Smartphone } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { sendPhoneOtp, verifyPhoneOtp } from "@/lib/phone-verification.functions";

interface VerifyPhoneModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialPhone?: string;
  onVerified?: () => void;
}

const RESEND_SECONDS = 60;

// Phone verification: Algerian number, 6-digit code, 60 second resend timer.
export function VerifyPhoneModal({
  open,
  onOpenChange,
  initialPhone = "",
  onVerified,
}: VerifyPhoneModalProps): React.JSX.Element {
  const { t } = useI18n();
  const { refreshProfile } = useAuth();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState(initialPhone);
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep("phone");
      setPhone(initialPhone);
      setCode("");
      setDevCode(null);
      setErrorText(null);
      setSecondsLeft(0);
    }
  }, [open, initialPhone]);

  useEffect(() => {
    const id =
      secondsLeft > 0
        ? setInterval(() => {
            setSecondsLeft((value) => (value <= 1 ? 0 : value - 1));
          }, 1000)
        : null;
    return () => {
      if (id !== null) {
        clearInterval(id);
      }
    };
  }, [secondsLeft]);

  async function handleSend(): Promise<void> {
    setSending(true);
    setErrorText(null);
    try {
      const result = await sendPhoneOtp({ data: { phone } });
      if (result.error === "invalid_phone") {
        setErrorText(t("invalidAlgerianPhone"));
        return;
      }
      if (result.error === "rate_limited") {
        setSecondsLeft(result.retryAfterSeconds);
        toast.info(t("otpRateLimited", { seconds: result.retryAfterSeconds }));
        return;
      }
      if (!result.ok) {
        setErrorText(t("otpSendFailed"));
        return;
      }
      setStep("code");
      setCode("");
      setSecondsLeft(RESEND_SECONDS);
      setDevCode(result.devCode);
      if (result.devCode === null) {
        toast.success(t("otpSent"));
      } else {
        toast.info(t("devOtpHint", { code: result.devCode }));
      }
    } catch {
      setErrorText(t("otpSendFailed"));
    } finally {
      setSending(false);
    }
  }

  async function handleVerify(): Promise<void> {
    if (!/^\d{6}$/u.test(code)) {
      setErrorText(t("otpDigits"));
      return;
    }
    setVerifying(true);
    setErrorText(null);
    try {
      const result = await verifyPhoneOtp({ data: { phone, code } });
      if (result.ok) {
        await refreshProfile();
        toast.success(t("phoneVerifiedSuccess"));
        onVerified?.();
        onOpenChange(false);
        return;
      }
      if (result.error === "invalid_code") {
        setErrorText(t("otpInvalid"));
      } else if (result.error === "expired") {
        setErrorText(t("otpExpired"));
      } else if (result.error === "too_many_attempts") {
        setErrorText(t("otpTooMany"));
      } else if (result.error === "invalid_phone") {
        setErrorText(t("invalidAlgerianPhone"));
      } else {
        setErrorText(t("otpSendFailed"));
      }
    } catch {
      setErrorText(t("otpSendFailed"));
    } finally {
      setVerifying(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Smartphone size={18} className="text-status-success" />
            {t("verifyPhoneTitle")}
          </DialogTitle>
          <DialogDescription>{t("verifyPhoneSubtitle")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="verify-phone-input"
              className="mb-1.5 block text-xs font-semibold"
            >
              {t("phoneNumberLabel")}
            </label>
            <input
              id="verify-phone-input"
              type="tel"
              inputMode="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
              }}
              placeholder="+213 550 12 34 56"
              disabled={step === "code"}
              className="h-11 w-full rounded-xl border border-border bg-muted px-4 text-start text-sm outline-none focus:border-brand-pink disabled:opacity-70"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">{t("phoneFormatHint")}</p>
          </div>

          {step === "code" && (
            <div>
              <label
                htmlFor="verify-phone-code"
                className="mb-1.5 block text-xs font-semibold"
              >
                {t("otpLabel")}
              </label>
              <input
                id="verify-phone-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                dir="ltr"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replaceAll(/\D/gu, "").slice(0, 6));
                }}
                placeholder="000000"
                className="h-12 w-full rounded-xl border border-border bg-muted text-center text-lg font-bold tracking-[0.5em] outline-none focus:border-brand-pink"
              />
              {devCode !== null && (
                <p className="mt-2 rounded-lg bg-brand-pink/10 px-3 py-2 text-[11px] font-semibold text-brand-pink">
                  {t("devOtpHint", { code: devCode })}
                </p>
              )}
              <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                <span>{t("otpValidFor")}</span>
                <span>
                  {secondsLeft > 0
                    ? t("resendIn", { seconds: secondsLeft })
                    : t("resendReady")}
                </span>
              </div>
            </div>
          )}

          {errorText !== null && (
            <p role="alert" className="text-xs font-medium text-status-error">
              {errorText}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-xl"
              onClick={() => {
                onOpenChange(false);
              }}
            >
              {t("cancel")}
            </Button>
            {step === "phone" ? (
              <Button
                type="button"
                disabled={sending || phone.trim() === ""}
                onClick={() => void handleSend()}
                className="h-11 rounded-xl bg-brand-gradient text-primary-foreground"
              >
                {sending ? t("sendingCode") : t("sendCode")}
              </Button>
            ) : (
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={secondsLeft > 0 || sending}
                  onClick={() => void handleSend()}
                  className="h-11 rounded-xl"
                >
                  {t("resendCode")}
                </Button>
                <Button
                  type="button"
                  disabled={verifying || code.length !== 6}
                  onClick={() => void handleVerify()}
                  className="h-11 rounded-xl bg-brand-gradient text-primary-foreground"
                >
                  {verifying ? t("verifying") : t("verifyCode")}
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
