import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FacebookIcon, InstagramIcon, TikTokIcon, YoutubeIcon } from "@/components/SocialIcons";
import { useI18n } from "@/lib/i18n";
import { fetchPlatformSettings } from "@/lib/marketplace";
import type { PublicPlatformSettings } from "@/lib/marketplace";
import { Logo } from "./Logo";

type SocialKind = "facebook" | "instagram" | "tiktok" | "youtube";

interface SocialItem {
  kind: SocialKind;
  label: string;
  href: string;
}

function httpUrl(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed === "") {
    return null;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

function socialItems(settings: PublicPlatformSettings | null | undefined): Array<SocialItem> {
  if (settings === null || settings === undefined) {
    return [];
  }
  const entries: Array<{ kind: SocialKind; label: string; value: string | null | undefined }> = [
    { kind: "facebook", label: "Facebook", value: settings.facebook_url },
    { kind: "instagram", label: "Instagram", value: settings.instagram_url },
    { kind: "tiktok", label: "TikTok", value: settings.tiktok_url },
    { kind: "youtube", label: "YouTube", value: settings.youtube_url },
  ];
  const items: Array<SocialItem> = [];
  for (const entry of entries) {
    const href = httpUrl(entry.value);
    if (href !== null) {
      items.push({ kind: entry.kind, label: entry.label, href });
    }
  }
  return items;
}


const SOCIAL_ICONS: Record<SocialKind, (props: { size?: number }) => React.JSX.Element> = {
  facebook: FacebookIcon,
  instagram: InstagramIcon,
  tiktok: TikTokIcon,
  youtube: YoutubeIcon,
};

function socialIcon(kind: SocialKind): React.JSX.Element {
  const Icon = SOCIAL_ICONS[kind];
  return <Icon size={20} />;
}

export function Footer(): React.JSX.Element {
  const { t } = useI18n();
  const { data: settings } = useQuery({
    queryKey: ["platform-settings"],
    queryFn: fetchPlatformSettings,
    staleTime: 5 * 60_000,
  });
  const links = socialItems(settings);

  return (
    <footer className="mt-auto bg-dark-surface pb-16 text-primary-foreground md:pb-0">
      <div className="w-full px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <Logo variant="white" />
            <p className="text-sm text-primary-foreground/65 mt-3 max-w-xs">{t("brandTagline")}</p>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary-foreground/75 mb-3">
              {t("marketplaceCol")}
            </h4>
            <ul className="space-y-2 text-sm text-primary-foreground/60">
              <li>
                <Link to="/search" search={{}} className="hover:text-primary-foreground">
                  {t("browseAds")}
                </Link>
              </li>
              <li>
                <Link to="/dashboard/create" className="hover:text-primary-foreground">
                  {t("postAd")}
                </Link>
              </li>
              <li>
                <Link
                  to="/search"
                  search={{ sort: "popular" }}
                  className="hover:text-primary-foreground"
                >
                  {t("featuredListings")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary-foreground/75 mb-3">
              {t("supportCol")}
            </h4>
            <ul className="space-y-2 text-sm text-primary-foreground/60">
              <li>
                <Link to="/how-it-works" className="hover:text-primary-foreground">
                  {t("howItWorks")}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-primary-foreground">
                  {t("contactUs")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-primary-foreground/75 mb-3">
              {t("legalCol")}
            </h4>
            <ul className="space-y-2 text-sm text-primary-foreground/60">
              <li>
                <Link to="/legal" className="hover:text-primary-foreground">
                  {t("legal")}
                </Link>
              </li>
            </ul>
          </div>
        </div>
        {links.length > 0 && (
          <div className="mt-8 pt-6 border-t border-primary-foreground/10 flex items-center justify-center gap-4">
            {links.map((item) => (
              <a
                key={item.kind}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.label}
                title={item.label}
                className="w-11 h-11 rounded-full border border-primary-foreground/20 text-primary-foreground/75 hover:text-primary-foreground hover:border-primary-foreground/50 inline-flex items-center justify-center transition-colors"
              >
                {socialIcon(item.kind)}
              </a>
            ))}
          </div>
        )}
      </div>
      <div className="border-t border-primary-foreground/10">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-primary-foreground/55">
          <p>© 2026 MEGA Marketplace Algeria. {t("rights")}</p>
          <p>69 Wilayas · DZD (DA) · AR / FR / EN</p>
        </div>
      </div>
    </footer>
  );
}
