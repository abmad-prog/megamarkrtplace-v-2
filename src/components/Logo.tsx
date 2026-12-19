import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  variant?: "default" | "white";
}

export function Logo({ className, variant = "default" }: LogoProps): React.JSX.Element {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 select-none font-extrabold tracking-tight",
        className,
      )}
    >
      <span
        className={cn(
          "inline-flex h-9 w-9 items-center justify-center rounded-xl text-lg font-black shadow-card",
          variant === "white"
            ? "bg-white/15 text-primary-foreground"
            : "bg-brand-gradient text-primary-foreground",
        )}
      >
        M
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-xl font-extrabold tracking-tight",
            variant === "white" ? "text-primary-foreground" : "text-brand-gradient",
          )}
        >
          MEGA
        </span>
        <span
          className={cn(
            "text-[10px] font-semibold uppercase tracking-widest",
            variant === "white" ? "text-primary-foreground/65" : "text-muted-foreground",
          )}
        >
          Marketplace DZ
        </span>
      </span>
    </span>
  );
}
