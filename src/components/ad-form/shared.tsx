import type { AdCondition, CategoryTreeNode } from "@/lib/marketplace";
import type { AdDeliveryOption } from "@/lib/delivery/types";
import type { TranslationKey } from "@/lib/i18n";
import type { AdAttributes, SpecField } from "@/lib/category-fields";

export type TranslateFn = (key: TranslationKey, vars?: Record<string, string | number>) => string;

export const fieldClass =
  "w-full h-12 px-4 rounded-xl bg-muted/60 border border-border text-sm outline-none transition-colors focus:border-brand-pink focus:bg-card";

export const labelClass = "block text-sm font-semibold mb-2";

export function SectionHeading({ title }: { title: string }): React.JSX.Element {
  return (
    <div className="space-y-3">
      <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">{title}</h2>
      <div className="h-px w-full bg-border" />
    </div>
  );
}

export function toggleArray(
  list: Array<string>,
  id: string,
  setter: (v: Array<string>) => void,
): void {
  if (list.includes(id)) {
    setter(list.filter((item) => item !== id));
  } else {
    setter([...list, id]);
  }
}

export interface PhotoItem {
  key: string;
  preview: string;
  url: string | null;
  file: File | null;
}

export interface CategoryLevel {
  options: Array<CategoryTreeNode>;
  value: string;
}

export interface AdFormStepData {
  title: string;
  description: string;
  condition: AdCondition;
  attributes: AdAttributes;
  specFields: Array<SpecField>;
  categoryLevels: Array<CategoryLevel>;
  parentIcon: React.ElementType;
  onTitle: (v: string) => void;
  onDescription: (v: string) => void;
  onCondition: (v: AdCondition) => void;
  onAttributes: (v: AdAttributes) => void;
  onPickLevel: (index: number, id: string) => void;
}

export interface AdFormPricingData {
  price: string;
  negotiable: boolean;
  wilaya: string;
  commune: string;
  communes: ReadonlyArray<string>;
  phone: string;
  deliveryCompanies: Array<AdDeliveryOption>;
  deliveryOptions: Array<string>;
  paymentOptions: Array<string>;
  onPrice: (v: string) => void;
  onNegotiable: (v: boolean) => void;
  onWilaya: (v: string) => void;
  onCommune: (v: string) => void;
  onPhone: (v: string) => void;
  onToggleDelivery: (slug: string) => void;
  onTogglePayment: (id: string) => void;
}

export interface AdFormPhotosData {
  maxImages: number;
  photos: Array<PhotoItem>;
  title: string;
  price: string;
  negotiable: boolean;
  wilaya: string;
  commune: string;
  onFiles: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemovePhoto: (key: string) => void;
  onMakeCover: (key: string) => void;
}
