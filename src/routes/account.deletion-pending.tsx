import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CalendarClock, LifeBuoy, LogOut, RotateCcw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/Logo";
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
import {
  cancelAccountDeletion,
  daysRemaining,
  fetchMyDeletionRequest,
  isRecoverable,
} from "@/lib/account-deletion";
import type { DeletionRequestRow } from "@/lib/account-deletion";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/account/deletion-pending")({
  head: () => ({
    meta: [
      { title: "Account scheduled for deletion — MEGA Marketplace" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DeletionPendingPage,
});

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | {
      kind: "ready";
      email: string;
      request: DeletionRequestRow | null;
    };

function DeletionPendingPage(): React.JSX.Element {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [now, setNow] = useState(() => Date.now());
  const [recoverOpen, setRecoverOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      const { data: userData } = await supabase.auth.getUser();
      if (userData.user === null) {
        void navigate({ to: "/login", replace: true });
        return;
      }
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("status")
        .eq("id", userData.user.id)
        .maybeSingle();
      if (error !== null) {
        if (!cancelled) {setState({ kind: "error", message: error.message });}
        return;
      }
      if (profile?.status === "ACTIVE") {
        void navigate({ to: "/dashboard", replace: true });
        return;
      }
      if (profile?.status === "DELETED") {
        await supabase.auth.signOut();
        void navigate({ to: "/account/deleted", replace: true });
        return;
      }
      const request = await fetchMyDeletionRequest().catch(() => null);
      if (!cancelled) {
        setState({
          kind: "ready",
          email: userData.user.email ?? "",
          request,
        });
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  // Display only. The server decides the real deadline on recovery.
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 60_000);
    return () => {
      window.clearInterval(timer);
    };
  }, []);

  function formatDate(iso: string): string {
    const locale = lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-DZ" : "en-GB";
    return new Intl.DateTimeFormat(locale, {
      dateStyle: "long",
      timeStyle: "short",
    }).format(new Date(iso));
  }

  async function handleRecover(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (state.kind !== "ready" || state.email === "") {return;}
    setRecovering(true);
    const { error: verifyError } = await supabase.auth.signInWithPassword({
      email: state.email,
      password,
    });
    if (verifyError !== null) {
      setRecovering(false);
      toast.error(t("deleteAccountPasswordIncorrect"));
      return;
    }
    try {
      await cancelAccountDeletion();
      toast.success(t("pendingDeletionRecoverSuccess"));
      setRecoverOpen(false);
      void navigate({ to: "/dashboard", replace: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      toast.error(
        message.includes("DELETION_DEADLINE_PASSED")
          ? t("deleteAccountDeadlinePassed")
          : message.includes("DELETION_IN_PROGRESS")
            ? t("deleteAccountInProgress")
            : t("pendingDeletionRecoverFailed"),
      );
    } finally {
      setRecovering(false);
    }
  }

  async function handleSignOut(): Promise<void> {
    await supabase.auth.signOut();
    void navigate({ to: "/login", replace: true });
  }

  if (state.kind === "loading") {
    return (
      <div className="min-h-screen bg-surface-soft flex items-center justify-center p-6 text-sm text-muted-foreground">
        {t("pendingDeletionLoading")}
      </div>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="min-h-screen bg-surface-soft flex items-center justify-center p-6">
        <div className="max-w-md bg-card border border-border rounded-3xl p-8 text-center shadow-card space-y-3">
          <ShieldAlert size={36} className="mx-auto text-status-error" />
          <p className="text-sm text-muted-foreground">{state.message}</p>
          <Link to="/login" className="text-sm font-semibold text-brand-pink hover:underline">
            {t("backToLogin")}
          </Link>
        </div>
      </div>
    );
  }

  const request = state.request;
  const recoverable =
    request !== null && isRecoverable(request.status, request.scheduled_deletion_at, now);
  const remaining = request === null ? 0 : daysRemaining(request.scheduled_deletion_at, now);

  return (
    <div className="min-h-screen bg-surface-soft flex flex-col">
      <header className="bg-brand-gradient text-primary-foreground px-5 py-4">
        <Link to="/" className="inline-block">
          <Logo variant="white" />
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-2xl space-y-5">
          <div className="bg-card border border-destructive/40 rounded-3xl p-6 sm:p-8 shadow-card space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                <ShieldAlert size={22} />
              </span>
              <div>
                <span className="inline-block text-[11px] font-bold px-2 py-0.5 rounded-full bg-destructive/10 text-destructive">
                  {t("pendingDeletionBadge")}
                </span>
                <h1 className="text-xl sm:text-2xl font-extrabold mt-1">
                  {t("pendingDeletionTitle")}
                </h1>
              </div>
            </div>

            <p className="text-sm text-muted-foreground">{t("pendingDeletionBody")}</p>

            {request === null ? (
              <p className="text-sm rounded-xl bg-secondary p-3">
                {t("pendingDeletionLoginHint")}
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-border p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <CalendarClock size={15} />
                    {t("pendingDeletionDate")}
                  </div>
                  <p className="mt-1.5 text-sm font-bold">
                    {formatDate(request.scheduled_deletion_at)}
                  </p>
                </div>
                <div className="rounded-2xl border border-border p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <RotateCcw size={15} />
                    {remaining === 1
                      ? t("pendingDeletionRemainingOne")
                      : t("pendingDeletionRemaining", { days: remaining })}
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-brand-gradient"
                      style={{
                        width: `${String(Math.min(100, Math.round((remaining / 30) * 100)))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            <p className="text-xs text-muted-foreground rounded-xl bg-secondary p-3">
              {t("pendingDeletionDisabledNote")}
            </p>

            {request !== null && (
              <p className="text-[11px] text-muted-foreground break-all">
                {t("pendingDeletionRequestId")}: {request.id}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!recoverable}
                onClick={() => {
                  setPassword("");
                  setRecoverOpen(true);
                }}
                className="px-5 h-11 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold disabled:opacity-50"
              >
                {t("pendingDeletionRecover")}
              </button>
              <Link
                to="/contact"
                className="px-5 h-11 rounded-xl border border-border text-sm font-semibold inline-flex items-center gap-2 hover:bg-muted"
              >
                <LifeBuoy size={16} />
                {t("pendingDeletionSupport")}
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="px-5 h-11 rounded-xl border border-border text-sm font-semibold inline-flex items-center gap-2 hover:bg-muted"
              >
                <LogOut size={16} />
                {t("pendingDeletionSignOut")}
              </button>
            </div>

            {!recoverable && request !== null && (
              <p className="text-xs font-semibold text-destructive">
                {t("deleteAccountDeadlinePassed")}
              </p>
            )}
          </div>
        </div>
      </main>

      <Dialog
        open={recoverOpen}
        onOpenChange={(value) => {
          setRecoverOpen(value);
          if (!value) {setPassword("");}
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("pendingDeletionRecoverTitle")}</DialogTitle>
            <DialogDescription>{t("pendingDeletionRecoverBody")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={(e) => void handleRecover(e)} className="space-y-4">
            <PasswordInput value={password} onChange={setPassword} required />
            <DialogFooter>
              <button
                type="button"
                onClick={() => {
                  setRecoverOpen(false);
                  setPassword("");
                }}
                className="px-4 h-10 rounded-xl border border-border text-sm font-semibold hover:bg-muted"
              >
                {t("deleteAccountCancel")}
              </button>
              <button
                type="submit"
                disabled={recovering || password === ""}
                className="px-4 h-10 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold disabled:opacity-60"
              >
                {recovering ? t("updating") : t("pendingDeletionRecover")}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
