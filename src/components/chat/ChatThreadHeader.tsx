import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Flag,
  ImagePlus,
  MoreVertical,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import type { PublicSellerProfile } from "@/lib/marketplace";

export interface ChatAdSummary {
  id: string;
  user_id: string;
  title: string;
  images: Array<string>;
}

interface ChatThreadHeaderProps {
  peer: PublicSellerProfile | null;
  ad: ChatAdSummary | null;
  presenceText: string;
  onOrder?: (() => void) | undefined;
  onBack: () => void;
  onClear: () => void;
  onBlock: () => void;
  onReport: () => void;
}

/**
 * Listing summary, presence and the chat actions menu.
 * @param {ChatThreadHeaderProps} props Component props.
 * @param peer The peer value.
 * @param ad The ad value.
 * @param presenceText The presenceText value.
 * @param onOrder Handles the Order action.
 * @param onBack Handles the Back action.
 * @param onClear Handles the Clear action.
 * @param onBlock Handles the Block action.
 * @param onReport Handles the Report action.
 * @returns The header element.
 */
export function ChatThreadHeader({
  peer,
  ad,
  presenceText,
  onOrder,
  onBack,
  onClear,
  onBlock,
  onReport,
}: ChatThreadHeaderProps): React.JSX.Element {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const cover = ad?.images[0];

  return (
    <div className="h-16 px-3 sm:px-5 border-b border-border flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t("messages")}
          className="sm:hidden shrink-0"
          onClick={onBack}
        >
          <ArrowLeft />
        </Button>
        {ad === null ? (
          <div className="w-11 h-11 rounded-full bg-brand-gradient text-primary-foreground font-bold text-sm flex items-center justify-center overflow-hidden shrink-0">
            {peer?.avatar !== null && peer?.avatar !== undefined ? (
              <img
                src={peer.avatar}
                alt=""
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            ) : (
              (peer?.name ?? "U").slice(0, 2).toUpperCase()
            )}
          </div>
        ) : (
          <Link
            to="/ads/$id"
            params={{ id: ad.id }}
            className="w-11 h-11 rounded-xl bg-muted overflow-hidden shrink-0 flex items-center justify-center"
          >
            {cover === undefined ? (
              <ImagePlus size={18} className="text-muted-foreground" />
            ) : (
              <img
                src={cover}
                alt=""
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            )}
          </Link>
        )}
        <div className="min-w-0">
          <p className="font-bold text-base truncate">
            {ad === null ? (
              <span className="inline-flex items-center gap-1 min-w-0">
                <span className="truncate">{peer?.name ?? t("chat")}</span>
                {peer?.is_verified === true && (
                  <BadgeCheck size={15} className="text-status-info shrink-0" />
                )}
              </span>
            ) : (
              <Link to="/ads/$id" params={{ id: ad.id }} className="hover:underline">
                {ad.title}
              </Link>
            )}
          </p>
          <p className="text-xs text-muted-foreground truncate">{presenceText}</p>
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        {ad !== null && onOrder !== undefined && (
          <button
            type="button"
            onClick={onOrder}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-3 py-1.5 text-xs font-semibold text-primary-foreground"
          >
            <ShoppingBag size={13} /> {t("orderButtonShort")}
          </button>
        )}
        <div className="relative">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t("chatOptions")}
            onClick={() => {
              setMenuOpen((open) => !open);
            }}
          >
            <MoreVertical />
          </Button>
          {menuOpen && (
            <>
              <button
                type="button"
                aria-hidden
                tabIndex={-1}
                className="fixed inset-0 z-10 cursor-default"
                onClick={() => {
                  setMenuOpen(false);
                }}
              />
              <div className="absolute end-0 top-11 z-20 w-52 rounded-xl border border-border bg-card shadow-card p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onClear();
                  }}
                  className="w-full text-start px-3 py-2 rounded-lg text-sm hover:bg-muted inline-flex items-center gap-2"
                >
                  <Trash2 size={15} /> {t("clearChat")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onBlock();
                  }}
                  className="w-full text-start px-3 py-2 rounded-lg text-sm hover:bg-muted inline-flex items-center gap-2"
                >
                  <Ban size={15} /> {t("blockUser")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onReport();
                  }}
                  className="w-full text-start px-3 py-2 rounded-lg text-sm text-status-error hover:bg-muted inline-flex items-center gap-2"
                >
                  <Flag size={15} /> {t("reportUser")}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
