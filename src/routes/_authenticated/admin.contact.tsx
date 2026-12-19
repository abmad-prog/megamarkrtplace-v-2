import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Mail } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

const contactInboxOptions = queryOptions({
  queryKey: ["contact-inbox"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false });
    if (error !== null) {
      throw new Error(error.message);
    }
    return data ?? [];
  },
});

export const Route = createFileRoute("/_authenticated/admin/contact")({
  head: () => ({
    meta: [
      { title: "Contact Inbox — MEGA Super Admin" },
      {
        name: "description",
        content: "Review marketplace support inquiries in the protected MEGA contact inbox.",
      },
      { property: "og:title", content: "Contact Inbox — MEGA Super Admin" },
      { property: "og:description", content: "MEGA Marketplace support inquiry administration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.query({ ...contactInboxOptions, staleTime: "static" }),
  component: ContactInboxPage,
});

function ContactInboxPage(): React.JSX.Element {
  const { isSuperAdmin } = useAuth();
  const { data: messages } = useSuspenseQuery(contactInboxOptions);
  return (
    <AdminShell>
      <h1 className="text-2xl font-bold mb-6">Contact Inbox</h1>
      {isSuperAdmin ? (
        messages.length === 0 ? (
          <p className="text-muted-foreground">No contact inquiries yet.</p>
        ) : (
          <div className="divide-y divide-border">
            {messages.map((message) => (
              <article key={message.id} className="py-5 space-y-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <h2 className="font-semibold break-words">{message.name}</h2>
                  <time className="text-xs text-muted-foreground">
                    {format(new Date(message.created_at), "dd MMM yyyy, HH:mm")}
                  </time>
                </div>
                <p className="text-sm text-brand-pink flex items-center gap-2 break-all">
                  <Mail size={16} className="shrink-0" />
                  {message.email}
                </p>
                <p className="text-sm whitespace-pre-wrap break-words">{message.message}</p>
              </article>
            ))}
          </div>
        )
      ) : (
        <p className="text-muted-foreground">Super Admin access required.</p>
      )}
    </AdminShell>
  );
}
