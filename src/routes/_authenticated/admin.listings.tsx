import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { supabase } from "@/integrations/supabase/client";
import { formatDzd } from "@/lib/algeria-locations";

const adminAdsOptions = queryOptions({
  queryKey: ["admin-ads"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("ads")
      .select("*, profiles(name)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error !== null) {
      throw new Error(error.message);
    }
    return data ?? [];
  },
});

export const Route = createFileRoute("/_authenticated/admin/listings")({
  head: () => ({
    meta: [
      { title: "Manage Listings — MEGA Admin" },
      { name: "description", content: "Feature, moderate, or remove marketplace listings." },
      { property: "og:title", content: "Manage Listings — MEGA Admin" },
      { property: "og:description", content: "Listing moderation on MEGA Marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.query({ ...adminAdsOptions, staleTime: "static" }),
  component: AdminListingsPage,
});

function AdminListingsPage(): React.JSX.Element {
  const queryClient = useQueryClient();

  const { data: ads = []  } = useQuery(adminAdsOptions);

  async function toggleFeatured(id: string, current: boolean): Promise<void> {
    const { error } = await supabase.from("ads").update({ is_featured: !current }).eq("id", id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(current ? "Removed from featured" : "Listing featured");
    await queryClient.invalidateQueries({ queryKey: ["admin-ads"] });
  }

  async function deleteListing(id: string): Promise<void> {
    const { error } = await supabase.from("ads").delete().eq("id", id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success("Listing removed");
    await queryClient.invalidateQueries({ queryKey: ["admin-ads"] });
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold">Listings ({ads.length})</h1>
        <div className="bg-card border border-border rounded-3xl overflow-x-auto shadow-card">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-4 text-start">Title</th>
                <th className="p-4 text-start">Price</th>
                <th className="p-4 text-start">Wilaya</th>
                <th className="p-4 text-start">Status</th>
                <th className="p-4 text-end">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ads.map((ad) => (
                <tr key={ad.id}>
                  <td className="p-4 font-semibold">
                    <Link to="/ads/$id" params={{ id: ad.id }} className="hover:text-brand-pink">
                      {ad.title}
                    </Link>
                  </td>
                  <td className="p-4">{formatDzd(ad.price)}</td>
                  <td className="p-4">{ad.wilaya}</td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-full bg-muted text-xs font-semibold">
                      {ad.status}
                    </span>
                  </td>
                  <td className="p-4 text-end space-x-2">
                    <button
                      type="button"
                      onClick={() => void toggleFeatured(ad.id, ad.is_featured)}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold inline-flex items-center gap-1 hover:bg-muted"
                    >
                      <Star
                        size={13}
                        className={ad.is_featured ? "fill-status-warning text-status-warning" : ""}
                      />
                      {ad.is_featured ? "Unfeature" : "Feature"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteListing(ad.id)}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold text-status-error inline-flex items-center gap-1 hover:bg-muted"
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
