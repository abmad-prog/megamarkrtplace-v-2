import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { UserCheck, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { followersCountLabel, useI18n } from "@/lib/i18n";
import { fetchIsFollowing, toggleFollow } from "@/lib/marketplace";

interface FollowButtonProps {
  sellerId: string;
  followers: number;
  className?: string;
  showCount?: boolean;
}

export function FollowButton({
  sellerId,
  followers,
  className,
  showCount = true,
}: FollowButtonProps): React.JSX.Element | null {
  const { userId } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [count, setCount] = useState(followers);
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);

  const { data: following = false } = useQuery({
    queryKey: ["follow", userId, sellerId],
    queryFn: () => (userId === null ? Promise.resolve(false) : fetchIsFollowing(userId, sellerId)),
    enabled: userId !== null,
  });

  if (userId === sellerId) {
    return showCount ? (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Users size={16} />
        {followersCountLabel(count, t)}
      </p>
    ) : null;
  }

  const isFollowing = optimistic ?? following;

  async function handleClick(): Promise<void> {
    if (userId === null) {
      toast.info(t("loginToFollow"));
      void navigate({ to: "/login" });
      return;
    }
    if (pending) {
      return;
    }
    const previous = isFollowing;
    const previousCount = count;
    setOptimistic(!previous);
    setCount(previous ? Math.max(0, previousCount - 1) : previousCount + 1);
    setPending(true);
    try {
      const next = await toggleFollow(userId, sellerId, previous);
      queryClient.setQueryData(["follow", userId, sellerId], next);
      setOptimistic(null);
      void queryClient.invalidateQueries({ queryKey: ["seller", sellerId] });
    } catch {
      setOptimistic(previous);
      setCount(previousCount);
      toast.error(t("followError"));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={showCount ? "space-y-2" : ""}>
      <Button
        type="button"
        variant={isFollowing ? "outline" : "default"}
        disabled={pending}
        onClick={() => {
          void handleClick();
        }}
        className={className ?? "w-full"}
      >
        {isFollowing ? <UserCheck size={16} /> : <UserPlus size={16} />}
        {isFollowing ? t("following") : t("follow")}
      </Button>
      {showCount && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Users size={16} />
          {followersCountLabel(count, t)}
        </p>
      )}
    </div>
  );
}
