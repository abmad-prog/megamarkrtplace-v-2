import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { supabase } from "@/integrations/supabase/client";

const adminUsersOptions = queryOptions({
  queryKey: ["admin-users"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error !== null) {
      throw new Error(error.message);
    }
    return data ?? [];
  },
});

export const Route = createFileRoute("/_authenticated/admin/users")({
  head: () => ({
    meta: [
      { title: "Manage Users — MEGA Admin" },
      { name: "description", content: "Moderate MEGA Marketplace users and account statuses." },
      { property: "og:title", content: "Manage Users — MEGA Admin" },
      { property: "og:description", content: "User administration on MEGA Marketplace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.query({ ...adminUsersOptions, staleTime: "static" }),
  component: AdminUsersPage,
});

function AdminUsersPage(): React.JSX.Element {
  const queryClient = useQueryClient();

  const { data: users = []  } = useQuery(adminUsersOptions);

  async function toggleStatus(id: string, current: string): Promise<void> {
    const next = current === "BANNED" ? "ACTIVE" : "BANNED";
    const { error } = await supabase.from("profiles").update({ status: next }).eq("id", id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(`User status set to ${next}`);
    await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold">Users ({users.length})</h1>
        <div className="bg-card border border-border rounded-3xl overflow-x-auto shadow-card">
          <table className="w-full text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="p-4 text-start">Name</th>
                <th className="p-4 text-start">Email</th>
                <th className="p-4 text-start">Wilaya</th>
                <th className="p-4 text-start">Status</th>
                <th className="p-4 text-end">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-4 font-semibold">{u.name}</td>
                  <td className="p-4 text-muted-foreground">{u.email}</td>
                  <td className="p-4">{u.wilaya ?? "—"}</td>
                  <td className="p-4">
                    <span className="px-2.5 py-1 rounded-full bg-muted text-xs font-semibold">
                      {u.status}
                    </span>
                  </td>
                  <td className="p-4 text-end">
                    <button
                      type="button"
                      onClick={() => void toggleStatus(u.id, u.status)}
                      className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-muted"
                    >
                      {u.status === "BANNED" ? "Unban" : "Ban"}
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
