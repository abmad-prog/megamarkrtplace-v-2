import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Tag } from "lucide-react";
import { toast } from "sonner";
import { getCommunesForWilaya, isValidAlgerianPhone } from "@/lib/algeria-locations";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { fetchCategoryTree, fetchPlatformSettings, uploadMarketplaceFile } from "@/lib/marketplace";
import { getSellerDeliveryOptions } from "@/lib/delivery.functions";
import type { AdCondition, AdRow } from "@/lib/marketplace";
import { CATEGORY_ICONS } from "@/components/CategoryCard";
import { categoryPath, flattenCategoryTree } from "@/lib/category-tree";
import { getSpecFields, readAttributes, validateSpecValues } from "@/lib/category-fields";
import type { AdAttributes } from "@/lib/category-fields";
import { toggleArray } from "@/components/ad-form/shared";
import type { PhotoItem } from "@/components/ad-form/shared";
import { AdFormStepDetails } from "@/components/ad-form/AdFormStepDetails";
import { AdFormStepPricing } from "@/components/ad-form/AdFormStepPricing";
import { AdFormStepPhotos } from "@/components/ad-form/AdFormStepPhotos";
import { AdFormStepper } from "@/components/ad-form/AdFormStepper";
import { AdFormFooter } from "@/components/ad-form/AdFormFooter";

export interface AdFormValues {
  title: string;
  description: string;
  price: number;
  negotiable: boolean;
  condition: AdCondition;
  category_id: string;
  wilaya: string;
  commune: string;
  phone: string | null;
  whatsapp: string | null;
  delivery_options: Array<string>;
  payment_options: Array<string>;
  images: Array<string>;
  attributes: AdAttributes;
}

interface AdFormProps {
  initial?: AdRow;
  submitLabel: string;
  onSubmit: (values: AdFormValues) => Promise<void>;
}

