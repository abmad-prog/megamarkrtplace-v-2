/** The smallest category shape used by lookups. */
export interface CategoryRefBase {
  id: string;
  parent_id: string | null;
  slug: string;
}

/** A category that can be sorted for display. */
export interface OrderedCategory extends CategoryRefBase {
  name: string;
  sort_order: number;
}

/** One row of the category tree. */
export interface TaxonomyCategory extends OrderedCategory {
  name_ar: string;
  name_fr: string;
  icon: string;
}

/** A category with its children, at any depth. */
export type TreeNode<T> = T & { children: Array<TreeNode<T>> };

/** Root categories, each with its children. */
export type CategoryTree<T extends OrderedCategory> = Array<TreeNode<T>>;

function byOrder(a: OrderedCategory, b: OrderedCategory): number {
  if (a.sort_order !== b.sort_order) {
    return a.sort_order - b.sort_order;
  }
  return a.name.localeCompare(b.name);
}

/**
 * Group a flat category list into parents and their children.
 * Works at any depth: a child of a child becomes a nested node.
 * @param rows Every category row, in any order.
 * @returns Root categories sorted by `sort_order`, each with sorted children.
 */
export function buildCategoryTree<T extends OrderedCategory>(rows: ReadonlyArray<T>): CategoryTree<T> {
  const byId = new Map<string, TreeNode<T>>();
  for (const row of rows) {
    const children: Array<TreeNode<T>> = [];
    byId.set(row.id, Object.assign({}, row, { children }));
  }
  const roots: CategoryTree<T> = [];
  for (const row of rows) {
    const node = byId.get(row.id);
    if (node === undefined) {
      continue;
    }
    const parent = row.parent_id === null ? undefined : byId.get(row.parent_id);
    if (parent === undefined) {
      roots.push(node);
    } else {
      parent.children.push(node);
    }
  }
  const sortLevel = (nodes: CategoryTree<T>): void => {
    nodes.sort(byOrder);
    for (const node of nodes) {
      sortLevel(node.children);
    }
  };
  sortLevel(roots);
  return roots;
}

/**
 * Flatten a tree back to one list, children after their parent.
 * @param tree Root categories with their children.
 * @returns Every node, in display order.
 */
export function flattenCategoryTree<T extends OrderedCategory>(
  tree: CategoryTree<T>,
): Array<TreeNode<T>> {
  const flat: Array<TreeNode<T>> = [];
  const walk = (nodes: CategoryTree<T>): void => {
    for (const node of nodes) {
      flat.push(node);
      walk(node.children);
    }
  };
  walk(tree);
  return flat;
}

/**
 * Find one category by its slug.
 * @param rows Every category row.
 * @param slug Category slug.
 * @returns The matching row, or undefined.
 */
export function findCategoryBySlug<T extends CategoryRefBase>(
  rows: ReadonlyArray<T>,
  slug: string | null | undefined,
): T | undefined {
  if (slug === null || slug === undefined || slug === "") {
    return undefined;
  }
  return rows.find((row) => row.slug === slug);
}

/**
 * Direct children of one category.
 * @param rows Every category row.
 * @param parentId Id of the parent category.
 * @returns The child rows sorted by `sort_order`.
 */
export function childrenOf<T extends OrderedCategory>(
  rows: ReadonlyArray<T>,
  parentId: string | null | undefined,
): Array<T> {
  if (parentId === null || parentId === undefined) {
    return [];
  }
  return rows.filter((row) => row.parent_id === parentId).toSorted(byOrder);
}

/**
 * Every id below one category, at any depth.
 * @param rows Every category row.
 * @param categoryId Id of the parent category.
 * @returns The ids of all descendants, or an empty list.
 */
export function descendantIds(
  rows: ReadonlyArray<CategoryRefBase>,
  categoryId: string | null | undefined,
): Array<string> {
  if (categoryId === null || categoryId === undefined) {
    return [];
  }
  const ids: Array<string> = [];
  const walk = (id: string): void => {
    for (const row of rows) {
      if (row.parent_id === id && !ids.includes(row.id)) {
        ids.push(row.id);
        walk(row.id);
      }
    }
  };
  walk(categoryId);
  return ids;
}

