import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { PublicShell } from "@/components/PublicShell";
import { submitContactMessage } from "@/lib/contact.functions";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Us — MEGA Marketplace Algeria" },
      {
        name: "description",
        content: "Reach the MEGA Marketplace team for support, moderation inquiries, or feedback.",
      },
      { property: "og:title", content: "Contact Us — MEGA Marketplace" },
      { property: "og:description", content: "Get in touch with MEGA Marketplace Algeria." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});

function ContactPage(): React.JSX.Element {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const sendContact = useServerFn(submitContactMessage);

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setSubmitting(true);
    try {
      await sendContact({ data: { name, email, message } });
      setSent(true);
      setName("");
      setEmail("");
      setMessage("");
      toast.success(t("contactSentToast"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("contactError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicShell>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-card border border-border rounded-3xl p-7 sm:p-10 shadow-card space-y-6">
          <div>
            <h1 className="text-3xl font-extrabold">{t("contactTitle")}</h1>
            <p className="text-sm text-muted-foreground mt-2">{t("contactIntro")}</p>
          </div>

          {sent ? (
            <div className="rounded-2xl bg-secondary p-6 text-center space-y-2">
              <p className="font-bold">{t("contactThanks")}</p>
              <p className="text-sm text-muted-foreground">{t("contactThanksSub")}</p>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">{t("yourName")}</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                  }}
                  className="w-full h-11 px-4 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">{t("emailLabel")}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                  }}
                  className="w-full h-11 px-4 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">{t("messageLabel")}</label>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                  }}
                  className="w-full p-4 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold disabled:opacity-60"
              >
                {submitting ? t("sending") : t("sendMessage")}
              </button>
            </form>
          )}
        </div>
      </div>
    </PublicShell>
  );
}
