import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  CalendarDays,
  Camera,
  CreditCard,
  MapPin,
  MoreVertical,
  Pencil,
  Phone,
  Star,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/DashboardShell";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { useMyAccount } from "@/lib/account-type";
import { accountTypeLabelKey } from "@/lib/account-labels";
import {
  ALGERIA_WILAYAS,
  PAYMENT_OPTIONS,
  getCommunesForWilaya,
  isValidAlgerianPhone,
} from "@/lib/algeria-locations";
import { useAuth } from "@/lib/auth";
import { formatJoinDate } from "@/lib/dates";
import { useI18n } from "@/lib/i18n";

import { uploadMarketplaceFile } from "@/lib/marketplace";
import { fetchSellerReviews, fetchSellerStats } from "@/lib/reviews";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Profile — MEGA Marketplace" },
      {
        name: "description",
        content: "See your profile the way buyers see it on MEGA Marketplace.",
      },
      { property: "og:title", content: "Profile — MEGA Marketplace" },
      { property: "og:description", content: "Your MEGA Marketplace profile." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProfilePage,
});

function StatCell({
  value,
  label,
  accent = false,
  star = false,
}: {
  value: string;
  label: string;
  accent?: boolean;
  star?: boolean;
}): React.JSX.Element {
  return (
    <div className="px-3 py-3 sm:px-5 sm:py-4 min-w-0">
      <p
        className={`flex items-center gap-1 text-lg sm:text-2xl font-extrabold tracking-tight ${
          accent ? "text-brand-pink" : "text-foreground"
        }`}
      >
        <span className="truncate">{value}</span>
        {star && <Star size={15} className="shrink-0 fill-brand-pink text-brand-pink" />}
      </p>
      <p className="mt-0.5 text-[9px] sm:text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
        {label}
      </p>
    </div>
  );
}

