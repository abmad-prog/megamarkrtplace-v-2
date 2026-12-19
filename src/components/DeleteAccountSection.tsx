import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PasswordInput } from "@/components/PasswordInput";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { requestAccountDeletion } from "@/lib/account-deletion";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import type { TranslationKey } from "@/lib/i18n";

type Step = "details" | "password" | "confirm";

function deletionError(
  message: string,
): { key: TranslationKey; account: string | null } | null {
  if (message.startsWith("OWNERSHIP_TRANSFER_REQUIRED:")) {
    return {
      key: "deleteAccountOwnershipError",
      account: message.slice("OWNERSHIP_TRANSFER_REQUIRED:".length),
    };
  }
  if (message.includes("DELETION_IN_PROGRESS")) {
    return { key: "deleteAccountInProgress", account: null };
  }
  if (message.includes("DELETION_DEADLINE_PASSED")) {
    return { key: "deleteAccountDeadlinePassed", account: null };
  }
  if (message.includes("ACCOUNT_ALREADY_DELETED")) {
    return { key: "deleteAccountAlreadyDeleted", account: null };
  }
  if (message.includes("NO_PENDING_DELETION")) {
    return { key: "deleteAccountNoPending", account: null };
  }
  if (message.includes("REASON_TOO_LONG")) {
    return { key: "deleteAccountReasonTooLong", account: null };
  }
  if (message.includes("ACCOUNT_ALREADY_PENDING_DELETION")) {
    return { key: "deleteAccountAlreadyPending", account: null };
  }
  if (message.includes("ACCOUNT_NOT_ACTIVE")) {
    return { key: "deleteAccountNotActive", account: null };
  }
  if (message.includes("AUTH_REQUIRED")) {
    return { key: "deleteAccountSessionExpired", account: null };
  }
  return null;
}

