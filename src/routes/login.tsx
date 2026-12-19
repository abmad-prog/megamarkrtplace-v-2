import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
import { PasswordInput } from "@/components/PasswordInput";
import { SocialAuthButtons } from "@/components/SocialAuthButtons";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { fetchOnboardingProfile } from "@/lib/marketplace";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Log In — MEGA Marketplace Algeria" },
      {
        name: "description",
        content:
          "Sign in to your MEGA Marketplace account to post ads, chat with buyers, and manage your listings.",
      },
      { property: "og:title", content: "Log In — MEGA Marketplace" },
      { property: "og:description", content: "Sign in to MEGA Marketplace Algeria." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage(): React.JSX.Element {
  const navigate = useNavigate();
  const { t } = useI18n();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgotMode, setForgotMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  async function handleLogin(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setSubmitting(true);
    const loginToastId = toast.loading(t("connecting"));
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setSubmitting(false);
    if (error !== null) {
      toast.error(error.message, { id: loginToastId });
      return;
    }
    if (data.user === null) {
      toast.success(t("welcomeBackToast"), { id: loginToastId });
    } else {
      const { data: account } = await supabase
        .from("profiles")
        .select("status")
        .eq("id", data.user.id)
        .maybeSingle();
      if (account?.status === "PENDING_DELETION") {
        toast.dismiss(loginToastId);
        void navigate({ to: "/account/deletion-pending", replace: true });
        return;
      }
      if (account?.status === "DELETED") {
        await supabase.auth.signOut();
        toast.error(t("accountDeletedTitle"), { id: loginToastId });
        void navigate({ to: "/account/deleted", replace: true });
        return;
      }
      toast.success(t("welcomeBackToast"), { id: loginToastId });
      const onboarding = await fetchOnboardingProfile(data.user.id).catch(() => null);
      if (onboarding !== null && !onboarding.onboarding_completed) {
        void navigate({ to: "/onboarding" });
        return;
      }
    }
    void navigate({ to: "/" });
  }

  async function handleForgot(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (email.trim() === "") {
      toast.error(t("enterEmail"));
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    setResetSent(true);
    toast.success(t("resetLinkSent"));
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr] bg-card">
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-brand-gradient px-10 xl:px-16 py-12 text-primary-foreground">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -top-24 -end-16 w-80 h-80 rounded-full bg-primary-foreground/20 blur-3xl animate-aura-float" />
          <div
            className="absolute bottom-8 -start-24 w-96 h-96 rounded-full bg-primary-foreground/10 blur-3xl animate-aura-float"
            style={{ animationDelay: "-4s" }}
          />
          <div
            className="absolute top-1/3 start-1/2 w-64 h-64 rounded-full bg-brand-purple/50 blur-3xl animate-aura-float"
            style={{ animationDelay: "-7s" }}
          />
          <div className="absolute inset-y-0 start-0 w-1/3 bg-linear-to-r from-transparent via-primary-foreground/10 to-transparent animate-aura-shine" />
        </div>

        <Link to="/" className="relative z-10 animate-aura-fade-up">
          <Logo variant="white" />
        </Link>

        <div className="relative z-10 max-w-md space-y-5">
          <h2
            className="text-4xl xl:text-5xl font-extrabold leading-[1.1] animate-aura-fade-up"
            style={{ animationDelay: "0.1s" }}
          >
            {t("loginHeroTitle")}
          </h2>
          <p
            className="text-base xl:text-lg text-primary-foreground/85 animate-aura-fade-up"
            style={{ animationDelay: "0.22s" }}
          >
            {t("loginHeroSubtitle")}
          </p>
          <div
            className="flex items-center gap-2 pt-1 animate-aura-fade-up"
            style={{ animationDelay: "0.34s" }}
          >
            <span className="h-1 w-10 rounded-full bg-primary-foreground/90" />
            <span className="h-1 w-1.5 rounded-full bg-primary-foreground/50" />
            <span className="h-1 w-1.5 rounded-full bg-primary-foreground/30" />
          </div>
        </div>

        <p
          className="relative z-10 text-xs text-primary-foreground/70 animate-aura-fade-up"
          style={{ animationDelay: "0.46s" }}
        >
          © {new Date().getFullYear()} MEGA Marketplace
        </p>
      </aside>

      <div className="lg:hidden relative overflow-hidden bg-brand-gradient px-6 py-8 text-primary-foreground">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -top-16 -end-10 w-56 h-56 rounded-full bg-primary-foreground/20 blur-3xl animate-aura-float" />
          <div
            className="absolute -bottom-20 start-0 w-56 h-56 rounded-full bg-primary-foreground/10 blur-3xl animate-aura-float"
            style={{ animationDelay: "-5s" }}
          />
        </div>
        <div className="relative z-10">
          <Link to="/" className="inline-block animate-aura-fade-up">
            <Logo variant="white" />
          </Link>
          <p
            className="mt-4 text-xl font-extrabold animate-aura-fade-up"
            style={{ animationDelay: "0.15s" }}
          >
            {t("loginHeroTitle")}
          </p>
        </div>
      </div>

      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="space-y-2 mb-7">
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              {forgotMode ? t("resetPasswordTitle") : t("welcomeBackTitle")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {forgotMode ? t("resetPasswordSubtitle") : t("loginSubtitle")}
            </p>
          </div>

          {forgotMode ? (
            resetSent ? (
              <div className="rounded-2xl bg-secondary p-4 text-center space-y-3">
                <p className="text-sm font-semibold text-foreground">{t("checkInbox")}</p>
                <p className="text-xs text-muted-foreground">{t("resetSentTo", { email })}</p>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setResetSent(false);
                  }}
                  className="text-xs font-semibold text-brand-pink hover:underline"
                >
                  {t("backToLogin")}
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleForgot(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t("emailLabel")}</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                    }}
                    placeholder="you@example.com"
                    className="w-full h-11 px-4 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? t("sending") : t("sendResetLink")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                  }}
                  className="w-full text-xs text-muted-foreground hover:text-foreground"
                >
                  {t("backToLogin")}
                </button>
              </form>
            )
          ) : (
            <>
              <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">{t("emailLabel")}</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                    }}
                    placeholder="name@example.com"
                    className="w-full h-11 px-4 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold">{t("passwordLabel")}</label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotMode(true);
                      }}
                      className="text-xs font-semibold text-brand-pink hover:underline"
                    >
                      {t("forgotPassword")}
                    </button>
                  </div>
                  <PasswordInput
                    value={password}
                    onChange={setPassword}
                    required
                    placeholder="••••••••"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? t("signingIn") : t("login")}
                </button>
              </form>

              <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-card px-3 text-xs text-muted-foreground">
                    {t("orContinueWith")}
                  </span>
                </div>
              </div>

              <SocialAuthButtons mode="continue" />
            </>
          )}

          <p className="mt-6 text-center text-xs text-muted-foreground">
            {t("noAccount")}{" "}
            <Link to="/signup" className="font-semibold text-brand-pink hover:underline">
              {t("createAccount")}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
