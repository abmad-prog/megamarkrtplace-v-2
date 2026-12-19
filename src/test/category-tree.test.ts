import { describe, expect, it } from "vitest";
import {
  buildCategoryTree,
  categoryIdsForSlug,
  childrenOf,
  findCategoryBySlug,
  parentOf,
  resolveAdCategoryId,
  withChildCounts,
} from "@/lib/category-tree";

type Row = {
  id: string;
  parent_id: string | null;
  slug: string;
  name: string;
  name_ar: string;
  name_fr: string;
  icon: string;
  sort_order: number;
};

function row(
  id: string,
  parent_id: string | null,
  slug: string,
  name: string,
  sort_order: number,
): Row {
  return { id, parent_id, slug, name, name_ar: name, name_fr: name, icon: "Car", sort_order };
}

const rows: Array<Row> = [
  row("root-2", null, "real-estate", "Real Estate", 2),
  row("root-1", null, "vehicles", "Vehicles", 1),
  row("child-2", "root-1", "motorcycles", "Motorcycles", 2),
  row("child-1", "root-1", "cars", "Cars", 1),
  row("child-3", "root-2", "apartments", "Apartments", 1),
];

describe("buildCategoryTree", () => {
  it("groups children under parents in order", () => {
    const tree = buildCategoryTree(rows);
    expect(tree.map((node) => node.slug)).toEqual(["vehicles", "real-estate"]);
    expect(tree[0]?.children.map((node) => node.slug)).toEqual(["cars", "motorcycles"]);
    expect(tree[1]?.children.map((node) => node.slug)).toEqual(["apartments"]);
  });
});

describe("categoryIdsForSlug", () => {
  it("returns the parent id and its children for a parent slug", () => {
    expect(categoryIdsForSlug(rows, "vehicles")).toEqual(["root-1", "child-2", "child-1"]);
  });

  it("returns only the subcategory for a child slug", () => {
    expect(categoryIdsForSlug(rows, "cars")).toEqual(["child-1"]);
  });

  it("returns nothing for an unknown slug", () => {
    expect(categoryIdsForSlug(rows, "unknown")).toEqual([]);
    expect(categoryIdsForSlug(rows, null)).toEqual([]);
  });
});

describe("lookups", () => {
  it("finds a category by slug", () => {
    expect(findCategoryBySlug(rows, "cars")?.id).toBe("child-1");
    expect(findCategoryBySlug(rows, "")).toBeUndefined();
  });

  it("finds the children of a parent", () => {
    expect(childrenOf(rows, "root-1").map((item) => item.id)).toEqual(["child-1", "child-2"]);
    expect(childrenOf(rows, null)).toEqual([]);
  });

  it("finds the parent of a subcategory", () => {
    expect(parentOf(rows, "child-1")?.slug).toBe("vehicles");
    expect(parentOf(rows, "root-1")).toBeUndefined();
    expect(parentOf(rows, null)).toBeUndefined();
  });
});

describe("resolveAdCategoryId", () => {
  it("saves the subcategory when one is picked", () => {
    expect(resolveAdCategoryId("root-1", "child-1")).toBe("child-1");
  });

  it("saves the parent when no subcategory is picked", () => {
    expect(resolveAdCategoryId("root-1", "")).toBe("root-1");
  });
});

describe("withChildCounts", () => {
  it("adds the children counts to the parent", () => {
    const own = new Map<string, number>([
      ["root-1", 1],
      ["child-1", 2],
      ["child-2", 3],
      ["child-3", 4],
    ]);
    const total = withChildCounts(rows, own);
    expect(total.get("root-1")).toBe(6);
    expect(total.get("root-2")).toBe(4);
    expect(total.get("child-1")).toBe(2);
  });
});
