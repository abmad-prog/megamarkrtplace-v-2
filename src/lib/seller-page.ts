import { getPublicSeller } from "@/lib/seller.functions";
import type { SellerData } from "@/lib/seller.functions";

interface SellerQueryOptions {
  queryKey: Array<string>;
  queryFn: () => Promise<SellerData>;
}

export function sellerQueryOptions(id: string): SellerQueryOptions {
  return {
    queryKey: ["seller", id],
    queryFn: () => getPublicSeller({ data: { id } }),
  };
}
