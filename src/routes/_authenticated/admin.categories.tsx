import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/AdminShell";
import { CATEGORY_ICONS } from "@/components/CategoryCard";
import { supabase } from "@/integrations/supabase/client";
import { buildCategoryTree } from "@/lib/category-tree";
import { fetchAllCategories, getLocalizedCategoryName } from "@/lib/marketplace";
import type { CategoryTreeNode } from "@/lib/marketplace";
import { getSpecFields } from "@/lib/category-fields";

const adminCategoriesOptions = queryOptions({
  queryKey: ["categories", "all", "admin"],
  queryFn: () => fetchAllCategories(true),
});

interface CategoryForm {
  id: string | null;
  slug: string;
  name: string;
  nameFr: string;
  nameAr: string;
  parentId: string;
  icon: string;
  sortOrder: string;
  description: string;
  descriptionFr: string;
  descriptionEn: string;
  image: string;
}

const EMPTY_FORM: CategoryForm = {
  id: null,
  slug: "",
  name: "",
  nameFr: "",
  nameAr: "",
  parentId: "",
  icon: "Tag",
  sortOrder: "",
  description: "",
  descriptionFr: "",
  descriptionEn: "",
  image: "",
};

const ICON_NAMES = Array.from(CATEGORY_ICONS.keys()).toSorted((a, b) => a.localeCompare(b));

