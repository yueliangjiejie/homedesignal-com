// The redesign engine: photo → graded, style-tinted redesign → downloadable
// PNG, shown beside the original in a draggable split. It runs entirely in the
// visitor's browser (canvas 2D); the photo is never sent anywhere. The paid
// cloud lane is a separate API route (/api/render/cloud).

export type RedesignStyle = {
  value: string;
  label: string;
  /** The CSS filter the graded pass applies. */
  filter: string;
  /** The rgba tint laid over the graded pass. */
  tint: string;
  /** The paint-chip wall colour the style picker shows for the style. */
  chip: string;
};

/** The five approved styles (lib/site-config.json toolSpecs option values),
 * shared by the interior and exterior tools; each picker labels them with the
 * same approved descriptors. */
export const interiorStyles: RedesignStyle[] = [
  {
    value: "modern-minimal",
    label: "Modern Minimal — clean, bright, neutral",
    filter: "grayscale(.3) contrast(1.08) brightness(1.08) saturate(.8)",
    tint: "rgba(246, 245, 242, 0.06)",
    chip: "#E9E7E1",
  },
  {
    value: "scandinavian",
    label: "Scandinavian — warm, airy, soft light",
    filter: "brightness(1.14) saturate(.8) contrast(.98) sepia(.08)",
    tint: "rgba(252, 249, 244, 0.09)",
    chip: "#F4EFE5",
  },
  {
    value: "industrial",
    label: "Industrial — bold contrast, cool tones",
    filter: "contrast(1.22) saturate(.62) brightness(.92)",
    tint: "rgba(58, 62, 68, 0.12)",
    chip: "#54565B",
  },
  {
    value: "coastal",
    label: "Coastal — bright, airy, cool light",
    filter: "brightness(1.12) saturate(1.05) contrast(1.02)",
    tint: "rgba(205, 228, 236, 0.10)",
    chip: "#D9E6EB",
  },
  {
    value: "luxury",
    label: "Luxury — deep contrast, rich tones",
    filter: "contrast(1.2) saturate(1.12) brightness(.96) sepia(.1)",
    tint: "rgba(62, 54, 42, 0.12)",
    chip: "#3E3A44",
  },
];

/** The exterior picker offers the same five looks (the tool spec's options). */
export const exteriorStyles: RedesignStyle[] = interiorStyles;

/** The free preview's own size gate: the spec's 20 MB. (The cloud render API
 * has its own, larger cap — different lane, stated where it applies.) */
export const MAX_PHOTO_BYTES = 20 * 1024 * 1024;
const MAX_EDGE = 1800;
const BRASS = "#8A6420";

export type RedesignResult = {
  url: string;
  width: number;
  height: number;
  downloadName: string;
  bytes: number;
};

/** Decode the visitor's file, rejecting what the tool cannot read. */
export async function loadPhoto(file: File): Promise<ImageBitmap> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new Error("decode");
  }
  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error("too-large");
  }
  try {
    return await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("decode");
  }
}

/**
 * The visitor's own words steer the grade: the mood prompt is parsed into real
 * grading biases (warmer, darker, brighter, cooler, more saturated) that stack
 * on top of the chosen style. No network, no model — an honest colour grade.
 */
export type PromptGrade = { filterExtra: string; tint: string | null };

export function gradeFromPrompt(prompt: string): PromptGrade {
  const out: PromptGrade = { filterExtra: "", tint: null };
  if (!prompt) return out;
  const p = prompt.toLowerCase();
  const parts: string[] = [];
  let r = 0, g = 0, b = 0, a = 0;
  if (/\b(warm|cozy|cosy|evening|sunset|golden)\b/.test(p)) {
    parts.push("sepia(.14)", "brightness(1.02)");
    r = 226; g = 168; b = 92; a = Math.max(a, 0.08);
  }
  if (/\b(dark|darker|moody|moodier|dim|night|dramatic)\b/.test(p)) {
    parts.push("brightness(.88)", "contrast(1.1)");
    r = 30; g = 34; b = 40; a = Math.max(a, 0.1);
  }
  if (/\b(bright|brighter|lighter|light|airy)\b/.test(p)) {
    parts.push("brightness(1.1)");
  }
  if (/\b(cool|crisp|blue|fresh)\b/.test(p)) {
    r = 186; g = 208; b = 222; a = Math.max(a, 0.08);
  }
  if (/\b(vibrant|colou?rful|saturated|bold)\b/.test(p)) {
    parts.push("saturate(1.18)");
  }
  if (/\b(clean|minimal|clutter[- ]?free)\b/.test(p)) {
    parts.push("saturate(.9)", "brightness(1.04)");
  }
  if (parts.length) out.filterExtra = ` ${parts.join(" ")}`;
  if (a > 0) out.tint = `rgba(${r}, ${g}, ${b}, ${a})`;
  return out;
}

function fit(long: number): number {
  return long > MAX_EDGE ? Math.round((MAX_EDGE / long) * 100) / 100 : 1;
}

function canvas(w: number, h: number): HTMLCanvasElement {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  return el;
}

/** Let the browser paint between stages so the progress bar is honest. */
export function yieldFrame(ms = 60): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * The whole job: grade and tint the photo in the chosen style at the given
 * strength (0-100), with the visitor's mood prompt steering the grade, then
 * return the redesigned photo as one PNG object URL — a finished artifact of
 * the same kind the visitor brought in.
 */
export async function renderRedesign(
  bitmap: ImageBitmap,
  style: RedesignStyle,
  strength: number,
  kind: "room" | "house",
  prompt = "",
): Promise<RedesignResult> {
  const scale = fit(Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const amount = Math.min(1, Math.max(0, strength / 100));
  const grade = gradeFromPrompt(prompt);

  // 1. The styled pass: graded filter (style + prompt), then the style's tint.
  const styled = canvas(w, h);
  const styledCtx = styled.getContext("2d");
  if (!styledCtx) throw new Error("decode");
  styledCtx.filter = style.filter + grade.filterExtra;
  styledCtx.drawImage(bitmap, 0, 0, w, h);
  styledCtx.filter = "none";
  styledCtx.fillStyle = style.tint;
  styledCtx.fillRect(0, 0, w, h);
  if (grade.tint) {
    styledCtx.fillStyle = grade.tint;
    styledCtx.fillRect(0, 0, w, h);
  }

  // 2. Blend the styled pass over the original at the chosen strength.
  const blended = canvas(w, h);
  const bctx = blended.getContext("2d");
  if (!bctx) throw new Error("decode");
  bctx.drawImage(bitmap, 0, 0, w, h);
  bctx.globalAlpha = amount;
  bctx.drawImage(styled, 0, 0);
  bctx.globalAlpha = 1;

  // 3. Encode the redesigned photo as the PNG the visitor downloads.
  const blob = await new Promise<Blob | null>((resolve) => blended.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("render");
  return {
    url: URL.createObjectURL(blob),
    width: w,
    height: h,
    downloadName: `${kind}-redesign.png`,
    bytes: blob.size,
  };
}

/** The brass seam colour between the original and the redesign. */
export const SEAM_COLOUR = BRASS;
