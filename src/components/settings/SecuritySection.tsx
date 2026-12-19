import { useEffect, useState } from "react";
import { Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value);
}

// Settings screen with two independent cards: change password and change email.
export function SecuritySection(): React.JSX.Element {
  const { t } = useI18n();
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          {t("settingsSectionSecurity")}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{t("securitySubtitle")}</p>
      </div>
      <ChangePasswordCard />
      <ChangeEmailCard />
    </div>
  );
}

function ChangePasswordCard(): React.JSX.Element {
  const { t } = useI18n();
  const { email } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  function reset(): void {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (currentPassword === "") {
      toast.error(t("currentPasswordRequired"));
      return;
    }
    if (newPassword.length < 8) {
      toast.error(t("passwordMin"));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t("passwordsMismatch"));
      return;
    }
    if (email === null) {
      toast.error(t("deleteAccountSessionExpired"));
      return;
    }
    setSaving(true);
    try {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email,
        password: currentPassword,
      });
      if (verifyError !== null) {
        toast.error(t("currentPasswordIncorrect"));
        return;
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error !== null) {
        toast.error(`${t("passwordChangeFailed")}: ${error.message}`);
        return;
      }
      reset();
      toast.success(t("passwordUpdated"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-card space-y-4"
    >
      <div className="flex items-center gap-2">
        <ShieldCheck size={18} className="text-brand-pink" />
        <h2 className="text-lg font-bold">{t("changePassword")}</h2>
      </div>
      <p className="text-xs text-muted-foreground">{t("passwordSectionSubtitle")}</p>
      <div>
        <label className="block text-xs font-semibold mb-1.5" htmlFor="current-password">
          {t("currentPassword")}
        </label>
        <PasswordInput value={currentPassword} onChange={setCurrentPassword} required />
      </div>
      <div>
        <label className="block text-xs font-semibold mb-1.5" htmlFor="new-password">
          {t("newPassword")}
        </label>
        <PasswordInput value={newPassword} onChange={setNewPassword} required minLength={8} />
      </div>
      <div>
        <label className="block text-xs font-semibold mb-1.5" htmlFor="confirm-password">
          {t("confirmNewPassword")}
        </label>
        <PasswordInput
          value={confirmPassword}
          onChange={setConfirmPassword}
          required
          minLength={8}
        />
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="submit"
          disabled={saving}
          className="px-6 h-11 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold disabled:opacity-60"
        >
          {saving ? t("updating") : t("confirm")}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={reset}
          className="px-6 h-11 rounded-xl border border-border text-sm font-semibold hover:bg-muted disabled:opacity-60"
        >
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}

function ChangeEmailCard(): React.JSX.Element {
  const { t } = useI18n();
  const { email, refreshProfile } = useAuth();
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!cancelled) {
        setPendingEmail(data.user?.new_email ?? null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [email]);

  function reset(): void {
    setNewEmail("");
    setPassword("");
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const trimmed = newEmail.trim();
    if (!isValidEmail(trimmed)) {
      toast.error(t("changeEmailInvalid"));
      return;
    }
    if (email !== null && trimmed.toLowerCase() === email.toLowerCase()) {
      toast.error(t("changeEmailSame"));
      return;
    }
    if (password === "") {
      toast.error(t("changeEmailPasswordRequired"));
      return;
    }
    if (email === null) {
      toast.error(t("deleteAccountSessionExpired"));
      return;
    }
    setSaving(true);
    try {
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (verifyError !== null) {
        toast.error(t("currentPasswordIncorrect"));
        return;
      }
      const { data, error } = await supabase.auth.updateUser(
        { email: trimmed },
        { emailRedirectTo: `${window.location.origin}/settings?section=security` },
      );
      if (error !== null) {
        toast.error(`${t("changeEmailFailed")}: ${error.message}`);
        return;
      }
      const pending = data.user.new_email ?? trimmed;
      setPendingEmail(pending);
      reset();
      await refreshProfile();
      toast.success(t("changeEmailSent", { email: pending }));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-card space-y-4"
    >
      <div className="flex items-center gap-2">
        <Mail size={18} className="text-brand-pink" />
        <h2 className="text-lg font-bold">{t("changeEmailTitle")}</h2>
      </div>
      <p className="text-xs text-muted-foreground">{t("changeEmailSubtitle")}</p>

      {pendingEmail !== null && (
        <div className="rounded-2xl bg-secondary border border-brand-pink/20 p-4 space-y-1">
          <p className="text-sm font-semibold">
            {t("changeEmailPending", { email: pendingEmail })}
          </p>
          <p className="text-xs text-muted-foreground">{t("changeEmailPendingHint")}</p>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold mb-1.5" htmlFor="current-email">
          {t("currentEmailLabel")}
        </label>
        <input
          id="current-email"
          type="email"
          readOnly
          value={email ?? ""}
          className="w-full h-11 px-4 rounded-xl bg-muted border border-border text-sm outline-none text-muted-foreground"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold mb-1.5" htmlFor="new-email">
          {t("newEmailLabel")}
        </label>
        <input
          id="new-email"
          type="email"
          required
          value={newEmail}
          onChange={(e) => {
            setNewEmail(e.target.value);
          }}
          className="w-full h-11 px-4 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold mb-1.5" htmlFor="email-password">
          {t("changeEmailPasswordLabel")}
        </label>
        <PasswordInput value={password} onChange={setPassword} required />
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="submit"
          disabled={saving}
          className="px-6 h-11 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold disabled:opacity-60"
        >
          {saving ? t("updating") : t("confirm")}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={reset}
          className="px-6 h-11 rounded-xl border border-border text-sm font-semibold hover:bg-muted disabled:opacity-60"
        >
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}
