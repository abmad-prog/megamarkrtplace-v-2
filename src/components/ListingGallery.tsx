import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  Heart,
  Images,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { detailCopy } from "@/lib/detail-copy";

const GalleryDialogs = lazy(async () => {
  const mod = await import("./GalleryDialogs");
  return { default: mod.GalleryDialogs };
});

interface GalleryProps {
  images: Array<string>;
  title: string;
  favorited: boolean;
  onFavorite: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

function touchDistance(touches: React.TouchList): number {
  const first = touches[0];
  const second = touches[1];
  if (first === undefined || second === undefined) {
    return 0;
  }
  return Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY);
}

function FacebookIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current">
      <path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.4h-1.2c-1.2 0-1.6.8-1.6 1.6V12h2.7l-.4 2.9h-2.3v7A10 10 0 0 0 22 12z" />
    </svg>
  );
}

function TelegramIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current">
      <path d="M21.9 4.3 3.4 11.4c-1.1.4-1.1 1.1-.2 1.4l4.6 1.4 1.8 5.5c.2.6.4.7 1 .3l2.5-1.8 4.7 3.5c.9.5 1.4.2 1.7-.8l3-14.2c.3-1.2-.4-1.7-1.1-1.4zM9.4 14.3l9.3-5.9c.5-.3.9-.1.5.2l-7.7 7-.3 3-1.8-4.3z" />
    </svg>
  );
}

function TikTokIcon(): React.JSX.Element {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-current">
      <path d="M16.6 3h-2.4v11.2a2.9 2.9 0 1 1-2.9-2.9c.4 0 .8.1 1.2.2V8.7a5.7 5.7 0 1 0 4.1 5.5V8.9c1.2.8 2.4 1.2 3.8 1.1V7.4c-2.1-.3-3.4-1.8-3.8-3.9z" />
    </svg>
  );
}

export function ListingGallery({
  images,
  title,
  favorited,
  onFavorite,
}: GalleryProps): React.JSX.Element {
  const { lang } = useI18n();
  const copy = detailCopy(lang);
  const [open, setOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null);
  const photo = images[index];
  const cover = images[0];
  const thumbs = images.slice(1);
  const pageUrl = typeof window === "undefined" ? "" : window.location.href;

  function move(direction: number): void {
    setIndex((current) => (current + direction + images.length) % images.length);
    setZoom(MIN_ZOOM);
  }

  function openViewer(at: number): void {
    setIndex(at);
    setZoom(MIN_ZOOM);
    setOpen(true);
  }

  useEffect(() => {
    const node = frameRef.current;
    function handleWheel(event: WheelEvent): void {
      if (!event.ctrlKey) {
        return;
      }
      event.preventDefault();
      setZoom((current) => clampZoom(current - event.deltaY * 0.01));
    }
    if (node !== null) {
      node.addEventListener("wheel", handleWheel, { passive: false });
    }
    return () => {
      if (node !== null) {
        node.removeEventListener("wheel", handleWheel);
      }
    };
  }, [open]);

  function handleTouchStart(event: React.TouchEvent): void {
    if (event.touches.length === 2) {
      pinchRef.current = { distance: touchDistance(event.touches), zoom };
    }
  }

  function handleTouchMove(event: React.TouchEvent): void {
    const pinch = pinchRef.current;
    if (pinch === null || pinch.distance === 0 || event.touches.length !== 2) {
      return;
    }
    setZoom(clampZoom((pinch.zoom * touchDistance(event.touches)) / pinch.distance));
  }

  function handleTouchEnd(): void {
    pinchRef.current = null;
  }

  async function copyText(value: string, message: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(message);
    } catch {
      toast.error(copy.copyError);
    }
  }

  return (
    <>
      <div className="space-y-2">
        <div className="relative overflow-hidden rounded-xl bg-muted">
          {cover === undefined ? (
            <div className="flex h-[260px] items-center justify-center text-muted-foreground sm:h-[380px]">
              {copy.noPhotos}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                openViewer(0);
              }}
              aria-label={`${copy.photos} 1`}
              className="block h-[260px] w-full sm:h-[380px]"
            >
              <img loading="lazy" decoding="async"
                src={cover}
                alt={title}
                className="h-full w-full object-contain transition-transform duration-300 hover:scale-[1.02]"
              />
            </button>
          )}
          <div className="absolute top-3 end-3 flex gap-2">
            <Button
              variant="outline"
              size="icon"
              title={copy.share}
              aria-label={copy.share}
              className="rounded-full bg-card"
              onClick={() => {
                setSharing(true);
              }}
            >
              <Share2 />
            </Button>
            <Button
              variant="outline"
              size="icon"
              title={favorited ? copy.saved : copy.save}
              aria-label={favorited ? copy.saved : copy.save}
              className="rounded-full bg-card"
              onClick={onFavorite}
            >
              <Heart className={favorited ? "fill-brand-pink text-brand-pink" : ""} />
            </Button>
          </div>
          {cover !== undefined && (
            <span className="pointer-events-none absolute top-3 start-3 inline-flex items-center gap-1.5 rounded-full bg-card/90 px-2.5 py-1 text-[11px] font-semibold shadow-card">
              <Images size={13} className="text-brand-pink" />
              {images.length}
            </span>
          )}
        </div>

        {thumbs.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {thumbs.map((src, i) => (
              <button
                key={`${src}-${String(i)}`}
                type="button"
                onClick={() => {
                  openViewer(i + 1);
                }}
                aria-label={`${copy.photos} ${String(i + 2)}`}
                className="h-16 w-20 shrink-0 overflow-hidden rounded-lg border border-border bg-muted sm:h-20 sm:w-24"
              >
                <img
                  src={src}
                  alt={`${title} — ${String(i + 2)}`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {(open || sharing) && (
        <Suspense fallback={null}>
          <GalleryDialogs
            open={open}
            onOpenClose={() => { setOpen(false); setZoom(MIN_ZOOM); }}
            sharing={sharing}
            onSharingClose={setSharing}
            title={title}
            images={images}
            index={index}
            photo={photo}
            zoom={zoom}
            pageUrl={pageUrl}
            copy={copy}
            frameRef={frameRef}
            onMove={move}
            onSetIndex={(i) => { setIndex(i); setZoom(MIN_ZOOM); }}
            onZoomPercent={(value) => { setZoom(clampZoom(value)); }}
            onZoomReset={() => { setZoom(MIN_ZOOM); }}
            onZoomToggle={() => { setZoom((current) => (current > MIN_ZOOM ? MIN_ZOOM : 2)); }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onCopyText={(value, message) => { void copyText(value, message); }}
            FacebookIcon={FacebookIcon}
            TelegramIcon={TelegramIcon}
            TikTokIcon={TikTokIcon}
          />
        </Suspense>
      )}

    </>
  );
}
