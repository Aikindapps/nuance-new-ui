// NIC-381/NIC-382 §6.4 / NIC-370 §6.6 — Publication details + styling form.
//
// Mirrors ProfileEditInner in src/routes/Profile.tsx:
//   - State seeded once at mount; no re-seed effect.
//   - isDirty guard; disabled save while not dirty or while saving.
//   - Social-link passthrough: named platforms are ONLY "x" and "distrikt".
//     Any other stored URLs are round-tripped verbatim (otherLinks) so
//     linkedin / reddit / custom URLs are never silently dropped on save.
//   - Image upload (NIC-382): 5 MB pre-check before calling useImageUpload.
//     The shared hook has its own 10 MB cap for article images — left unchanged.
//   - Styling group (NIC-370): primaryColor picker, font select.
//     Saved via updatePublicationStyling (only when styling changed).
//
// Design ref: Figma 1:42221 / 1:42313 / 1:42309 / 1:42237 / 1:42240 / 1848:7904.
// Form container: 448-wide column, 24px vertical gaps, labels GT Walsheim
// 16 / Bold / black · line-height 24px (token --text-label--line-height).
// Inputs: radius 6 (rounded-[calc(6*var(--fpx))]), border ink-border/10.

import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { Link, useBlocker } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import Button from "@mui/material/Button";
import { useActors } from "../../../contexts/useActors";
import { useToast } from "../../../services/toast";
import { useModal } from "../../../services/modal/useModal";
import { Popup } from "../../../components/ui/Popup";
import {
  primaryButtonSx,
  secondaryButtonSx,
} from "../../../components/ui/modalButtons";
import type {
  Publication,
  SocialLinksObject,
} from "../../../candid/Publisher/declarations/Publisher.did";
import { detectSocialPlatform } from "../../article/lib/socialChannels";
import { SocialIcon } from "../../../components/ui/icons/SocialIcon";
import { IconChevronDown } from "../../../components/ui/icons/IconChevronDown";
import { Avatar } from "../../../components/ui/Avatar";
import { useImageUpload } from "../../write/hooks/useImageUpload";
import {
  publicationSettingsCopy as copy,
  publicationPlansCopy,
  imageUploadCopy,
} from "../../../constants/copy";
import { SubscriptionPlansSection } from "../../subscriptionPlans/SubscriptionPlansSection";
import {
  CardPaymentsBlock,
  CardDisclaimer,
  UsdPriceError,
  UsdPriceRow,
} from "../../subscriptionPlans/CardPaymentsBlock";
import { usePublicationSubscriptionPlans } from "../../subscriptionPlans/usePublicationSubscriptionPlans";
import { useCardPayments } from "../../subscriptionPlans/useCardPayments";
import { PaymentAddressSection } from "./PaymentAddressSection";
import { PrimaryColorPicker } from "./PrimaryColorPicker";
import { IllustrationNoImages } from "../../../components/ui/icons/IllustrationNoImages";
import { IconImage } from "../../../components/ui/icons/IconImage";
import { CtaIconPicker } from "./CtaIconPicker";
import { PublicationCtaBar } from "./PublicationCtaBar";
import { isCtaEmpty } from "../lib/cta";
import { CategoriesEditor, type CategoryRow } from "./CategoriesEditor";
import {
  CONFIRM_DIALOG_TITLE_ID,
  ConfirmDialog,
} from "../../../components/ui/ConfirmDialog";
import {
  categorySlug,
  droppedCategories,
  parseCategoryCount,
} from "../lib/categories";
import {
  categoryDropWarningBody,
  type CategoryInUse,
} from "../lib/categoryDropWarning";

// Subscription plans heading on this page: 22/32 Bold, -0.44 tracking, Black/100 (Figma 3404:15335), same size/weight as Categories
const planHeadingClass =
  "text-[length:calc(22*var(--fpx))] font-bold leading-[calc(32*var(--fpx))] tracking-[calc(-0.44*var(--fpx))] text-ink";

// 5 MB pre-check enforced client-side BEFORE calling useImageUpload.
// The shared useImageUpload hook has its own 10 MB cap (for article images);
// that cap is intentionally left at 10 MB.
const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

// Header image minimum width (State 3, Figma 1891:3080).
const HEADER_IMAGE_MIN_WIDTH = 1312;

// URL validation for the social-link fields (State 1, Figma 1891:2830).
// Non-empty values must be an absolute http(s) URL WITH an explicit scheme:
// the frame shows "raven.x" / "htp:/raven" as errors, so a bare domain is
// rejected (no auto-prepend of https://). Empty is allowed (caller-gated).
function isValidUrl(value: string): boolean {
  let u: URL;
  try {
    u = new URL(value.trim());
  } catch {
    return false;
  }
  return u.protocol === "http:" || u.protocol === "https:";
}

// Read a selected image's natural width without uploading it (State 3).
// Mirrors the new Image() + createObjectURL idiom in AvatarCropper.tsx.
function readImageWidth(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img.naturalWidth);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read image"));
    };
    img.src = url;
  });
}

// aria-labelledby target for the unsaved-changes guard popup (State 3).
const LEAVE_GUARD_TITLE_ID = "pub-settings-leave-guard-title";

// The two named social platforms this form exposes as labelled inputs.
// All other detected platforms are carried through untouched (otherLinks).
const PUB_SOCIAL_PLATFORMS = ["x", "distrikt"] as const;
type PubSocialPlatform = (typeof PUB_SOCIAL_PLATFORMS)[number];

// Font options — mirrors Profile.tsx; values are the canister's accepted fontType strings.
const FONT_OPTIONS = [
  { value: "GT Walsheim", label: "GT Walsheim" },
  { value: "Roboto", label: "Roboto" },
  { value: "Lato", label: "Lato" },
  { value: "Libre Baskerville", label: "Libre Baskerville" },
  { value: "Playfair Display", label: "Playfair Display" },
] as const;

type Props = {
  handle: string;
  canisterId: string;
  publication: Publication;
};

