import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { PasswordInput } from "@/components/PasswordInput";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set New Password — MEGA Marketplace" },
      { name: "description", content: "Choose a new password for your MEGA Marketplace account." },
      { property: "og:title", content: "Set New Password — MEGA Marketplace" },
      { property: "og:description", content: "Reset your MEGA Marketplace password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage(): React.JSX.Element {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isRecovery, setIsRecovery] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) {
      setIsRecovery(true);
    }
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setIsRecovery(true);
      }
    });
    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (password.length < 8) {
      toast.error(t("passwordMin"));
      return;
    }
    if (password !== confirm) {
      toast.error(t("passwordsMismatch"));
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSubmitting(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(t("passwordUpdatedLogin"));
    void navigate({ to: "/login" });
  }

  return (
    <div className="min-h-screen bg-surface-soft flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-card border border-border rounded-3xl shadow-card p-8 space-y-6">
        <div className="text-center space-y-2">
          <Link to="/" className="inline-block">
            <Logo />
          </Link>
          <h1 className="text-2xl font-extrabold">{t("setNewPassword")}</h1>
          {!isRecovery && <p className="text-xs text-muted-foreground">{t("openFromEmail")}</p>}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">{t("newPassword")}</label>
            <PasswordInput
              value={password}
              onChange={setPassword}
              required
              minLength={8}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">{t("confirmPassword")}</label>
            <PasswordInput
              value={confirm}
              onChange={setConfirm}
              required
              minLength={8}
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold disabled:opacity-60"
          >
            {submitting ? t("updating") : t("updatePasswordButton")}
          </button>
        </form>
      </div>
    </div>
  );
}