function ProfilePage(): React.JSX.Element {
  const { userId, profile, refreshProfile } = useAuth();
  const { lang, t } = useI18n();
  const { isLoading: accountLoading } = useMyAccount();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);

  const { data: stats } = useQuery({
    queryKey: ["seller-stats", userId],
    queryFn: () => (userId === null ? null : fetchSellerStats(userId)),
    enabled: userId !== null,
  });
  const { data: reviews = [] } = useQuery({
    queryKey: ["seller-reviews", userId],
    queryFn: () => (userId === null ? [] : fetchSellerReviews(userId)),
    enabled: userId !== null,
  });

  async function handleIndividualSaved(): Promise<void> {
    setEditing(false);
    await refreshProfile();
    await queryClient.invalidateQueries({ queryKey: ["seller", userId] });
    await queryClient.invalidateQueries({ queryKey: ["seller-stats", userId] });
  }

  if (accountLoading) {
    return (
      <DashboardShell>
        <div className="space-y-3">
          <div className="h-40 rounded-3xl bg-muted animate-pulse" />
          <div className="h-24 rounded-3xl bg-muted animate-pulse" />
        </div>
      </DashboardShell>
    );
  }

  if (editing) {
    return (
      <DashboardShell>
        <div className="space-y-6 max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t("editProfile")}
            </h1>
          </div>
          <IndividualProfileForm
            onCancel={() => {
              setEditing(false);
            }}
            onSaved={() => {
              void handleIndividualSaved();
            }}
          />
        </div>
      </DashboardShell>
    );
  }

  const isVerified = Boolean(profile?.email_verified) && Boolean(profile?.phone_verified);
  const displayName = profile?.name ?? null;
  const displayAvatar = profile?.avatar ?? null;
  const displayBio = profile?.bio ?? null;
  const displayWilaya = profile?.wilaya ?? null;
  const displayCommune = profile?.commune ?? null;
  const displayPhone = (profile?.show_phone ?? false) ? (profile?.phone ?? null) : null;
  const paymentOptions = profile?.payment_options ?? [];
  const createdAt = profile?.created_at ?? null;
  const locationParts = [displayCommune, displayWilaya].filter(
    (value): value is string => value !== null && value !== "",
  );
  const location = locationParts.join(" · ");
  const ratingLabel =
    stats === undefined || stats === null || stats.avgRating === null
      ? "—"
      : stats.avgRating.toFixed(1);
  const reviewsLabel = `${stats?.reviewsCount ?? reviews.length} ${t("statsReviews")}`;
  const paymentLabels = paymentOptions.flatMap((paymentId) => {
    const option = PAYMENT_OPTIONS.find((item) => item.id === paymentId);
    return option === undefined ? [] : [{ id: paymentId, label: option[lang] }];
  });

  return (
    <DashboardShell>
      <div className="space-y-6 max-w-4xl">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0">
              <div
                className={`size-24 sm:size-28 overflow-hidden bg-muted border border-border flex items-center justify-center text-2xl font-bold text-primary $              "rounded-full"`}
              >
                {displayAvatar === null || displayAvatar === "" ? (
                  (displayName ?? "U").slice(0, 2).toUpperCase()
                ) : (
                  <img
                    loading="lazy"
                    decoding="async"
                    src={displayAvatar}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              {isVerified && (
                <span className="absolute -bottom-0.5 -end-0.5 rounded-full bg-card p-1 shadow-card">
                  <BadgeCheck className="size-5 text-status-info" aria-label={t("verifiedBadge")} />
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex flex-wrap items-center gap-2 break-words">
                {displayName ?? t("sellerInfo")}
                {isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-status-info/12 px-2.5 py-1 text-xs font-semibold text-status-info">
                    <BadgeCheck size={14} aria-hidden />
                    {t("verifiedBadge")}
                  </span>
                )}
              </h1>
              <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-brand-pink/10 px-3 py-1 text-[11px] font-semibold text-brand-pink">
                {t(accountTypeLabelKey())}
              </span>
              <p className="mt-2 text-sm text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
                {location !== "" && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={15} className="shrink-0" />
                    {location}
                  </span>
                )}
                {createdAt !== null && (
                  <>
                    {location !== "" && (
                      <span aria-hidden className="text-muted-foreground/60">
                        •
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={14} className="shrink-0" />
                      {t("memberSince")} {formatJoinDate(createdAt, lang)}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditing(true);
            }}
            className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-brand-gradient text-primary-foreground text-sm font-semibold shadow-card hover:opacity-95 shrink-0"
          >
            <Pencil size={16} /> {t("editProfile")}
          </button>
        </header>

        <section
          aria-label={t("sellerStats")}
          className="grid grid-cols-2 rounded-2xl border border-border bg-card shadow-card overflow-hidden divide-x divide-border rtl:divide-x-reverse sm:grid-cols-4"
        >
          <StatCell value={`${stats?.listingsCount ?? 0}`} label={t("statsListings")} accent />
          <StatCell value={`${stats?.followersCount ?? 0}`} label={t("statsFollowers")} />
          <StatCell
            value={ratingLabel}
            label={reviewsLabel}
            star={stats !== undefined && stats !== null && stats.avgRating !== null}
          />
          <StatCell value={`${stats?.responseRate ?? 0}%`} label={t("statsResponseRate")} />
        </section>

        <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
          <div className="space-y-3 min-w-0">
            <div className="rounded-2xl border border-border bg-card shadow-card px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="size-8 rounded-xl bg-brand-gradient text-primary-foreground flex items-center justify-center shadow-card shrink-0">
                  <UserRound size={16} />
                </span>
                <h2 className="text-sm font-bold">{t("bioLabel")}</h2>
              </div>
              <p className="mt-2 text-sm leading-6 whitespace-pre-wrap break-words text-muted-foreground">
                {displayBio ?? t("profileNoBio")}
              </p>
            </div>

            {displayPhone !== null && displayPhone !== "" && (
              <div className="rounded-2xl border border-border bg-card shadow-card px-4 py-3 flex items-center gap-2.5">
                <span className="size-8 rounded-xl bg-brand-gradient text-primary-foreground flex items-center justify-center shadow-card shrink-0">
                  <Phone size={16} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold">{t("aboutPhone")}</h2>
                  <a
                    href={`tel:${displayPhone}`}
                    className="text-sm font-semibold tracking-wide text-muted-foreground hover:text-brand-pink"
                    dir="ltr"
                  >
                    {displayPhone}
                  </a>
                </div>
              </div>
            )}


          </div>

          <div className="space-y-3 min-w-0">
            <div className="rounded-2xl border border-border bg-card shadow-card px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="size-8 rounded-xl bg-brand-gradient text-primary-foreground flex items-center justify-center shadow-card shrink-0">
                  <CreditCard size={16} />
                </span>
                <h2 className="text-sm font-bold">{t("aboutPayment")}</h2>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {paymentLabels.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("noPaymentDetails")}</p>
                ) : (
                  paymentLabels.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-semibold"
                    >
                      <CreditCard size={14} className="text-brand-pink" />
                      {item.label}
                    </span>
                  ))
                )}
              </div>
            </div>

            {location !== "" && (
              <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden flex flex-col h-56">
                <div className="flex items-center gap-2 px-4 py-3 shrink-0">
                  <MapPin size={16} className="text-brand-pink shrink-0" />
                  <span className="text-sm font-bold">{t("aboutLocation")}</span>
                  <span className="text-sm text-muted-foreground truncate">{location}</span>
                </div>
                <iframe
                  title={`${t("aboutLocation")} — ${location}`}
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(`${location}, Algeria`)}&t=&z=13&ie=UTF8&iwloc=&output=embed`}
                  className="w-full flex-1 min-h-0 border-0"
                  loading="lazy"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

function toggleOption(list: Array<string>, id: string): Array<string> {
  return list.includes(id) ? list.filter((value) => value !== id) : [...list, id];
}

function IndividualProfileForm({
  onCancel,
  onSaved,
}: {
  onCancel: () => void;
  onSaved: () => void;
}): React.JSX.Element {
  const { userId, profile } = useAuth();
  const { lang, t } = useI18n();
  const [name, setName] = useState(profile?.name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [showPhone, setShowPhone] = useState(profile?.show_phone ?? false);
  const [paymentOptions, setPaymentOptions] = useState<Array<string>>(
    profile?.payment_options ?? [],
  );
  const [wilaya, setWilaya] = useState(profile?.wilaya ?? "Algiers");
  const [commune, setCommune] = useState(profile?.commune ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [avatar, setAvatar] = useState<string | null>(profile?.avatar ?? null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (profile !== null) {
      setName(profile.name);
      setPhone(profile.phone ?? "");
      setShowPhone(profile.show_phone);
      setPaymentOptions(profile.payment_options);
      setWilaya(profile.wilaya ?? "Algiers");
      setCommune(profile.commune ?? "");
      setBio(profile.bio ?? "");
      setAvatar(profile.avatar);
      setAvatarPreview(null);
    }
  }, [profile]);

  const communes = getCommunesForWilaya(wilaya);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    if (userId === null || file === undefined) {
      return;
    }
    try {
      const url = await uploadMarketplaceFile(userId, file, "avatars");
      setAvatar(url);
      setAvatarPreview(URL.createObjectURL(file));
      toast.success(t("avatarUploaded"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("uploadFailed"));
    } finally {
      e.target.value = "";
    }
  }

  function removeAvatar(): void {
    setAvatar(null);
    setAvatarPreview(null);
    toast.success(t("photoRemoved"));
  }

  async function handleSave(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (userId === null) {
      return;
    }
    if (phone.trim() !== "" && !isValidAlgerianPhone(phone.trim())) {
      toast.error(t("invalidPhone"));
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        name: name.trim(),
        phone: phone.trim() === "" ? null : phone.trim(),
        show_phone: phone.trim() === "" ? false : showPhone,
        payment_options: paymentOptions,
        wilaya,
        commune: commune === "" ? null : commune,
        bio: bio.trim() === "" ? null : bio.trim(),
        avatar,
        cover_image: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId);
    setSaving(false);
    if (error !== null) {
      toast.error(error.message);
      return;
    }
    toast.success(t("profileUpdated"));
    onSaved();
  }

  return (
    <form
      onSubmit={(e) => void handleSave(e)}
      className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-card space-y-5"
    >
      <div className="flex items-center gap-4">
        <div className="relative w-20 h-20 shrink-0">
          <div className="w-20 h-20 rounded-full bg-brand-gradient text-primary-foreground text-xl font-bold flex items-center justify-center overflow-hidden">
            {avatarPreview === null && avatar === null ? (
              (name || "U").slice(0, 2).toUpperCase()
            ) : (
              <img
                loading="lazy"
                decoding="async"
                src={avatarPreview ?? avatar ?? ""}
                alt={name}
                className="w-full h-full object-cover"
              />
            )}
          </div>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleAvatarUpload(e)}
            className="hidden"
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t("photoOptions")}
                className="absolute bottom-0 end-0 w-7 h-7 rounded-full bg-card border border-border shadow-card flex items-center justify-center hover:bg-muted"
              >
                <MoreVertical size={14} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() => {
                  avatarInputRef.current?.click();
                }}
              >
                <Camera size={15} /> {t("changePhoto")}
              </DropdownMenuItem>
              <DropdownMenuItem
                disabled={avatarPreview === null && avatar === null}
                onSelect={removeAvatar}
              >
                <Trash2 size={15} /> {t("removePhoto")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold mb-1.5">{t("fullName")}</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
            className="w-full h-11 px-4 rounded-xl bg-muted border border-border text-sm outline-none focus:border-brand-pink"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">
            {t("phoneLabel")}
            <span className="ms-1 font-normal text-muted-foreground">· {t("phoneOptional")}</span>
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
            }}
            placeholder="0550 12 34 56"
            className="w-full h-11 px-4 rounded-xl bg-muted border border-border text-sm outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">{t("wilayaLabel")}</label>
          <select
            value={wilaya}
            onChange={(e) => {
              setWilaya(e.target.value);
              setCommune("");
            }}
            className="w-full h-11 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
          >
            {ALGERIA_WILAYAS.map((w) => (
              <option key={w.code} value={w.name}>
                {w.code} - {w.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">{t("communeLabel")}</label>
          <select
            value={commune}
            onChange={(e) => {
              setCommune(e.target.value);
            }}
            className="w-full h-11 px-3 rounded-xl bg-muted border border-border text-sm outline-none"
          >
            <option value="">{t("selectCommune")}</option>
            {communes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2 flex items-start gap-3 rounded-xl bg-muted border border-border p-4">
          <input
            id="show-phone"
            type="checkbox"
            checked={showPhone}
            disabled={phone.trim() === ""}
            onChange={(e) => {
              setShowPhone(e.target.checked);
            }}
            className="mt-0.5 size-4 accent-brand-pink"
          />
          <label htmlFor="show-phone" className="text-sm leading-5">
            <span className="block font-semibold">{t("showPhonePublic")}</span>
            <span className="block text-xs text-muted-foreground">{t("showPhonePublicHint")}</span>
          </label>
        </div>
        <div className="sm:col-span-2 space-y-2.5">
          <p className="text-xs font-semibold">{t("paymentOptions")}</p>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_OPTIONS.map((option) => {
              const active = paymentOptions.includes(option.id);
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setPaymentOptions(toggleOption(paymentOptions, option.id));
                  }}
                  className={
                    active
                      ? "px-3.5 py-2 rounded-full bg-brand-gradient text-primary-foreground text-xs font-semibold"
                      : "px-3.5 py-2 rounded-full bg-muted text-foreground/80 border border-border text-xs font-medium"
                  }
                >
                  {option[lang]}
                </button>
              );
            })}
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold mb-1.5">{t("bioLabel")}</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => {
              setBio(e.target.value);
            }}
            className="w-full p-4 rounded-xl bg-muted border border-border text-sm outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={saving}
          className="px-6 h-11 rounded-xl bg-brand-gradient text-primary-foreground text-sm font-semibold disabled:opacity-60"
        >
          {saving ? t("saving") : t("saveChanges")}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="px-6 h-11 rounded-xl border border-border text-sm font-semibold hover:bg-muted disabled:opacity-60"
        >
          {t("cancel")}
        </button>
      </div>
    </form>
  );
}
