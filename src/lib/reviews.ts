import { supabase } from "@/integrations/supabase/client";
import { fetchPublicSellerProfiles } from "./marketplace";
import type { PublicSellerProfile } from "./marketplace";

export interface SellerStats {
  listingsCount: number;
  reviewsCount: number;
  avgRating: number | null;
  responseRate: number;
  followersCount: number;
  isFollowing: boolean;
}

export interface SellerReview {
  id: string;
  seller_id: string;
  buyer_id: string;
  ad_id: string | null;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface SellerReviewWithBuyer {
  review: SellerReview;
  buyer: PublicSellerProfile | null;
}

const EMPTY_STATS: SellerStats = {
  listingsCount: 0,
  reviewsCount: 0,
  avgRating: null,
  responseRate: 0,
  followersCount: 0,
  isFollowing: false,
};

export async function fetchSellerStats(sellerId: string): Promise<SellerStats> {
  const { data, error } = await supabase.rpc("get_seller_stats", { p_seller_id: sellerId });
  if (error !== null) {
    throw new Error(error.message);
  }
  const row = data?.[0];
  if (row === undefined) {
    return EMPTY_STATS;
  }
  return {
    listingsCount: row.listings_count,
    reviewsCount: row.reviews_count,
    avgRating: row.avg_rating,
    responseRate: row.response_rate,
    followersCount: row.followers_count,
    isFollowing: row.is_following,
  };
}

export async function fetchSellerReviews(sellerId: string): Promise<Array<SellerReviewWithBuyer>> {
  const { data, error } = await supabase
    .from("seller_reviews")
    .select("id, seller_id, buyer_id, ad_id, rating, comment, created_at")
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error !== null) {
    throw new Error(error.message);
  }
  const reviews = data ?? [];
  const buyers = await fetchPublicSellerProfiles(reviews.map((review) => review.buyer_id));
  return reviews.map((review) => ({ review, buyer: buyers.get(review.buyer_id) ?? null }));
}

export async function fetchMySellerReview(
  sellerId: string,
  buyerId: string,
  adId: string | null,
): Promise<SellerReview | null> {
  let query = supabase
    .from("seller_reviews")
    .select("id, seller_id, buyer_id, ad_id, rating, comment, created_at")
    .eq("seller_id", sellerId)
    .eq("buyer_id", buyerId);
  query = adId === null ? query.is("ad_id", null) : query.eq("ad_id", adId);
  const { data, error } = await query.maybeSingle();
  if (error !== null) {
    throw new Error(error.message);
  }
  return data;
}

export interface ReviewInput {
  sellerId: string;
  buyerId: string;
  adId: string | null;
  rating: number;
  comment: string;
}

export async function saveSellerReview(input: ReviewInput): Promise<void> {
  const existing = await fetchMySellerReview(input.sellerId, input.buyerId, input.adId);
  if (existing === null) {
    const { error } = await supabase.from("seller_reviews").insert({
      seller_id: input.sellerId,
      buyer_id: input.buyerId,
      ad_id: input.adId,
      rating: input.rating,
      comment: input.comment.trim() === "" ? null : input.comment.trim(),
    });
    if (error !== null) {
      throw new Error(error.code);
    }
    return;
  }
  const { error } = await supabase
    .from("seller_reviews")
    .update({
      rating: input.rating,
      comment: input.comment.trim() === "" ? null : input.comment.trim(),
    })
    .eq("id", existing.id);
  if (error !== null) {
    throw new Error(error.code);
  }
}