/**
 * Ids to filter ads with when one category is picked.
 * A parent slug gives its own id and the ids below it, at any depth.
 * @param rows Every category row.
 * @param slug Picked category slug.
 * @returns The ids to match, or an empty list when the slug is unknown.
 */
export function categoryIdsForSlug(
  rows: ReadonlyArray<CategoryRefBase>,
  slug: string | null | undefined,
): Array<string> {
  const row = findCategoryBySlug(rows, slug);
  if (row === undefined) {
    return [];
  }
  return [row.id, ...descendantIds(rows, row.id)];
}

/**
 * The chain above one category, from the root down to its direct parent.
 * @param rows Every category row.
 * @param categoryId Id of the category.
 * @returns Ancestor rows, root first. Empty for a root category.
 */
export function ancestorsOf<T extends CategoryRefBase>(
  rows: ReadonlyArray<T>,
  categoryId: string | null | undefined,
): Array<T> {
  const chain: Array<T> = [];
  let current = rows.find((row) => row.id === categoryId);
  while (current !== undefined && current.parent_id !== null) {
    const parentId = current.parent_id;
    const parent = rows.find((row) => row.id === parentId);
    if (parent === undefined) {
      break;
    }
    chain.unshift(parent);
    current = parent;
  }
  return chain;
}

/**
 * The full path of a category, root first and the category last.
 * @param rows Every category row.
 * @param categoryId Id of the category.
 * @returns The path rows, or an empty list when the id is unknown.
 */
export function categoryPath<T extends CategoryRefBase>(
  rows: ReadonlyArray<T>,
  categoryId: string | null | undefined,
): Array<T> {
  const row = rows.find((item) => item.id === categoryId);
  if (row === undefined) {
    return [];
  }
  return [...ancestorsOf(rows, row.id), row];
}

/**
 * The category id to save on an ad: the deepest picked id.
 * @param parentId Picked parent category id.
 * @param subcategoryId Picked subcategory id, or an empty string.
 * @returns The id to store in `ads.category_id`.
 */
export function resolveAdCategoryId(parentId: string, subcategoryId: string): string {
  return subcategoryId || parentId;
}

/**
 * The parent of a category, when it has one.
 * @param rows Every category row.
 * @param categoryId Id of the category.
 * @returns The parent row, or undefined for a root category.
 */
export function parentOf<T extends CategoryRefBase>(
  rows: ReadonlyArray<T>,
  categoryId: string | null | undefined,
): T | undefined {
  if (categoryId === null || categoryId === undefined) {
    return undefined;
  }
  const row = rows.find((item) => item.id === categoryId);
  if (row === undefined || row.parent_id === null) {
    return undefined;
  }
  return rows.find((item) => item.id === row.parent_id);
}

/**
 * Add the ad counts of everything below a category to each category.
 * Works at any depth.
 * @param rows Every category row.
 * @param ownCounts Ads per category id, counted on the category only.
 * @returns Ads per category id, where a parent also counts its descendants.
 */
export function withChildCounts(
  rows: ReadonlyArray<CategoryRefBase>,
  ownCounts: ReadonlyMap<string, number>,
): Map<string, number> {
  const childrenByParent = new Map<string, Array<CategoryRefBase>>();
  for (const row of rows) {
    if (row.parent_id === null) {
      continue;
    }
    const list = childrenByParent.get(row.parent_id) ?? [];
    list.push(row);
    childrenByParent.set(row.parent_id, list);
  }
  const totals = new Map<string, number>();
  const walk = (id: string): number => {
    const known = totals.get(id);
    if (known !== undefined) {
      return known;
    }
    let total = ownCounts.get(id) ?? 0;
    for (const child of childrenByParent.get(id) ?? []) {
      total += walk(child.id);
    }
    totals.set(id, total);
    return total;
  };
  for (const row of rows) {
    walk(row.id);
  }
  return totals;
}
