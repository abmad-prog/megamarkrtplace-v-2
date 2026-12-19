import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  size?: number;
  className?: string;
}

/**
 * Show a five star row filled to the given rating.
 * @param props Rating from 0 to 5, star size and extra classes.
 * @returns The star row.
 */
export function StarRating(props: StarRatingProps): React.JSX.Element {
  const { rating, size = 14, className } = props;
  const filled = Math.round(rating);
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          size={size}
          className={
            index <= filled ? "fill-brand-pink text-brand-pink" : "text-muted-foreground/40"
          }
        />
      ))}
    </span>
  );
}