// Chevron icon — reused for the read-only handle "dropdown" appearance.
function ChevronIcon() {
  return (
    <svg
      width="14"
      height="8"
      viewBox="0 0 14 8"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M1 1L7 7L13 1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// 18px ring spinner for the Save button busy state (State 4, Figma 1888:8370).
// Mirrors the inline spinner idiom in TopicFollowPill.tsx; currentColor = the
// button's white text.
// Optional color props allow the tile uploading state to render Purple/100 arc
// on Black/10% track (Figma 1891:2963) while the Save-button call site stays
// unchanged (bare <SaveSpinner /> — defaults to currentColor / 0.35 opacity).
function SaveSpinner({
  arcColor = "currentColor",
  trackColor = "currentColor",
  trackOpacity = "0.35",
}: {
  arcColor?: string;
  trackColor?: string;
  trackOpacity?: string;
} = {}) {
  return (
    <svg className="size-[calc(18*var(--fpx))] animate-spin" viewBox="0 0 18 18" fill="none" aria-hidden>
      <circle cx="9" cy="9" r="7" stroke={trackColor} strokeWidth="2" strokeOpacity={trackOpacity} />
      <path d="M9 2a7 7 0 0 1 7 7" stroke={arcColor} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// Empty-image dropzone -- used by the header image field.
// Design: Figma 1:42239 / NUR / Add image State=Default.
type EmptyDropzoneProps = {
  onClick: () => void;
  onDrop: (e: React.DragEvent<HTMLButtonElement>) => void;
  uploading: boolean;
  ariaLabel: string;
  hasError?: boolean;
};

function EmptyImageDropzone({
  onClick,
  onDrop,
  uploading,
  ariaLabel,
  hasError = false,
}: EmptyDropzoneProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      aria-busy={uploading || undefined}
      aria-invalid={hasError || undefined}
      className={[
        "flex flex-row items-center",
        "w-full h-[calc(119*var(--fpx))]",
        "rounded-[calc(16*var(--fpx))]",
        "bg-ink-border/5",
        hasError ? "border border-brand-purple" : "border-2 border-ink-border/10",
        "gap-[calc(22*var(--fpx))]",
        "pt-[calc(16*var(--fpx))] pr-[calc(48*var(--fpx))]",
        "pb-[calc(16*var(--fpx))] pl-[calc(24*var(--fpx))]",
        "cursor-pointer",
      ].join(" ")}
      aria-label={ariaLabel}
    >
      {uploading ? (
        <span className="flex w-full flex-row items-center justify-center gap-[calc(12*var(--fpx))] text-ink/60">
          <SaveSpinner
            arcColor="var(--color-brand-purple)"
            trackColor="var(--color-ink-border-10)"
            trackOpacity="1"
          />
          <span className="text-[length:calc(16*var(--fpx))] font-medium leading-[calc(24*var(--fpx))]">
            {copy.uploading}
          </span>
        </span>
      ) : (
        <>
          <span className="shrink-0 text-ink-border" aria-hidden>
            <IllustrationNoImages className="w-[calc(108.75*var(--fpx))] h-[calc(87*var(--fpx))]" />
          </span>
          <span className="text-[length:calc(16*var(--fpx))] font-medium leading-[calc(24*var(--fpx))] text-ink/60">
            {copy.dropPrompt}{" "}
            <span className="text-brand-purple underline">{copy.chooseFile}</span>
          </span>
        </>
      )}
    </button>
  );
}

export function PublicationDetailsForm({ handle, canisterId, publication }: Props) {
  const {
    updatePublicationDetails,
    updatePublicationStyling,
    updatePublicationCta,
    getPostsByCategory,
  } = useActors();
  const uploadImage = useImageUpload();
  const queryClient = useQueryClient();
  const toast = useToast();
  const modal = useModal();

  // ── Seed values (synchronous — component mounts only when publication is set) ──

  const seedTitle = publication.publicationTitle;
  const seedSubtitle = publication.subtitle;
  const seedDescription = publication.description;
  const seedWebsite = publication.socialLinks.website;
  const seedHeaderImage = publication.headerImage;
  const seedAvatar = publication.avatar;

  // Styling seeds (NIC-370).
  const seedFontType = publication.styling.fontType;
  const seedPrimaryColor = publication.styling.primaryColor;

  // CTA banner seeds (NIC-378).
  const seedCta = publication.cta;
  const seedBannerEnabled = !isCtaEmpty(seedCta);

  // Seed named platform inputs from socialChannels.
  const seedNamedSocial = useCallback((): Record<PubSocialPlatform, string> => {
    const result: Record<PubSocialPlatform, string> = { x: "", distrikt: "" };
    for (const url of publication.socialLinks.socialChannels) {
      const platform = detectSocialPlatform(url);
      if (platform === "x" || platform === "distrikt") {
        result[platform] = url;
      }
    }
    return result;
  }, [publication.socialLinks.socialChannels]);

  // otherLinks: channels whose detected platform is NOT in PUB_SOCIAL_PLATFORMS.
  // These are round-tripped verbatim so we never silently drop linkedin/reddit/etc.
  const seedOtherLinks = publication.socialLinks.socialChannels.filter((url) => {
    const platform = detectSocialPlatform(url);
    return !(PUB_SOCIAL_PLATFORMS as readonly string[]).includes(platform);
  });

  // ── Form state ──────────────────────────────────────────────────────────────

  const [title, setTitle] = useState(seedTitle);
  const [subtitle, setSubtitle] = useState(seedSubtitle);
  const [description, setDescription] = useState(seedDescription);
  const [website, setWebsite] = useState(seedWebsite);
  const [namedSocial, setNamedSocial] = useState<Record<PubSocialPlatform, string>>(
    seedNamedSocial,
  );
  // otherLinks is intentionally not stateful — it never changes in this form.
  const [otherLinks] = useState<string[]>(seedOtherLinks);

  // ── Image state (NIC-382) ───────────────────────────────────────────────────

  const [headerImage, setHeaderImage] = useState(seedHeaderImage);
  const [headerImageFileName, setHeaderImageFileName] = useState("");
  const [headerImageUploading, setHeaderImageUploading] = useState(false);
  const [headerImageTooLarge, setHeaderImageTooLarge] = useState(false);
  const [headerImageTooSmall, setHeaderImageTooSmall] = useState(false);

  const [avatar, setAvatar] = useState(seedAvatar);
  const [avatarFileName, setAvatarFileName] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarTooLarge, setAvatarTooLarge] = useState(false);

  // Hidden file input refs — one per image field.
  const headerImageInputRef = useRef<HTMLInputElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // ── Styling state (NIC-370) ─────────────────────────────────────────────────

  const [fontType, setFontType] = useState(seedFontType);
  const [primaryColor, setPrimaryColor] = useState(seedPrimaryColor);

  // ── CTA banner state (NIC-378) ──────────────────────────────────────────────
  // Keep field values in state even when bannerEnabled is false — toggling back
  // ON must restore the in-session values (only a *saved* OFF persists empty).
  const [bannerEnabled, setBannerEnabled] = useState(seedBannerEnabled);
  const [ctaCopy, setCtaCopy] = useState(seedCta.ctaCopy);
  const [buttonCopy, setButtonCopy] = useState(seedCta.buttonCopy);
  const [ctaLink, setCtaLink] = useState(seedCta.link);
  // FIX 2: seed from stored value only — no || "star" fallback so an unset icon
  // stays empty and isCtaEmpty remains true on an all-empty fresh toggle.
  const [ctaIcon, setCtaIcon] = useState(seedCta.icon);

  // Categories (NIC-538). Seeded ONCE at mount from publication.categories;
  // ids like s0, s1... -- new rows (Add) get a fresh id from the counter ref.
  const [categoryRows, setCategoryRows] = useState<CategoryRow[]>(() =>
    publication.categories.map((value, i) => ({ id: `s${i}`, value })),
  );
  const nextCategoryIdRef = useRef(publication.categories.length);
  const newCategoryRowId = useCallback(() => {
    const id = `s${nextCategoryIdRef.current}`;
    nextCategoryIdRef.current += 1;
    return id;
  }, []);
  const [categoriesHaveError, setCategoriesHaveError] = useState(false);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  // Stable ref so the error toast's Retry action can re-invoke the latest
  // handleSave without creating a circular useCallback dependency.
  const handleSaveRef = useRef<() => void>(() => {});

  // ── Dirty guard ─────────────────────────────────────────────────────────────

  const detailsDirty =
    title !== seedTitle ||
    subtitle !== seedSubtitle ||
    description !== seedDescription ||
    website !== seedWebsite ||
    JSON.stringify(namedSocial) !== JSON.stringify(seedNamedSocial()) ||
    headerImage !== seedHeaderImage ||
    avatar !== seedAvatar ||
    JSON.stringify(categoryRows.map((r) => r.value)) !==
      JSON.stringify(publication.categories);

  const stylingDirty =
    fontType !== seedFontType ||
    primaryColor !== seedPrimaryColor;

  // CTA dirty: compare the effective payload (banner OFF → all-empty) against seed.
  const effectiveCta = useMemo(
    () =>
      bannerEnabled
        ? { icon: ctaIcon, link: ctaLink, ctaCopy, buttonCopy }
        : { icon: "", link: "", ctaCopy: "", buttonCopy: "" },
    [bannerEnabled, ctaIcon, ctaLink, ctaCopy, buttonCopy],
  );
  const ctaDirty =
    JSON.stringify(effectiveCta) !==
    JSON.stringify({
      icon: seedCta.icon,
      link: seedCta.link,
      ctaCopy: seedCta.ctaCopy,
      buttonCopy: seedCta.buttonCopy,
    });

  // Subscription plans + payment address (NIC-1149).
  const plans = usePublicationSubscriptionPlans(canisterId);
  const card = useCardPayments(plans.details, plans.refetchDetails, {
    payeeId: canisterId,
    authorize: plans.authorize,
    returnPath: `/publication/${handle}/manage/settings`,
  });
  const isDirty =
    detailsDirty || stylingDirty || ctaDirty || plans.isDirty(card.usdActive);

  const anyImageUploading = headerImageUploading || avatarUploading;

  // Field validation (State 1). Errors surface on submit-attempt (showErrors)
  // and re-validate live on edit because fieldErrors is derived.
  const fieldErrors = useMemo(() => {
    const e: { title?: string; website?: string; x?: string; distrikt?: string } = {};
    if (title.trim() === "") e.title = copy.errorTitleRequired;
    if (website.trim() !== "" && !isValidUrl(website)) e.website = copy.errorInvalidUrl;
    if (namedSocial.x.trim() !== "" && !isValidUrl(namedSocial.x)) e.x = copy.errorInvalidUrl;
    if (namedSocial.distrikt.trim() !== "" && !isValidUrl(namedSocial.distrikt))
      e.distrikt = copy.errorInvalidUrl;
    return e;
  }, [title, website, namedSocial]);
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  // ── Image upload handlers ────────────────────────────────────────────────────

  const handleHeaderImageSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      // Reset so the same file can be re-selected after deletion.
      e.target.value = "";
      if (!file) return;
      if (!file.type.startsWith("image/")) return;
      if (file.size > IMAGE_MAX_BYTES) {
        setHeaderImageTooLarge(true);
        setHeaderImageTooSmall(false);
        return;
      }
      setHeaderImageTooLarge(false);
      // State 3: reject undersized header images inline; do not upload.
      let width: number;
      try {
        width = await readImageWidth(file);
      } catch (err) {
        console.error("[image upload]", err);
        toast.show(imageUploadCopy.cantOpen, "error");
        return;
      }
      if (width < HEADER_IMAGE_MIN_WIDTH) {
        setHeaderImageTooSmall(true);
        return;
      }
      setHeaderImageTooSmall(false);
      setHeaderImageUploading(true);
      try {
        const url = await uploadImage(file);
        setHeaderImage(url);
        setHeaderImageFileName(file.name);
      } catch (err) {
        console.error("[image upload]", err);
        toast.show(imageUploadCopy.uploadFailed, "error");
      } finally {
        setHeaderImageUploading(false);
      }
    },
    [uploadImage, toast],
  );

  const handleHeaderImageDrop = useCallback(
    async (e: React.DragEvent<HTMLButtonElement>) => {
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) return;
      if (file.size > IMAGE_MAX_BYTES) {
        setHeaderImageTooLarge(true);
        setHeaderImageTooSmall(false);
        return;
      }
      setHeaderImageTooLarge(false);
      // State 3: reject undersized header images inline; do not upload.
      let width: number;
      try {
        width = await readImageWidth(file);
      } catch (err) {
        console.error("[image upload]", err);
        toast.show(imageUploadCopy.cantOpen, "error");
        return;
      }
      if (width < HEADER_IMAGE_MIN_WIDTH) {
        setHeaderImageTooSmall(true);
        return;
      }
      setHeaderImageTooSmall(false);
      setHeaderImageUploading(true);
      try {
        const url = await uploadImage(file);
        setHeaderImage(url);
        setHeaderImageFileName(file.name);
      } catch (err) {
        console.error("[image upload]", err);
        toast.show(imageUploadCopy.uploadFailed, "error");
      } finally {
        setHeaderImageUploading(false);
      }
    },
    [uploadImage, toast],
  );

  const handleAvatarSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      // Reset so the same file can be re-selected after deletion.
      e.target.value = "";
      if (!file) return;
      if (!file.type.startsWith("image/")) return;
      if (file.size > IMAGE_MAX_BYTES) {
        setAvatarTooLarge(true);
        return;
      }
      setAvatarTooLarge(false);
      setAvatarUploading(true);
      try {
        const url = await uploadImage(file);
        setAvatar(url);
        setAvatarFileName(file.name);
      } catch (err) {
        console.error("[image upload]", err);
        toast.show(imageUploadCopy.uploadFailed, "error");
      } finally {
        setAvatarUploading(false);
      }
    },
    [uploadImage, toast],
  );

  const handleAvatarDrop = useCallback(
    async (e: React.DragEvent<HTMLButtonElement>) => {
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) return;
      if (file.size > IMAGE_MAX_BYTES) {
        setAvatarTooLarge(true);
        return;
      }
      setAvatarTooLarge(false);
      setAvatarUploading(true);
      try {
        const url = await uploadImage(file);
        setAvatar(url);
        setAvatarFileName(file.name);
      } catch (err) {
        console.error("[image upload]", err);
        toast.show(imageUploadCopy.uploadFailed, "error");
      } finally {
        setAvatarUploading(false);
      }
    },
    [uploadImage, toast],
  );

  // ── Save handler ─────────────────────────────────────────────────────────────

  // The save itself: every canister write, the cache refresh and the toasts.
  // Never throws (errors become the error toast). Reached from handleSave
  // below, directly or via the category warning's "Save anyway".
  const performSave = useCallback(async () => {
    setSaving(true);
    setSaveError(null);
    try {
      // Social links: a categories-only save must leave the stored social
      // links byte-identical. Only rebuild (named-first, reordering the
      // stored channels) when the editor actually touched website / named
      // social; otherwise round-trip publication.socialLinks verbatim.
      let socialLinks: SocialLinksObject;
      if (
        website === seedWebsite &&
        JSON.stringify(namedSocial) === JSON.stringify(seedNamedSocial())
      ) {
        socialLinks = publication.socialLinks;
      } else {
        // Build socialChannels: named non-empty entries first, then other links.
        const namedEntries = (Object.entries(namedSocial) as [PubSocialPlatform, string][])
          .filter(([, url]) => url.trim() !== "")
          .map(([, url]) => url);
        const socialChannels = [...namedEntries, ...otherLinks];
        socialLinks = { website, socialChannels };
      }

      const modified = new Date().getTime().toString();

      if (detailsDirty) {
        const res = await updatePublicationDetails(
          canisterId,
          description,
          title,
          headerImage,              // editable (NIC-382)
          categoryRows.map((r) => r.value), // editable (NIC-538)
          publication.writers,      // round-tripped unchanged
          publication.editors,      // round-tripped unchanged
          avatar,                   // editable (NIC-382)
          subtitle,
          socialLinks,
          modified,
        );
        if (res.__kind__ === "err") throw new Error(res.err);
      }

      if (stylingDirty) {
        // Logo field removed from the UI (D-114); pass the stored value through
        // unchanged so a colour/font-only save never blanks publication.styling.logo.
        const res2 = await updatePublicationStyling(
          canisterId,
          fontType,
          primaryColor,
          publication.styling.logo,
        );
        if (res2.__kind__ === "err") throw new Error(res2.err);
      }

      if (ctaDirty) {
        const res3 = await updatePublicationCta(canisterId, effectiveCta);
        if (res3.__kind__ === "err") throw new Error(res3.err);
      }

      await plans.save(card.usdActive);

      await queryClient.invalidateQueries({ queryKey: ["publication-settings", handle] });
      toast.show(copy.toastSaved, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : copy.toastError;
      setSaveError(msg);
      // State 5 (Figma 1888:8498): dark-pill error toast + Retry re-submits.
      // (Retry calls the latest handleSave via handleSaveRef — see below.)
      toast.show(copy.toastError, "error", {
        actionLabel: copy.retry,
        onAction: () => handleSaveRef.current(),
      });
    } finally {
      setSaving(false);
    }
  }, [
    categoryRows,
    title,
    subtitle,
    description,
    website,
    seedWebsite,
    namedSocial,
    seedNamedSocial,
    otherLinks,
    canisterId,
    publication,
    handle,
    headerImage,
    avatar,
    fontType,
    primaryColor,
    detailsDirty,
    stylingDirty,
    ctaDirty,
    effectiveCta,
    plans,
    card.usdActive,
    updatePublicationDetails,
    updatePublicationStyling,
    updatePublicationCta,
    queryClient,
    toast,
  ]);

  // False once the form unmounts, so a category count that resolves after
  // the editor has left never opens the warning on another page.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // "Save settings". State 1: block submit while any field error is present
  // and surface errors; categories block silently (their errors are already
  // inline). Then NIC-538 step 9 (D-143): if the save would drop saved
  // categories (removed, or renamed to a new slug), count the published
  // articles filed under each and, if any has articles, warn first --
  // Cancel keeps every edit unsaved, "Save anyway" saves. A count that
  // can't be read still warns (without a number) rather than saving
  // silently; categories with 0 articles never warn.
  const handleSave = useCallback(async () => {
    if (hasFieldErrors) {
      setShowErrors(true);
      return;
    }
    if (categoriesHaveError) {
      return;
    }
    if (plans.hasErrors(card.usdActive)) {
      setShowErrors(true);
      const id = plans.firstInvalidInputId(card.usdActive) ?? "pub-payment-address";
      document.getElementById(id)?.focus();
      return;
    }
    const dropped = droppedCategories(
      publication.categories,
      categoryRows.map((r) => r.value),
    );
    if (dropped.length === 0) {
      await performSave();
      return;
    }
    setSaving(true);
    let inUse: CategoryInUse[];
    try {
      const counted = await Promise.all(
        dropped.map(async (name): Promise<CategoryInUse> => {
          try {
            // to = 1, never 0 (0 traps the canister) -- see useActors.
            const res = await getPostsByCategory(
              handle.toLowerCase(),
              categorySlug(name),
              0,
              1,
            );
            return { name, count: parseCategoryCount(res.totalCount) };
          } catch (err) {
            console.error("[category count]", err);
            return { name, count: null };
          }
        }),
      );
      inUse = counted.filter((c) => c.count !== 0);
    } finally {
      setSaving(false);
    }
    if (!mountedRef.current) return;
    if (inUse.length === 0) {
      await performSave();
      return;
    }
    modal.open(
      <ConfirmDialog
        title={copy.categoryDropTitle}
        body={categoryDropWarningBody(inUse)}
        confirmLabel={copy.categoryDropConfirm}
        cancelLabel={copy.categoryDropCancel}
        closeAriaLabel={copy.categoryDropCloseAria}
        onConfirm={performSave}
      />,
      { ariaLabelledBy: CONFIRM_DIALOG_TITLE_ID, dismissable: true },
    );
  }, [
    hasFieldErrors,
    categoriesHaveError,
    plans,
    card.usdActive,
    publication.categories,
    categoryRows,
    performSave,
    getPostsByCategory,
    handle,
    modal,
  ]);

  // Keep the ref pointed at the latest handleSave (for the Retry toast action).
  useEffect(() => {
    handleSaveRef.current = handleSave;
  }, [handleSave]);

  // ── Unsaved-changes guard (State 3, Figma 1887:8140) ─────────────────────────
  // Block in-app navigation while the form is dirty and no save is in flight
  // (don't interrupt a save that's finishing). react-router v7 data-router
  // blocker; the guard popup is surfaced via the shared modal service.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && !saving && currentLocation.pathname !== nextLocation.pathname,
  );

  useEffect(() => {
    if (blocker.state !== "blocked") return;
    const keepEditing = () => {
      modal.close();
      blocker.reset?.();
    };
    const leavePage = () => {
      modal.close();
      blocker.proceed?.();
    };
    modal.open(
      <Popup
        titleId={LEAVE_GUARD_TITLE_ID}
        title={copy.guardTitle}
        onClose={keepEditing}
        closeAriaLabel={copy.guardCloseAria}
        footer={
          <>
            <Button sx={secondaryButtonSx} onClick={keepEditing}>
              {copy.guardKeepEditing}
            </Button>
            <Button sx={primaryButtonSx} onClick={leavePage}>
              {copy.guardLeave}
            </Button>
          </>
        }
      >
        <p className="mt-2 text-body text-ink-80">{copy.guardBody}</p>
      </Popup>,
      { ariaLabelledBy: LEAVE_GUARD_TITLE_ID, dismissable: false },
    );
    // Re-run only when the blocked/unblocked state flips; modal + blocker are
    // captured from the render that entered the blocked state (house pattern —
    // see MobileNavDrawer for the same targeted-deps exception).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [blocker.state]);

  // Hard navigation (reload / close tab) guard while dirty and not saving.
  useEffect(() => {
    if (!isDirty || saving) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty, saving]);

  // ── Style helpers ────────────────────────────────────────────────────────────

  // Labels: GT Walsheim 16 / Bold / black · line-height 24px
  // (design-system token --text-label--line-height: calc(24 * var(--fpx))).
  const labelClass =
    "text-[length:calc(16*var(--fpx))] font-bold leading-[calc(24*var(--fpx))] text-ink";

  // Inline field-error text — ink/80 per the frames (Figma 1891:2830 / 1891:3080),
  // 14/17. The purple in this design is the error BORDER (see EmptyImageDropzone).
  const errorClass =
    "text-[length:calc(14*var(--fpx))] font-normal leading-[calc(17*var(--fpx))] text-ink/80";

  // Input: 448w, radius 6, border ink-border/10 (purple when invalid), bg ink/5, 48h.
  // Pass invalid=true to swap the border to Purple/100 (Figma 1891:2830).
  const inputClassFor = (invalid = false) => [
    "w-full rounded-[calc(6*var(--fpx))]",
    "border",
    invalid ? "border-brand-purple" : "border-ink-border/10",
    "px-[calc(16*var(--fpx))] h-[calc(48*var(--fpx))]",
    "text-[length:calc(16*var(--fpx))] leading-[calc(24*var(--fpx))] text-ink",
    "bg-ink/5 outline-none",
    // Empty-field placeholder at Black/60% (NIC-583).
    "placeholder:text-ink-60",
    "focus:border-brand-purple",
    "transition-colors",
  ].join(" ");

  // Field wrapper: 448-wide, 6px gap between label and input (gap-[calc(6*var(--fpx))]).
  const fieldClass = "flex flex-col gap-[calc(6*var(--fpx))]";

  // Tertiary button: text-brand-purple, hover underline, medium weight.
  // Matches ProfileEditInner's "Remove" treatment (src/routes/Profile.tsx).
  const tertiaryClass =
    "font-medium text-[length:calc(14*var(--fpx))] leading-[calc(20*var(--fpx))] text-brand-purple hover:underline disabled:opacity-50 shrink-0";

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-[calc(24*var(--fpx))]">
      {/* Back link + page heading */}
      <div className="flex flex-col gap-2">
        <Link
          to={`/publication/${handle}/manage/articles`}
          className={[
            "text-[length:calc(16*var(--fpx))] font-medium leading-[calc(19*var(--fpx))]",
            "text-brand-purple hover:underline self-start",
          ].join(" ")}
        >
          &lsaquo; {copy.backToArticles}
        </Link>
        <h1 className="text-[length:calc(24*var(--fpx))] font-bold leading-[calc(32*var(--fpx))] text-ink">
          {copy.heading}
        </h1>
        <p className="text-[length:calc(16*var(--fpx))] leading-[calc(24*var(--fpx))] text-ink/60">
          {copy.intro}
        </p>
      </div>

      {/* Form — 448px column, 24px gap between field groups.
          <fieldset disabled={saving}> locks every control in the form during a
          save (State 4, Figma 1888:8370) — native cascade to inputs, textarea,
          select, buttons and the colour-picker trigger. Styled as the flex
          container (border/padding/margin reset) so layout is unchanged. */}
      <fieldset
        disabled={saving}
        className="flex flex-col gap-[calc(24*var(--fpx))] w-[calc(448*var(--fpx))] max-w-full min-w-0 border-0 p-0 m-0"
      >

        {/* (a) Handle — read-only, styled like a dropdown box */}
        <div className={fieldClass}>
          <label className={labelClass}>{copy.handleHint}</label>
          <div
            className={[
              "flex flex-row items-center justify-between",
              "w-full rounded-[calc(6*var(--fpx))]",
              "border border-ink-border/10",
              "px-[calc(16*var(--fpx))] h-[calc(48*var(--fpx))]",
              "bg-ink/5",
            ].join(" ")}
            aria-readonly="true"
          >
            <span className="text-[length:calc(16*var(--fpx))] leading-[calc(24*var(--fpx))] text-ink">
              @{handle}{" "}
              <span className="text-ink/60">(fixed)</span>
            </span>
            <span className="text-ink/40" aria-hidden="true">
              <ChevronIcon />
            </span>
          </div>
        </div>

        {/* (b) Publication title */}
        <div className={fieldClass}>
          <label htmlFor="pub-title" className={labelClass}>
            {copy.labelTitle}
          </label>
          <input
            id="pub-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClassFor(showErrors && !!fieldErrors.title)}
            aria-invalid={showErrors && !!fieldErrors.title || undefined}
            autoComplete="off"
          />
          {showErrors && fieldErrors.title && (
            <p role="alert" className={errorClass}>{fieldErrors.title}</p>
          )}
        </div>

        {/* (c) Subtitle */}
        <div className={fieldClass}>
          <label htmlFor="pub-subtitle" className={labelClass}>
            {copy.labelSubtitle}
          </label>
          <input
            id="pub-subtitle"
            type="text"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className={inputClassFor()}
            autoComplete="off"
          />
        </div>

        {/* (d) Description — multiline textarea */}
        <div className={fieldClass}>
          <label htmlFor="pub-description" className={labelClass}>
            {copy.labelDescription}
          </label>
          <textarea
            id="pub-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={5}
            className={[
              "w-full rounded-[calc(6*var(--fpx))]",
              "border border-ink-border/10",
              "px-[calc(16*var(--fpx))] py-[calc(10*var(--fpx))]",
              "text-[length:calc(16*var(--fpx))] leading-[calc(24*var(--fpx))] text-ink",
              "bg-ink/5 outline-none resize-none",
              "focus:border-brand-purple",
              "transition-colors",
            ].join(" ")}
          />
        </div>

        {/* (e) Header image — NIC-382 §6.4 (Figma 1:42237 / Frame 815 / 1:42313) */}
        {/* Design: 448×(149|226) column gap 6; dropzone 448×119 radius 16 */}
        <div className={fieldClass}>
          <label className={labelClass}>{copy.labelHeaderImage}</label>
          {headerImage ? (
            /* Filled state: full-width image preview + filename row */
            <>
              <img
                src={headerImage}
                alt=""
                aria-hidden
                className={[
                  "w-full h-[calc(150*var(--fpx))] object-cover",
                  "rounded-[calc(10*var(--fpx))]",
                ].join(" ")}
              />
              {/* Filename + Change / Delete row — Frame 818: gap 6 pad 4/0/4/0 */}
              <div className="flex flex-row items-center gap-[calc(6*var(--fpx))] py-[calc(4*var(--fpx))]">
                <span className="flex-1 truncate text-[length:calc(14*var(--fpx))] leading-[calc(20*var(--fpx))] text-ink/80">
                  {headerImageFileName || copy.currentImage}
                </span>
                <button
                  type="button"
                  disabled={headerImageUploading}
                  onClick={() => headerImageInputRef.current?.click()}
                  className={tertiaryClass}
                >
                  {copy.changeImage}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHeaderImage("");
                    setHeaderImageFileName("");
                    setHeaderImageTooLarge(false);
                    setHeaderImageTooSmall(false);
                  }}
                  className={tertiaryClass}
                >
                  {copy.deleteImage}
                </button>
              </div>
            </>
          ) : (
            /* Empty state: NoImages dropzone (NIC-370 reconcile) */
            <EmptyImageDropzone
              onClick={() => headerImageInputRef.current?.click()}
              onDrop={handleHeaderImageDrop}
              uploading={headerImageUploading}
              ariaLabel={copy.labelHeaderImage}
              hasError={headerImageTooSmall}
            />
          )}
          {/* Hidden file input */}
          <input
            ref={headerImageInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleHeaderImageSelect}
            aria-label={copy.labelHeaderImage}
          />
          {/* 5 MB too-large error */}
          {headerImageTooLarge && (
            <p className="text-[length:calc(14*var(--fpx))] font-normal leading-[calc(17*var(--fpx))] text-ink/80">
              {copy.imageTooLarge}
            </p>
          )}
          {headerImageTooSmall && (
            <p role="alert" className={errorClass}>{copy.imageTooSmall}</p>
          )}
        </div>

        {/* (e2) Avatar — NIC-382 §6.4 (Figma 1:42240 / Frame 816 / 1:42313) */}
        {/* Design: 448×149 column gap 6; circle dropzone 119×119 rounded-full */}
        {/* NOTE: avatar empty state stays as the circular single-icon glyph — unchanged. */}
        <div className={fieldClass}>
          <label className={labelClass}>{copy.labelAvatar}</label>
          {avatar ? (
            /* Filled state: circular avatar thumbnail + filename row — Frame 817: gap 16 */
            <div className="flex flex-row items-center gap-[calc(16*var(--fpx))]">
              <Avatar
                src={avatar}
                label={title || handle}
                sizeClass="size-[calc(119*var(--fpx))] shrink-0"
                textClass="text-[length:calc(40*var(--fpx))]"
                rounded="full"
              />
              <div className="flex flex-col gap-[calc(6*var(--fpx))] min-w-0 flex-1">
                <span className="truncate text-[length:calc(14*var(--fpx))] leading-[calc(20*var(--fpx))] text-ink/80">
                  {avatarFileName || copy.currentImage}
                </span>
                <div className="flex flex-row items-center gap-[calc(6*var(--fpx))]">
                  <button
                    type="button"
                    disabled={avatarUploading}
                    onClick={() => avatarInputRef.current?.click()}
                    className={tertiaryClass}
                  >
                    {copy.changeImage}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAvatar("");
                      setAvatarFileName("");
                      setAvatarTooLarge(false);
                    }}
                    className={tertiaryClass}
                  >
                    {copy.deleteImage}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Empty state: circular Add-image button — 119×119 rounded-full (unchanged) */
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleAvatarDrop}
              className={[
                "flex items-center justify-center",
                "size-[calc(119*var(--fpx))]",
                "rounded-full",
                "bg-ink/[0.02] border-2 border-ink/10",
                "cursor-pointer",
              ].join(" ")}
              aria-label={copy.labelAvatar}
            >
              <span className="text-ink/40" aria-hidden>
                <IconImage className="size-[calc(38*var(--fpx))]" />
              </span>
            </button>
          )}
          {/* Hidden file input */}
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleAvatarSelect}
            aria-label={copy.labelAvatar}
          />
          {/* 5 MB too-large error */}
          {avatarTooLarge && (
            <p className="text-[length:calc(14*var(--fpx))] font-normal leading-[calc(17*var(--fpx))] text-ink/80">
              {copy.imageTooLarge}
            </p>
          )}
        </div>

        {/* (e3) Styling group — NIC-370 §6.6 (Figma 1:42221 Styling frame) */}
        {/* Design: 448x246 column gap 24 pt-16 fill #FFFFFF */}
        <div className="flex flex-col gap-[calc(24*var(--fpx))] pt-[calc(16*var(--fpx))]">
          <span className="text-[length:calc(16*var(--fpx))] leading-[calc(24*var(--fpx))] text-ink">
            Styling
          </span>

          {/* Primary colour */}
          <div className={fieldClass}>
            <label className={labelClass}>{copy.labelPrimaryColor}</label>
            <PrimaryColorPicker value={primaryColor} onChange={setPrimaryColor} />
          </div>

          {/* Publication font */}
          <div className={fieldClass}>
            <label htmlFor="pub-font" className={labelClass}>{copy.labelFont}</label>
            <div className="relative">
              <select
                id="pub-font"
                value={fontType}
                onChange={(e) => setFontType(e.target.value)}
                className={[
                  "w-full appearance-none rounded-[calc(6*var(--fpx))]",
                  "border border-ink-border/10",
                  "px-[calc(16*var(--fpx))] h-[calc(48*var(--fpx))] pr-[calc(40*var(--fpx))]",
                  "text-[length:calc(16*var(--fpx))] leading-[calc(24*var(--fpx))]",
                  // "Select a font" rests at Black/60% (NIC-583, Figma
                  // 1844:7892); a chosen font shows at full ink. The options
                  // keep full ink so the open list looks as before.
                  fontType === "" ? "text-ink-60" : "text-ink",
                  "bg-ink/5 outline-none focus:border-brand-purple transition-colors",
                ].join(" ")}
              >
                <option value="" className="text-ink">{copy.fontPlaceholder}</option>
                {FONT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value} className="text-ink">
                    {o.label}
                  </option>
                ))}
              </select>
              <span
                aria-hidden
                className="pointer-events-none absolute right-[calc(16*var(--fpx))] top-1/2 -translate-y-1/2 text-ink"
              >
                <IconChevronDown className="size-[calc(14*var(--fpx))]" />
              </span>
            </div>
          </div>
        </div>

        {/* (e2) Publication banner / CTA (NIC-378 §6.6) */}
        {/* Group heading + toggle row */}
        <div className="flex flex-col gap-[calc(8*var(--fpx))]">
          <div className="flex flex-row items-center justify-between gap-[calc(12*var(--fpx))]">
            <span className={labelClass}>{copy.bannerGroupHeading}</span>
            {/* Toggle — ON: filled purple track; OFF: outlined grey track */}
            <button
              type="button"
              role="switch"
              aria-checked={bannerEnabled}
              onClick={() => setBannerEnabled((v) => !v)}
              className="relative shrink-0 focus:outline-none"
              style={{ width: "calc(24*var(--fpx))", height: "calc(32*var(--fpx))", display: "flex", alignItems: "center" }}
            >
              <span
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full transition-colors"
                style={{
                  height: "calc(16*var(--fpx))",
                  backgroundColor: bannerEnabled ? "#5405D4" : "transparent",
                  border: bannerEnabled ? "none" : "1px solid rgba(32,33,35,0.6)",
                }}
              />
              <span
                className="absolute top-1/2 -translate-y-1/2 rounded-full transition-all"
                style={{
                  width: "calc(10*var(--fpx))",
                  height: "calc(10*var(--fpx))",
                  backgroundColor: bannerEnabled ? "#FFFFFF" : "rgba(32,33,35,0.6)",
                  left: bannerEnabled ? "calc(11*var(--fpx))" : "calc(3*var(--fpx))",
                }}
              />
            </button>
          </div>
          <p className="text-[length:calc(16*var(--fpx))] leading-[calc(19*var(--fpx))] text-ink/60">
            {copy.bannerToggleDescription}
          </p>
        </div>

        {/* Fields — collapsed when banner is OFF (state preserved in memory) */}
        {bannerEnabled && (
          <>
            {/* Banner title */}
            <div className={fieldClass}>
              <label htmlFor="pub-cta-title" className={labelClass}>
                {copy.bannerLabelTitle}
              </label>
              <input
                id="pub-cta-title"
                type="text"
                value={ctaCopy}
                onChange={(e) => setCtaCopy(e.target.value)}
                placeholder={copy.bannerPlaceholderTitle}
                className={inputClassFor()}
              />
            </div>

            {/* Button label */}
            <div className={fieldClass}>
              <label htmlFor="pub-cta-button-label" className={labelClass}>
                {copy.bannerLabelButtonLabel}
              </label>
              <input
                id="pub-cta-button-label"
                type="text"
                value={buttonCopy}
                onChange={(e) => setButtonCopy(e.target.value)}
                placeholder={copy.bannerPlaceholderButtonLabel}
                className={inputClassFor()}
              />
            </div>

            {/* Button link */}
            <div className={fieldClass}>
              <label htmlFor="pub-cta-button-link" className={labelClass}>
                {copy.bannerLabelButtonLink}
              </label>
              <input
                id="pub-cta-button-link"
                type="url"
                value={ctaLink}
                onChange={(e) => setCtaLink(e.target.value)}
                placeholder={copy.bannerPlaceholderButtonLink}
                className={inputClassFor()}
              />
            </div>

            {/* Icon picker */}
            <div className={fieldClass}>
              <label className={labelClass}>{copy.bannerLabelIcon}</label>
              <CtaIconPicker value={ctaIcon} onChange={setCtaIcon} />
            </div>

            {/* Live preview */}
            <div className={fieldClass}>
              <span className={labelClass}>{copy.bannerLabelPreview}</span>
              <PublicationCtaBar
                ctaCopy={ctaCopy}
                buttonCopy={buttonCopy}
                link={ctaLink}
                icon={ctaIcon}
                primaryColor={primaryColor}
                preview
              />
            </div>
          </>
        )}

        {/* (f) Social links */}

        {/* Website */}
        <div className={fieldClass}>
          <label htmlFor="pub-website" className={labelClass}>
            {copy.labelWebsite}
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-[calc(16*var(--fpx))] top-1/2 -translate-y-1/2 text-ink/60">
              <SocialIcon platform="other" className="size-4" />
            </span>
            <input
              id="pub-website"
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder={copy.urlPlaceholder}
              className={[inputClassFor(showErrors && !!fieldErrors.website), "pl-[calc(40*var(--fpx))]"].join(" ")}
              aria-invalid={showErrors && !!fieldErrors.website || undefined}
            />
          </div>
          {showErrors && fieldErrors.website && (
            <p role="alert" className={errorClass}>{fieldErrors.website}</p>
          )}
        </div>

        {/* Link to X */}
        <div className={fieldClass}>
          <label htmlFor="pub-social-x" className={labelClass}>
            {copy.labelX}
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-[calc(16*var(--fpx))] top-1/2 -translate-y-1/2 text-ink/60">
              <SocialIcon platform="x" className="size-4" />
            </span>
            <input
              id="pub-social-x"
              type="url"
              value={namedSocial.x}
              onChange={(e) =>
                setNamedSocial((s) => ({ ...s, x: e.target.value }))
              }
              placeholder={copy.urlPlaceholder}
              className={[inputClassFor(showErrors && !!fieldErrors.x), "pl-[calc(40*var(--fpx))]"].join(" ")}
              aria-invalid={showErrors && !!fieldErrors.x || undefined}
            />
          </div>
          {showErrors && fieldErrors.x && (
            <p role="alert" className={errorClass}>{fieldErrors.x}</p>
          )}
        </div>

        {/* Link to Distrikt */}
        <div className={fieldClass}>
          <label htmlFor="pub-social-distrikt" className={labelClass}>
            {copy.labelDistrikt}
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute left-[calc(16*var(--fpx))] top-1/2 -translate-y-1/2 text-ink/60">
              <SocialIcon platform="distrikt" className="size-4" />
            </span>
            <input
              id="pub-social-distrikt"
              type="url"
              value={namedSocial.distrikt}
              onChange={(e) =>
                setNamedSocial((s) => ({ ...s, distrikt: e.target.value }))
              }
              placeholder={copy.urlPlaceholder}
              className={[inputClassFor(showErrors && !!fieldErrors.distrikt), "pl-[calc(40*var(--fpx))]"].join(" ")}
              aria-invalid={showErrors && !!fieldErrors.distrikt || undefined}
            />
          </div>
          {showErrors && fieldErrors.distrikt && (
            <p role="alert" className={errorClass}>{fieldErrors.distrikt}</p>
          )}
        </div>

        {/* Categories (NIC-538 -- Figma 1:42256 / 1:42349) */}
        <CategoriesEditor
          rows={categoryRows}
          onRowsChange={setCategoryRows}
          onNewRowId={newCategoryRowId}
          onHasErrorChange={setCategoriesHaveError}
          disabled={saving}
        />

        {/* Subscription plans (NIC-1149 -- Figma 3404:15335) */}
        <div className="w-full pt-[calc(24*var(--fpx))] lg:w-[calc(824*var(--fpx))] lg:max-w-none lg:pt-[calc(40*var(--fpx))]">
          <SubscriptionPlansSection
            headingClassName={planHeadingClass}
            intro={publicationPlansCopy.intro}
            loadErrorText={publicationPlansCopy.loadError}
            form={plans.form}
            isLoading={plans.isLoading}
            loadError={plans.loadError}
            onToggle={plans.togglePlan}
            onNuaChange={plans.setNuaText}
            belowHeader={
              plans.loadError ? undefined : (
                <CardPaymentsBlock card={card} variant="publication" />
              )
            }
            secondPriceRow={
              card.usdActive && plans.form
                ? (plan) => (
                    <UsdPriceRow
                      plan={plan}
                      state={plans.form![plan]}
                      invalid={plans.usdInvalidFor(plan)}
                      onChange={(text) => plans.setUsdText(plan, text)}
                    />
                  )
                : undefined
            }
            secondPriceError={
              card.usdActive
                ? (plan) => (plans.usdInvalidFor(plan) ? <UsdPriceError plan={plan} /> : null)
                : undefined
            }
            belowGrid={card.usdActive ? <CardDisclaimer /> : undefined}
          />
        </div>

        {/* Payment address (Figma 1081:7119) */}
        {plans.form !== null && !plans.loadError && (
          <div className="pt-[calc(24*var(--fpx))] lg:pt-[calc(40*var(--fpx))]">
            <PaymentAddressSection
              value={plans.receiver}
              onChange={plans.setReceiver}
              invalid={showErrors && plans.receiverInvalid}
              disabled={saving}
            />
          </div>
        )}

        {/* (g) Save row — Figma 1:42309 */}
        <div className="flex flex-col items-stretch gap-[calc(12*var(--fpx))] pt-[calc(24*var(--fpx))] lg:flex-row lg:items-center lg:pt-[calc(40*var(--fpx))]">
          <button
            type="button"
            disabled={saving || anyImageUploading || (!isDirty && !saving)}
            onClick={handleSave}
            className={[
              "inline-flex items-center justify-center gap-[calc(8*var(--fpx))]",
              "rounded-[calc(8*var(--fpx))]",
              "px-[calc(24*var(--fpx))] h-[calc(48*var(--fpx))]",
              "text-[length:calc(18*var(--fpx))] font-medium leading-[calc(28*var(--fpx))] text-white",
              "bg-brand-gradient-button",
              "shadow-[var(--shadow-purple-glow-medium)]",
              "transition-opacity hover:opacity-90 disabled:opacity-50",
            ].join(" ")}
          >
            {saving ? (
              <>
                <SaveSpinner />
                {copy.saving}
              </>
            ) : (
              copy.save
            )}
          </button>
          {/* Secondary — dimmed + non-interactive while a save is in flight
              (State 4, Figma 1888:8370). */}
          <Link
            to={`/publication/${handle}`}
            aria-disabled={saving || undefined}
            tabIndex={saving ? -1 : undefined}
            onClick={saving ? (e) => e.preventDefault() : undefined}
            className={[
              "inline-flex items-center justify-center",
              "rounded-[calc(8*var(--fpx))]",
              "px-[calc(24*var(--fpx))] h-[calc(48*var(--fpx))]",
              "text-[length:calc(18*var(--fpx))] font-medium leading-[calc(28*var(--fpx))]",
              "text-brand-purple border border-brand-purple bg-white",
              "transition-opacity hover:opacity-80",
              saving ? "opacity-40 pointer-events-none" : "",
            ].join(" ")}
          >
            {copy.goToPublication}
          </Link>
        </div>

        {/* Unsaved-changes note (State 2, Figma 1887:8015) — shown while dirty
            and not mid-save. */}
        {isDirty && !saving && (
          <p className="text-[length:calc(14*var(--fpx))] leading-[calc(20*var(--fpx))] text-ink/60">
            {copy.unsavedChanges}
          </p>
        )}

        {/* Inline save error (supplements toast) */}
        {saveError && (
          <p
            role="alert"
            className="text-[length:calc(14*var(--fpx))] text-red-500"
          >
            {saveError}
          </p>
        )}
      </fieldset>
    </div>
  );
}