export const Route = createFileRoute("/_authenticated/admin/categories")({
  head: () => ({
    meta: [
      { title: "Manage Categories — MEGA Admin" },
      {
        name: "description",
        content: "Create, edit, hide, reorder and localize EN/FR/AR marketplace categories.",
      },
      { property: "og:title", content: "Manage Categories — MEGA Admin" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.query({ ...adminCategoriesOptions, staleTime: "static" }),
  component: AdminCategoriesPage,
});

function AdminCategoriesPage(): React.JSX.Element {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CategoryForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const { data: categories = [] } = useQuery(adminCategoriesOptions);
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);
  const roots = categories.filter((cat) => cat.parent_id === null);
  const totalFields = roots.reduce((sum, cat) => sum + getSpecFields(cat.slug).length, 0);

  function update<K extends keyof CategoryForm>(key: K, value: CategoryForm[K]): void {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function refresh(): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: ["categories"] });
    await queryClient.invalidateQueries({ queryKey: ["category-tree"] });
    await queryClient.invalidateQueries({ queryKey: ["category-page"] });
  }

  async function handleSave(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (form.name.trim() === "" || form.nameFr.trim() === "" || form.nameAr.trim() === "") {
      toast.error("Fill the English, French and Arabic names");
      return;
    }
    const slug =
      form.slug.trim() === ""
        ? form.name
            .trim()
            .toLowerCase()
            .replaceAll(/[^a-z0-9]+/gu, "-")
            .replaceAll(/^-|-$/gu, "")
        : form.slug.trim();
    const siblings = categories.filter((cat) => cat.parent_id === (form.parentId === "" ? null : form.parentId));
    const sortOrder =
      form.sortOrder.trim() === ""
        ? Math.max(0, ...siblings.map((cat) => cat.sort_order)) + 1
        : Number(form.sortOrder);

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      name_fr: form.nameFr.trim(),
      name_ar: form.nameAr.trim(),
      slug,
      icon: form.icon,
      parent_id: form.parentId === "" ? null : form.parentId,
      sort_order: sortOrder,
      description: form.description.trim() === "" ? null : form.description.trim(),
      description_fr: form.descriptionFr.trim() === "" ? null : form.descriptionFr.trim(),
      description_en: form.descriptionEn.trim() === "" ? null : form.descriptionEn.trim(),
      image: form.image.trim() === "" ? null : form.image.trim(),
    };
    const { error } =
      form.id === null
        ? await supabase.from("categories").insert(payload)
        : await supabase.from("categories").update(payload).eq("id", form.id);
    setSaving(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(form.id === null ? "Category added" : "Category updated");
    setForm(EMPTY_FORM);
    await refresh();
  }

  async function toggleActive(id: string, next: boolean): Promise<void> {
    const { error } = await supabase.from("categories").update({ is_active: next }).eq("id", id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(next ? "Category shown" : "Category hidden");
    await refresh();
  }

  async function move(cat: CategoryTreeNode, direction: -1 | 1): Promise<void> {
    const siblings = categories
      .filter((item) => item.parent_id === cat.parent_id)
      .toSorted((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
    const index = siblings.findIndex((item) => item.id === cat.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= siblings.length) {
      return;
    }
    const ordered = [...siblings];
    const [moved] = ordered.splice(index, 1);
    if (moved === undefined) {
      return;
    }
    ordered.splice(target, 0, moved);
    const results = await Promise.all(
      ordered.map((item, position) =>
        supabase
          .from("categories")
          .update({ sort_order: (position + 1) * 10 })
          .eq("id", item.id),
      ),
    );
    const failure = results.find((result) => result.error !== null);
    if (failure?.error !== null && failure?.error !== undefined) {
      toast.error(failure.error.message);
      return;
    }
    await refresh();
  }

  async function handleDelete(cat: CategoryTreeNode): Promise<void> {
    if (cat.children.length > 0) {
      toast.error("Move or delete the subcategories first");
      return;
    }
    if (cat.adCount > 0) {
      toast.error(`This category has ${String(cat.adCount)} ads. Hide it instead of deleting it.`);
      return;
    }
    const { error } = await supabase.from("categories").delete().eq("id", cat.id);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success("Category removed");
    if (form.id === cat.id) {
      setForm(EMPTY_FORM);
    }
    await refresh();
  }

  function startEdit(cat: CategoryTreeNode): void {
    setForm({
      id: cat.id,
      slug: cat.slug,
      name: cat.name,
      nameFr: cat.name_fr,
      nameAr: cat.name_ar,
      parentId: cat.parent_id ?? "",
      icon: cat.icon,
      sortOrder: String(cat.sort_order),
      description: cat.description ?? "",
      descriptionFr: cat.description_fr ?? "",
      descriptionEn: cat.description_en ?? "",
      image: cat.image ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderNode(node: CategoryTreeNode, depth: number): React.JSX.Element {
    const Icon = CATEGORY_ICONS.get(node.icon) ?? null;
    return (
      <li key={node.id} className="space-y-2">
        <div
          className={`flex flex-wrap items-center gap-2 rounded-xl border p-3 ${
            node.is_active ? "border-border bg-card" : "border-dashed border-border bg-muted/40"
          }`}
          style={{ marginInlineStart: depth * 16 }}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {Icon !== null && <Icon size={16} className="shrink-0 text-brand-pink" />}
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">
                {node.name_ar}
                <span className="text-muted-foreground"> · {node.name_fr} · {node.name}</span>
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {node.slug} · {node.adCount} ads · order {node.sort_order}
                {node.is_active ? "" : " · hidden"}
              </span>
            </span>
          </span>
          <span className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Move up"
              onClick={() => void move(node, -1)}
              className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-muted"
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              aria-label="Move down"
              onClick={() => void move(node, 1)}
              className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-muted"
            >
              <ArrowDown size={14} />
            </button>
            <button
              type="button"
              aria-label={node.is_active ? "Hide category" : "Show category"}
              onClick={() => void toggleActive(node.id, !node.is_active)}
              className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-muted"
            >
              {node.is_active ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
            <button
              type="button"
              aria-label="Edit category"
              onClick={() => {
                startEdit(node);
              }}
              className="rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-muted"
            >
              <Pencil size={14} />
            </button>
            <button
              type="button"
              aria-label="Delete category"
              onClick={() => void handleDelete(node)}
              className="rounded-lg border border-border p-1.5 text-status-error hover:bg-muted"
            >
              <Trash2 size={14} />
            </button>
          </span>
        </div>
        {node.children.length > 0 && (
          <ul className="space-y-2">
            {node.children.map((child) => renderNode(child, depth + 1))}
          </ul>
        )}
      </li>
    );
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">Categories</h1>
            <p className="text-sm text-muted-foreground">
              {roots.length} main categories · {categories.length - roots.length} subcategories ·{" "}
              {categories.filter((cat) => !cat.is_active).length} hidden
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            {roots.length} main categories have {totalFields} filter fields in total
          </p>
        </div>

        <form
          onSubmit={(e) => void handleSave(e)}
          className="grid grid-cols-1 gap-3 rounded-3xl border border-border bg-card p-5 shadow-card sm:grid-cols-2 lg:grid-cols-4"
        >
          <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between">
            <h2 className="text-sm font-bold">
              {form.id === null ? "Add a category" : "Edit category"}
            </h2>
            {form.id !== null && (
              <button
                type="button"
                onClick={() => {
                  setForm(EMPTY_FORM);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
              >
                <X size={13} /> Cancel edit
              </button>
            )}
          </div>
          <input
            required
            value={form.nameAr}
            onChange={(e) => {
              update("nameAr", e.target.value);
            }}
            placeholder="الاسم العربي"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          />
          <input
            required
            value={form.nameFr}
            onChange={(e) => {
              update("nameFr", e.target.value);
            }}
            placeholder="Nom français"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          />
          <input
            required
            value={form.name}
            onChange={(e) => {
              update("name", e.target.value);
            }}
            placeholder="English name"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          />
          <input
            value={form.slug}
            onChange={(e) => {
              update("slug", e.target.value);
            }}
            placeholder="slug (optional)"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          />
          <select
            value={form.parentId}
            onChange={(e) => {
              update("parentId", e.target.value);
            }}
            aria-label="Parent category"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          >
            <option value="">No parent (main category)</option>
            {categories
              .filter((cat) => cat.id !== form.id)
              .map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.parent_id === null ? cat.name_ar : `— ${cat.name_ar}`}
                </option>
              ))}
          </select>
          <select
            value={form.icon}
            onChange={(e) => {
              update("icon", e.target.value);
            }}
            aria-label="Icon"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          >
            {ICON_NAMES.map((icon) => (
              <option key={icon} value={icon}>
                {icon}
              </option>
            ))}
          </select>
          <input
            value={form.sortOrder}
            onChange={(e) => {
              update("sortOrder", e.target.value);
            }}
            inputMode="numeric"
            placeholder="Sort order (optional)"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          />
          <input
            value={form.image}
            onChange={(e) => {
              update("image", e.target.value);
            }}
            placeholder="Image URL (optional)"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          />
          <input
            value={form.description}
            onChange={(e) => {
              update("description", e.target.value);
            }}
            placeholder="الوصف العربي (اختياري)"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          />
          <input
            value={form.descriptionFr}
            onChange={(e) => {
              update("descriptionFr", e.target.value);
            }}
            placeholder="Description FR (optional)"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          />
          <input
            value={form.descriptionEn}
            onChange={(e) => {
              update("descriptionEn", e.target.value);
            }}
            placeholder="Description EN (optional)"
            className="h-10 rounded-xl border border-border bg-muted px-3 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-gradient text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            <Plus size={15} />
            {saving ? "Saving…" : form.id === null ? "Add category" : "Save changes"}
          </button>
        </form>

        <ul className="space-y-2">
          {tree.map((root) => renderNode(root, 0))}
        </ul>

        <section className="space-y-2 rounded-2xl border border-border bg-card p-5 shadow-card">
          <h2 className="text-lg font-bold">Filter fields</h2>
          <p className="text-sm text-muted-foreground">
            Fields live in code, in <code>src/lib/category-fields.ts</code>, with Arabic, French and
            English labels. They are not edited here.
          </p>
          <ul className="grid grid-cols-1 gap-1 text-xs text-muted-foreground sm:grid-cols-2 lg:grid-cols-3">
            {roots.map((cat) => (
              <li key={cat.id}>
                {getLocalizedCategoryName(cat, "en")}: {getSpecFields(cat.slug).length} fields
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}
