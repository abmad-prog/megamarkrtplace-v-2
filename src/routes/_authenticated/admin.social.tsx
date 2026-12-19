import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { FacebookIcon, InstagramIcon, TikTokIcon, YoutubeIcon } from "@/components/SocialIcons";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

interface SocialLinks {
  facebook_url: string | null;
  instagram_url: string | null;
  tiktok_url: string | null;
  youtube_url: string | null;
}

type SocialForm = Record<keyof SocialLinks, string>;

const socialOptions = queryOptions({
  queryKey: ["platform-settings", "admin-social"],
  queryFn: async (): Promise<SocialLinks> => {
    const { data, error } = await supabase
      .from("platform_settings")
      .select("facebook_url, instagram_url, tiktok_url, youtube_url")
      .eq("id", 1)
      .maybeSingle();
    if (error !== null) {
      throw new Error(error.message);
    }
    return {
      facebook_url: data?.facebook_url ?? null,
      instagram_url: data?.instagram_url ?? null,
      tiktok_url: data?.tiktok_url ?? null,
      youtube_url: data?.youtube_url ?? null,
    };
  },
});

export const Route = createFileRoute("/_authenticated/admin/social")({
  head: () => ({
    meta: [
      { title: "Social Links — MEGA Super Admin" },
      {
        name: "description",
        content: "Manage the social media links shown in the MEGA Marketplace footer.",
      },
    ],
  }),
  loader: ({ context }) => context.queryClient.query({ ...socialOptions, staleTime: "static" }),
  component: SocialLinksPage,
});

const FIELDS: ReadonlyArray<{
  key: keyof SocialLinks;
  label: string;
  placeholder: string;
  icon: React.JSX.Element;
}> = [
  {
    key: "facebook_url",
    label: "Facebook",
    placeholder: "https://www.facebook.com/your-page",
    icon: <FacebookIcon size={18} />,
  },
  {
    key: "instagram_url",
    label: "Instagram",
    placeholder: "https://www.instagram.com/your-account",
    icon: <InstagramIcon size={18} />,
  },
  {
    key: "tiktok_url",
    label: "TikTok",
    placeholder: "https://www.tiktok.com/@your-account",
    icon: <TikTokIcon size={18} />,
  },
  {
    key: "youtube_url",
    label: "YouTube",
    placeholder: "https://www.youtube.com/@your-channel",
    icon: <YoutubeIcon size={18} />,
  },
];


function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function toForm(links: SocialLinks): SocialForm {
  return {
    facebook_url: links.facebook_url ?? "",
    instagram_url: links.instagram_url ?? "",
    tiktok_url: links.tiktok_url ?? "",
    youtube_url: links.youtube_url ?? "",
  };
}

function clean(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

function SocialLinksPage(): React.JSX.Element {
  const { isSuperAdmin } = useAuth();
  const { data } = useSuspenseQuery(socialOptions);
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SocialForm>(() => toForm(data));

  const save = useMutation({
    mutationFn: async (values: SocialForm): Promise<void> => {
      const { error } = await supabase
        .from("platform_settings")
        .update({
          facebook_url: clean(values.facebook_url),
          instagram_url: clean(values.instagram_url),
          tiktok_url: clean(values.tiktok_url),
          youtube_url: clean(values.youtube_url),
          updated_at: new Date().toISOString(),
        })
        .eq("id", 1);
      if (error !== null) {
        throw new Error(error.message);
      }
    },
    onSuccess: async () => {
      toast.success("Saved / تم الحفظ");
      await queryClient.invalidateQueries({ queryKey: ["platform-settings"] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  if (!isSuperAdmin) {
    return (
      <AdminShell>
        <p className="text-muted-foreground">Super Admin access required.</p>
      </AdminShell>
    );
  }

  function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>): void {
    e.preventDefault();
    for (const field of FIELDS) {
      const value = form[field.key].trim();
      if (value !== "" && !isHttpUrl(value)) {
        toast.error(`${field.label}: enter a full link that starts with https://`);
        return;
      }
    }
    save.mutate(form);
  }

  return (
    <AdminShell>
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold">Social Links / حسابات التواصل</h1>
          <p className="text-sm text-muted-foreground mt-1">
            These links appear as icons in the site footer. Leave a field empty to hide its icon.
          </p>
          <p className="text-sm text-muted-foreground">
            تظهر هذه الروابط كأيقونات في الفوتر. اترك الحقل فارغاً لإخفاء الأيقونة.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-card border border-border rounded-2xl shadow-card divide-y divide-border overflow-hidden"
        >
          <div className="p-5 space-y-4">
            {FIELDS.map((field) => {
              return (
                <label key={field.key} className="block">
                  <span className="flex items-center gap-2 text-sm font-semibold mb-1.5">
                    {field.icon}
                    {field.label}
                  </span>
                  <input
                    type="url"
                    dir="ltr"
                    inputMode="url"
                    value={form[field.key]}
                    placeholder={field.placeholder}
                    onChange={(e) => {
                      const value = e.target.value;
                      setForm((prev) => ({ ...prev, [field.key]: value }));
                    }}
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm outline-none focus:border-brand-pink"
                  />
                </label>
              );
            })}
          </div>
          <div className="px-5 py-4 flex items-center justify-between gap-3 bg-muted/30">
            <p className="text-xs text-muted-foreground">
              Empty fields stay hidden in the footer / الحقول الفارغة لا تظهر في الفوتر.
            </p>
            <button
              type="submit"
              disabled={save.isPending}
              className="shrink-0 px-4 py-2 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
            >
              {save.isPending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Save size={16} />
              )}
              {save.isPending ? "Saving…" : "Save / حفظ"}
            </button>
          </div>
        </form>
      </div>
    </AdminShell>
  );
}