export function AdForm({ initial, submitLabel, onSubmit }: AdFormProps): React.JSX.Element {
  const { userId, profile, isBanned } = useAuth();
  const { t } = useI18n();
  const { data: categoryTree = [] } = useQuery({
    queryKey: ["category-tree"],
    queryFn: fetchCategoryTree,
  });
  const { data: deliveryCompanies = [] } = useQuery({
    queryKey: ["seller-delivery-options"],
    queryFn: () => getSellerDeliveryOptions(),
  });
  const { data: settings } = useQuery({
    queryKey: ["platform-settings"],
    queryFn: fetchPlatformSettings,
  });
  const maxImages = settings?.max_images_per_ad ?? 8;

  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [price, setPrice] = useState(initial === undefined ? "" : String(initial.price));
  const [negotiable, setNegotiable] = useState(initial?.negotiable ?? false);
  const [condition, setCondition] = useState<AdCondition>(initial?.condition ?? "USED");
  const flatCategories = useMemo(() => flattenCategoryTree(categoryTree), [categoryTree]);
  // The form keeps one id per level, root first, so a third level works too.
  const [pickedPath, setPickedPath] = useState<Array<string>>([]);
  const [attributes, setAttributes] = useState<AdAttributes>(
    readAttributes(initial?.attributes ?? {}),
  );
  const initialPath = useMemo(() => {
    const initialId = initial?.category_id;
    if (initialId === null || initialId === undefined) {
      return [];
    }
    return categoryPath(flatCategories, initialId).map((cat) => cat.id);
  }, [flatCategories, initial?.category_id]);
  const categoryPathIds = pickedPath.length > 0 ? pickedPath : initialPath;
  const rootId = categoryPathIds[0] ?? categoryTree[0]?.id ?? "";
  // The deepest picked id is the one saved on the ad.
  const resolvedCategoryId = categoryPathIds.at(-1) ?? rootId;
  const parentCategory = categoryTree.find((cat) => cat.id === rootId);
  const pickedCategory = flatCategories.find((cat) => cat.id === resolvedCategoryId);
  const specFields = getSpecFields(pickedCategory?.slug, parentCategory?.slug);
  const ParentIcon = CATEGORY_ICONS.get(parentCategory?.icon ?? "") ?? Tag;
  const categoryLevels = (() => {
    const levels: Array<{ options: typeof categoryTree; value: string }> = [];
    let options = categoryTree;
    for (let depth = 0; depth < 4 && options.length > 0; depth += 1) {
      const value = categoryPathIds[depth] ?? (depth === 0 ? rootId : "");
      levels.push({ options, value });
      const picked = options.find((cat) => cat.id === value);
      if (picked === undefined) {
        break;
      }
      options = picked.children;
    }
    return levels;
  })();
  const [wilaya, setWilaya] = useState(initial?.wilaya ?? profile?.wilaya ?? "Algiers");
  const [commune, setCommune] = useState(initial?.commune ?? profile?.commune ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? profile?.phone ?? "");
  const [deliveryOptions, setDeliveryOptions] = useState<Array<string>>(
    initial?.delivery_options ?? ["hand_to_hand"],
  );
  const [paymentOptions, setPaymentOptions] = useState<Array<string>>(
    initial?.payment_options ?? ["cash"],
  );
  const [photos, setPhotos] = useState<Array<PhotoItem>>(() =>
    (initial?.images ?? []).map((url) => ({ key: url, preview: url, url, file: null })),
  );
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const communes = getCommunesForWilaya(wilaya);
  function validateStep(current: 1 | 2): boolean {
    if (current === 1) {
      if (title.trim().length < 4) {
        toast.error(t("errTitle"));
        return false;
      }
      if (resolvedCategoryId === "") {
        toast.error(t("errCategory"));
        return false;
      }
      if (description.trim().length < 10) {
        toast.error(t("errDescription"));
        return false;
      }
      if (!validateSpecValues(specFields, attributes)) {
        toast.error(t("errSpecs"));
        return false;
      }
      return true;
    }
    const numericPrice = Number(price);
    if (price.trim() === "" || !Number.isFinite(numericPrice) || numericPrice < 0) {
      toast.error(t("errPrice"));
      return false;
    }
    if (phone.trim() !== "" && !isValidAlgerianPhone(phone.trim())) {
      toast.error(t("errPhone"));
      return false;
    }
    return true;
  }

  function handleNext(): void {
    if (step === 1 && validateStep(1)) {
      // Defer the state change so the click finishes before the footer button
      // swaps from "Next" to "Publish". Otherwise the browser completes the
      // click on the newly rendered submit button and publishes the ad.
      setTimeout(() => {
        setStep(2);
      }, 0);
    } else if (step === 2 && validateStep(2)) {
      setTimeout(() => {
        setStep(3);
      }, 0);
    }
  }

  function handleBack(): void {
    if (step === 2) {
      setStep(1);
    } else if (step === 3) {
      setStep(2);
    }
  }

  // Only reads the picked files into local previews. Nothing is uploaded until the form is saved.
  function handleFiles(e: React.ChangeEvent<HTMLInputElement>): void {
    if (e.target.files === null) {
      return;
    }
    const files = Array.from(e.target.files).slice(0, Math.max(0, maxImages - photos.length));
    if (files.length === 0) {
      e.target.value = "";
      return;
    }
    const stamp = Date.now();
    const prepared = files.map((file, index) => ({
      key: `${String(stamp)}-${String(index)}-${file.name}`,
      preview: URL.createObjectURL(file),
      url: null,
      file,
    }));
    setPhotos((prev) => [...prev, ...prepared]);
    e.target.value = "";
  }

  function removePhoto(key: string): void {
    setPhotos((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target !== undefined && target.file !== null) {
        URL.revokeObjectURL(target.preview);
      }
      return prev.filter((item) => item.key !== key);
    });
  }

  function makeCover(key: string): void {
    setPhotos((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target === undefined) {
        return prev;
      }
      return [target, ...prev.filter((item) => item.key !== key)];
    });
  }

  async function handleFormSubmit(e: React.SyntheticEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (step !== 3) {
      handleNext();
      return;
    }
    if (isBanned) {
      toast.error(t("errBanned"));
      return;
    }
    if (!validateStep(1) || !validateStep(2)) {
      return;
    }
    if (userId === null) {
      return;
    }
    const numericPrice = Number(price);
    const resolvedCategory = resolvedCategoryId;

    setSubmitting(true);
    try {
      setUploading(true);
      const resolved = await Promise.all(
        photos.map((photo): Promise<string | null> => {
          if (photo.url !== null) {
            return Promise.resolve(photo.url);
          }
          if (photo.file === null) {
            return Promise.resolve(null);
          }
          return uploadMarketplaceFile(userId, photo.file, "ads");
        }),
      );
      const uploadedImages = resolved.filter((item): item is string => item !== null);
      setUploading(false);

      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        price: numericPrice,
        negotiable,
        condition,
        category_id: resolvedCategory,
        wilaya,
        commune,
        phone: phone.trim() === "" ? null : phone.trim(),
        whatsapp: null,
        delivery_options: deliveryOptions.filter((slug) =>
          deliveryCompanies.some((company) => company.slug === slug),
        ),
        payment_options: paymentOptions,
        images: uploadedImages,
        attributes,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("uploadFailed"));
    } finally {
      setUploading(false);
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        void handleFormSubmit(e);
      }}
      className="space-y-8"
    >
      <AdFormStepper
        step={step}
        onGoTo={(next) => {
          if (next < step) {
            setStep(next);
          }
        }}
      />

      <div className="relative overflow-hidden bg-card border border-border rounded-3xl shadow-card p-6 sm:p-10">
        <span
          aria-hidden
          className="pointer-events-none absolute -top-32 -end-32 size-80 rounded-full bg-brand-pink/10 blur-3xl"
        />
        <div className="relative space-y-8">
          {step === 1 && (
            <AdFormStepDetails
              title={title}
              description={description}
              condition={condition}
              attributes={attributes}
              specFields={specFields}
              categoryLevels={categoryLevels}
              parentIcon={ParentIcon}
              onTitle={setTitle}
              onDescription={setDescription}
              onCondition={setCondition}
              onAttributes={setAttributes}
              onPickLevel={(index, id) => {
                const basePath =
                  categoryPathIds.length > 0 ? categoryPathIds : rootId === "" ? [] : [rootId];
                setPickedPath([...basePath.slice(0, index), id]);
                setAttributes({});
              }}
            />
          )}
          {step === 2 && (
            <AdFormStepPricing
              price={price}
              negotiable={negotiable}
              wilaya={wilaya}
              commune={commune}
              communes={communes}
              phone={phone}
              deliveryCompanies={deliveryCompanies}
              deliveryOptions={deliveryOptions}
              paymentOptions={paymentOptions}
              onPrice={setPrice}
              onNegotiable={setNegotiable}
              onWilaya={(value) => {
                setWilaya(value);
                setCommune("");
              }}
              onCommune={setCommune}
              onPhone={setPhone}
              onToggleDelivery={(slug) => {
                toggleArray(deliveryOptions, slug, setDeliveryOptions);
              }}
              onTogglePayment={(id) => {
                toggleArray(paymentOptions, id, setPaymentOptions);
              }}
            />
          )}
          {step === 3 && (
            <AdFormStepPhotos
              maxImages={maxImages}
              photos={photos}
              title={title}
              price={price}
              negotiable={negotiable}
              wilaya={wilaya}
              commune={commune}
              onFiles={handleFiles}
              onRemovePhoto={removePhoto}
              onMakeCover={makeCover}
            />
          )}
          <AdFormFooter
            step={step}
            submitLabel={submitLabel}
            submitting={submitting}
            uploading={uploading}
            isBanned={isBanned}
            onBack={handleBack}
            onNext={handleNext}
          />
        </div>
      </div>
    </form>
  );
}
