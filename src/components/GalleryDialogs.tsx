import { ChevronLeft, ChevronRight, Copy, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { detailCopy } from "@/lib/detail-copy";

export interface GalleryDialogsProps {
  open: boolean;
  onOpenClose: () => void;
  sharing: boolean;
  onSharingClose: (value: boolean) => void;
  title: string;
  images: Array<string>;
  index: number;
  photo: string | undefined;
  zoom: number;
  pageUrl: string;
  copy: ReturnType<typeof detailCopy>;
  frameRef: React.RefObject<HTMLDivElement | null>;
  onMove: (direction: number) => void;
  onSetIndex: (index: number) => void;
  onZoomPercent: (value: number) => void;
  onZoomReset: () => void;
  onZoomToggle: () => void;
  onTouchStart: (event: React.TouchEvent) => void;
  onTouchMove: (event: React.TouchEvent) => void;
  onTouchEnd: () => void;
  onCopyText: (value: string, message: string) => void;
  FacebookIcon: () => React.JSX.Element;
  TelegramIcon: () => React.JSX.Element;
  TikTokIcon: () => React.JSX.Element;
}

function openShare(url: string): void {
  window.open(url, "_blank", "noopener,noreferrer");
}

export function GalleryDialogs(props: GalleryDialogsProps): React.JSX.Element {
  const { open, onOpenClose, sharing, onSharingClose, title, images, index, photo, zoom, pageUrl, copy, frameRef } = props;
  const MIN_ZOOM = 1;
  const MAX_ZOOM = 4;
  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(value) => { if (!value) {onOpenClose();} }}
      >
        <DialogContent
          className="flex h-[94dvh] w-[96vw] max-w-[1200px] flex-col p-4 sm:p-6"
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") {
              props.onMove(1);
            }
            if (event.key === "ArrowLeft") {
              props.onMove(-1);
            }
          }}
        >
          <DialogTitle className="pe-8 truncate">{title}</DialogTitle>
          <DialogDescription>
            {index + 1} / {images.length}
          </DialogDescription>
          <div className="flex min-h-0 flex-1 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              disabled={images.length < 2}
              aria-label={copy.previous}
              title={copy.previous}
              onClick={() => {
                props.onMove(-1);
              }}
              className="shrink-0"
            >
              <ChevronLeft />
            </Button>
            <div
              ref={frameRef}
              className="h-full min-w-0 flex-1 overflow-auto bg-muted rounded-md touch-pan-x touch-pan-y"
              onTouchStart={props.onTouchStart}
              onTouchMove={props.onTouchMove}
              onTouchEnd={props.onTouchEnd}
            >
              {photo !== undefined && (
                <img loading="lazy" decoding="async"
                  src={photo}
                  alt={title}
                  draggable={false}
                  style={zoom > MIN_ZOOM ? { width: `${String(zoom * 100)}%` } : undefined}
                  className={
                    zoom > MIN_ZOOM
                      ? "block max-w-none h-auto cursor-zoom-out"
                      : "h-full w-full object-contain cursor-zoom-in"
                  }
                  onClick={() => {
                    props.onZoomToggle();
                  }}
                />
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              disabled={images.length < 2}
              aria-label={copy.next}
              title={copy.next}
              onClick={() => {
                props.onMove(1);
              }}
              className="shrink-0"
            >
              <ChevronRight />
            </Button>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label={copy.zoomOut}
              title={copy.zoomOut}
              disabled={zoom <= MIN_ZOOM}
              onClick={() => {
                props.onZoomPercent(zoom - 0.5);
              }}
            >
              <ZoomOut />
            </Button>
            <button
              type="button"
              onClick={props.onZoomReset}
              className="min-w-16 h-9 rounded-full border border-border bg-card px-3 text-xs font-semibold"
            >
              {Math.round(zoom * 100)}%
            </button>
            <Button
              variant="outline"
              size="icon"
              aria-label={copy.zoomIn}
              title={copy.zoomIn}
              disabled={zoom >= MAX_ZOOM}
              onClick={() => {
                props.onZoomPercent(zoom + 0.5);
              }}
            >
              <ZoomIn />
            </Button>
          </div>
          <div className="flex justify-start sm:justify-center gap-2 overflow-x-auto shrink-0">
            {images.map((src, i) => (
              <button
                key={`${src}-${String(i)}`}
                type="button"
                onClick={() => {
                  props.onSetIndex(i);
                }}
                aria-label={`${copy.photos} ${String(i + 1)}`}
                className={`h-12 w-16 shrink-0 overflow-hidden rounded-md border ${
                  i === index ? "border-brand-pink border-2" : "border-border"
                }`}
              >
                <img loading="lazy" decoding="async" src={src} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={sharing} onOpenChange={onSharingClose}>
        <DialogContent className="max-w-md rounded-3xl">
          <DialogTitle>{copy.share}</DialogTitle>
          <DialogDescription>{title}</DialogDescription>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => {
                 props.onCopyText(pageUrl, copy.copied);
              }}
              className="flex flex-col items-center gap-2 rounded-2xl border border-border p-3 text-[11px] font-semibold hover:bg-muted"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-brand-pink/10 text-brand-pink">
                <Copy className="size-5" />
              </span>
              {copy.copy}
            </button>
            <button
              type="button"
              onClick={() => {
                openShare(
                  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`,
                );
              }}
              className="flex flex-col items-center gap-2 rounded-2xl border border-border p-3 text-[11px] font-semibold hover:bg-muted"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-[#1877F2]/10 text-[#1877F2]">
                <props.FacebookIcon />
              </span>
              Facebook
            </button>
            <button
              type="button"
              onClick={() => {
                openShare(
                  `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(title)}`,
                );
              }}
              className="flex flex-col items-center gap-2 rounded-2xl border border-border p-3 text-[11px] font-semibold hover:bg-muted"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-[#229ED9]/10 text-[#229ED9]">
                <props.TelegramIcon />
              </span>
              Telegram
            </button>
            <button
              type="button"
              onClick={() => {
                 props.onCopyText(`${title} ${pageUrl}`, copy.tiktokCopied);
              }}
              className="flex flex-col items-center gap-2 rounded-2xl border border-border p-3 text-[11px] font-semibold hover:bg-muted"
            >
              <span className="flex size-10 items-center justify-center rounded-full bg-foreground/10 text-foreground">
                <props.TikTokIcon />
              </span>
              TikTok
            </button>
          </div>
          <p className="text-[11px] text-muted-foreground">{copy.tiktokHint}</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