export function DeleteAccountSection(): React.JSX.Element {
  const { t, lang } = useI18n();
  const { email, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("details");
  const [reason, setReason] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);
  const [password, setPassword] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [deleting, setDeleting] = useState(false);

  function reset(): void {
    setStep("details");
    setReason("");
    setAcknowledged(false);
    setPassword("");
    setVerifying(false);
    setDeleting(false);
  }

  function close(): void {
    setOpen(false);
    reset();
  }

  function formatDate(iso: string): string {
    const locale = lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-DZ" : "en-GB";
    return new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(new Date(iso));
  }

  async function handleVerify(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (email === null) {return;}
    setVerifying(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setVerifying(false);
    if (error !== null) {
      toast.error(t("deleteAccountPasswordIncorrect"));
      return;
    }
    setStep("confirm");
  }

  async function handleConfirm(): Promise<void> {
    setDeleting(true);
    try {
      const result = await requestAccountDeletion(reason);
      const date =
        result.scheduledDeletionAt === null ? null : formatDate(result.scheduledDeletionAt);
      toast.success(
        date === null
          ? t("deleteAccountSuccess")
          : t("deleteAccountScheduledFor", { date }),
        { duration: 10_000 },
      );
      close();
      await signOut();
    } catch (error) {
      const mapped = deletionError(error instanceof Error ? error.message : "");
      if (mapped === null) {
        const raw = error instanceof Error ? error.message : "";
        toast.error(raw === "" ? t("deleteAccountFailed") : `${t("deleteAccountFailed")}: ${raw}`);
      } else {
        toast.error(
          mapped.account === null
            ? t(mapped.key)
            : t(mapped.key, { account: mapped.account }),
        );
      }
    } finally {
      setDeleting(false);
    }
  }

  const effects: ReadonlyArray<TranslationKey> = [
    "deleteAccountEffect1",
    "deleteAccountEffect2",
    "deleteAccountEffect3",
    "deleteAccountEffect4",
    "deleteAccountEffect5",
  ];

  return (
    <section className="bg-card border border-destructive/40 rounded-3xl p-6 sm:p-8 shadow-card space-y-4">
      <div className="flex items-center gap-2">
        <Trash2 size={18} className="text-destructive" />
        <h2 className="text-lg font-bold text-destructive">{t("deleteAccount")}</h2>
      </div>
      <p className="text-xs text-muted-foreground">{t("deleteAccountIntro")}</p>
      <button
        type="button"
        onClick={() => {
          reset();
          setOpen(true);
        }}
        className="px-6 h-11 rounded-xl bg-destructive text-destructive-foreground text-sm font-semibold"
      >
        {t("deleteAccount")}
      </button>

      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!value) {close();}
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {step === "confirm" ? t("deleteAccountFinalTitle") : t("deleteAccountTitle")}
            </DialogTitle>
            <DialogDescription>
              {step === "confirm" ? t("deleteAccountFinalWarning") : t("deleteAccountWarning")}
            </DialogDescription>
          </DialogHeader>

          {step === "details" && (
            <div className="space-y-4">
              <p className="text-sm">{t("deleteAccountWhatHappens")}</p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {effects.map((key) => (
                  <li key={key} className="flex gap-2">
                    <span aria-hidden className="mt-2 w-1.5 h-1.5 rounded-full bg-destructive shrink-0" />
                    <span>{t(key)}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs rounded-xl bg-secondary p-3">{t("deleteAccountBusinessNote")}</p>

              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="deletion-reason">
                  {t("deleteAccountReasonLabel")}
                </label>
                <textarea
                  id="deletion-reason"
                  value={reason}
                  maxLength={500}
                  rows={3}
                  onChange={(e) => {
                    setReason(e.target.value);
                  }}
                  placeholder={t("deleteAccountReasonPlaceholder")}
                  className="w-full px-4 py-3 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink resize-none"
                />
              </div>

              <label className="flex items-start gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={acknowledged}
                  onChange={(e) => {
                    setAcknowledged(e.target.checked);
                  }}
                  className="mt-0.5 w-4 h-4 accent-destructive"
                />
                <span>{t("deleteAccountAcknowledge")}</span>
              </label>

              <DialogFooter>
                <button
                  type="button"
                  onClick={close}
                  className="px-4 h-10 rounded-xl border border-border text-sm font-semibold hover:bg-muted"
                >
                  {t("deleteAccountCancel")}
                </button>
                <button
                  type="button"
                  disabled={!acknowledged}
                  onClick={() => {
                    setStep("password");
                  }}
                  className="px-4 h-10 rounded-xl bg-destructive text-destructive-foreground text-sm font-semibold disabled:opacity-60"
                >
                  {t("deleteAccountContinue")}
                </button>
              </DialogFooter>
            </div>
          )}

          {step === "password" && (
            <form onSubmit={(e) => void handleVerify(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  {t("deleteAccountPasswordLabel")}
                </label>
                <PasswordInput value={password} onChange={setPassword} required />
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={close}
                  className="px-4 h-10 rounded-xl border border-border text-sm font-semibold hover:bg-muted"
                >
                  {t("deleteAccountCancel")}
                </button>
                <button
                  type="submit"
                  disabled={verifying || password === ""}
                  className="px-4 h-10 rounded-xl bg-destructive text-destructive-foreground text-sm font-semibold disabled:opacity-60"
                >
                  {verifying ? t("updating") : t("deleteAccountVerify")}
                </button>
              </DialogFooter>
            </form>
          )}

          {step === "confirm" && (
            <div className="space-y-4">
              <p className="text-sm font-semibold text-destructive">{t("deleteAccountWarning")}</p>
              <DialogFooter>
                <button
                  type="button"
                  onClick={close}
                  className="px-4 h-10 rounded-xl border border-border text-sm font-semibold hover:bg-muted"
                >
                  {t("deleteAccountCancel")}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirm()}
                  className="px-4 h-10 rounded-xl bg-destructive text-destructive-foreground text-sm font-semibold disabled:opacity-60"
                >
                  {deleting ? t("updating") : t("deleteAccountConfirm")}
                </button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
