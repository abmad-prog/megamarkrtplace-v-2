import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import banner1 from "@/assets/banner1.webp";
import banner2 from "@/assets/banner2.webp";
import { cn } from "@/lib/utils";

const SLIDES = [
  { src: banner1, alt: "MEGA Marketplace — Buy and sell across Algeria's 69 Wilayas" },
  { src: banner2, alt: "MEGA Marketplace — Cars, Real Estate, Phones and Electronics in DZD" },
];

export function HeroCarousel(): React.JSX.Element {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: "start" });
  const [selected, setSelected] = useState(0);

  const scrollTo = useCallback(
    (idx: number): void => {
      emblaApi?.scrollTo(idx);
    },
    [emblaApi],
  );

  useEffect(() => {
    if (emblaApi === undefined) {
      return () => {
        // no-op
      };
    }
    const onSelect = (): void => {
      setSelected(emblaApi.selectedScrollSnap());
    };
    onSelect();
    emblaApi.on("select", onSelect);
    const timer = window.setInterval(() => {
      emblaApi.scrollNext();
    }, 3500);
    return () => {
      window.clearInterval(timer);
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  return (
    <section className="relative overflow-hidden bg-card shadow-card sm:rounded-2xl sm:border sm:border-border">
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {SLIDES.map((slide) => (
            <div key={slide.src} className="relative flex-[0_0_100%] min-w-0">
              <img loading="lazy" decoding="async"
                src={slide.src}
                alt={slide.alt}
                className="block h-[170px] w-full object-cover object-center select-none sm:h-[220px] lg:h-[280px] xl:h-[320px]"
                draggable={false}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="absolute bottom-3 start-1/2 -translate-x-1/2 flex items-center gap-1.5">
        {SLIDES.map((slide, idx) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => {
              scrollTo(idx);
            }}
            aria-label={`Slide ${idx + 1}`}
            className={cn(
              "rounded-full transition-all duration-300",
              selected === idx ? "w-6 h-2 bg-card" : "w-2 h-2 bg-card/60 hover:bg-card/80",
            )}
          />
        ))}
      </div>
    </section>
  );
}
