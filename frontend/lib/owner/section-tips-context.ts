import type { PreviewDeviceId } from "@/lib/preview/preview-viewport";
import { variantsForEditor } from "@/lib/sites/section-edit";
import type {
  MediaAsset,
  SectionType,
  SiteSection,
} from "@/lib/types/website-config";

export interface SectionTipsEditorState {
  variant: string;
  templateId?: string;
  previewDevice?: string;
  photoCount: number;
  videoCount: number;
  allowedVariants: string[];
  presentSectionTypes: string[];
  editorState: Record<string, string>;
}

function clip(value: unknown, max = 80): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return undefined;
  }
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

function countMedia(
  ids: string[] | undefined,
  mediaById: Record<string, MediaAsset>,
): { photoCount: number; videoCount: number } {
  let photoCount = 0;
  let videoCount = 0;
  for (const id of ids ?? []) {
    const asset = mediaById[id];
    if (asset?.type === "video") {
      videoCount += 1;
    } else if (asset) {
      photoCount += 1;
    }
  }
  return { photoCount, videoCount };
}

/** Compact facts Gemini needs to tip against the real editor, not generic advice. */
export function buildSectionTipsEditorState(
  section: SiteSection,
  input: {
    mediaById: Record<string, MediaAsset>;
    templateId?: string | null;
    previewDevice?: PreviewDeviceId | string;
    presentTypes: SectionType[];
  },
): SectionTipsEditorState {
  const props = section.props as Record<string, unknown>;
  const desktop = countMedia(section.mediaIds, input.mediaById);
  const phone = countMedia(section.mobileMediaIds, input.mediaById);
  const hasVideo = desktop.videoCount > 0 || phone.videoCount > 0;
  const allowedVariants = [
    ...variantsForEditor(section.type, input.templateId, {
      hasVideo,
      currentVariant: section.variant,
    }),
  ];
  const items = Array.isArray(props.items) ? props.items : [];
  const editorState: Record<string, string> = {};
  const headlineRaw =
    typeof props.headline === "string"
      ? props.headline
      : typeof props.heading === "string"
        ? props.heading
        : "";
  const subRaw =
    typeof props.subheadline === "string"
      ? props.subheadline
      : typeof props.subheading === "string"
        ? props.subheading
        : "";
  const headline = clip(headlineRaw);
  const sub = clip(subRaw);
  const cta = clip(props.ctaLabel);
  const body = typeof props.body === "string" ? props.body.trim() : "";
  if (headline) editorState.headline = headline;
  if (headlineRaw.trim()) editorState.headlineChars = String(headlineRaw.trim().length);
  if (sub) editorState.subheadline = sub;
  if (cta) editorState.ctaLabel = cta;
  if (body) editorState.bodyChars = String(body.length);
  if (typeof props.textAlign === "string") editorState.textAlign = props.textAlign;
  if (typeof props.headingAlign === "string") {
    editorState.headingAlign = props.headingAlign;
  }
  if (typeof props.imageFit === "string") editorState.imageFit = props.imageFit;
  if (typeof props.imagePosition === "string") {
    editorState.imagePosition = props.imagePosition;
  }
  if (typeof props.mediaVeil === "string") editorState.mediaVeil = props.mediaVeil;
  if (typeof props.sectionHeight === "number") {
    editorState.sectionHeight = String(props.sectionHeight);
  }
  if (items.length) editorState.itemCount = String(items.length);
  if ((section.mobileMediaIds?.length ?? 0) > 0) {
    editorState.phonePhotos = String(phone.photoCount);
  }

  return {
    variant: section.variant,
    templateId: input.templateId ?? undefined,
    previewDevice: input.previewDevice,
    photoCount: desktop.photoCount,
    videoCount: desktop.videoCount,
    allowedVariants,
    presentSectionTypes: input.presentTypes,
    editorState,
  };
}
