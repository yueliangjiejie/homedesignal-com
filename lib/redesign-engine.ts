// The redesign engine: photo → graded, style-tinted redesign → side-by-side
// comparison PNG. It runs entirely in the visitor's browser (canvas 2D); the
// photo is never sent anywhere. The paid cloud lane is a separate API route.

export type RedesignStyle = {
  value: string;
  label: string;
  /** The CSS filter the graded pass applies. */
  filter: string;
  /** The rgba tint laid over the graded pass. */
  tint: string;
};

export const interiorStyles: RedesignStyle[] = [
  {
    value: "modern-minimal",
    label: "Modern minimal",
    filter: "grayscale(.45) contrast(1.12) brightness(1.06) saturate(.85)",
    tint: "rgba(245, 245, 242, 0.05)",
  },
  {
    value: "scandinavian",
    label: "Scandinavian",
    filter: "brightness(1.12) saturate(.8) contrast(.98) sepia(.06)",
    tint: "rgba(250, 248, 244, 0.08)",
  },
  {
    value: "industrial",
    label: "Industrial",
    filter: "contrast(1.2) saturate(.6) brightness(.94)",
    tint: "rgba(60, 64, 70, 0.10)",
  },
  {
    value: "warm-classic",
    label: "Warm classic",
    filter: "sepia(.18) saturate(1.1) contrast(1.04) brightness(1.03)",
    tint: "rgba(200, 160, 90, 0.08)",
  },
];

export const exteriorStyles: RedesignStyle[] = [
  {
    value: "curb-appeal",
    label: "Curb-appeal refresh",
    filter: "saturate(1.25) contrast(1.15) brightness(1.05)",
    tint: "rgba(180, 210, 230, 0.07)",
  },
  interiorStyles[0],
  interiorStyles[1],
  interiorStyles[3],
];

export const MAX_PHOTO_BYTES = 30 * 1024 * 1024;
const MAX_EDGE = 1800;
const DIVIDER = 6;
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
 * strength (0-100), then compose original | brass divider | redesign as one
 * PNG. Returns an object URL the page shows and the visitor downloads.
 */
export async function renderRedesign(
  bitmap: ImageBitmap,
  style: RedesignStyle,
  strength: number,
  kind: "room" | "house",
): Promise<RedesignResult> {
  const scale = fit(Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  // 1. The original, at the working size.
  const base = canvas(w, h);
  const baseCtx = base.getContext("2d");
  if (!baseCtx) throw new Error("decode");
  baseCtx.drawImage(bitmap, 0, 0, w, h);

  // 2. The styled pass: graded filter, then the style's tint.
  const styled = canvas(w, h);
  const styledCtx = styled.getContext("2d");
  if (!styledCtx) throw new Error("decode");
  styledCtx.filter = style.filter;
  styledCtx.drawImage(bitmap, 0, 0, w, h);
  styledCtx.filter = "none";
  styledCtx.fillStyle = style.tint;
  styledCtx.fillRect(0, 0, w, h);

  // 3. Blend: strength 0 keeps the original, 100 takes the full grade.
  const blend = canvas(w, h);
  const blendCtx = blend.getContext("2d");
  if (!blendCtx) throw new Error("decode");
  const amount = Math.min(100, Math.max(0, strength)) / 100;
  blendCtx.drawImage(base, 0, 0);
  blendCtx.globalAlpha = amount;
  blendCtx.drawImage(styled, 0, 0);
  blendCtx.globalAlpha = 1;

  // 4. The comparison: original | brass seam | redesign, one PNG.
  const out = canvas(w * 2 + DIVIDER, h);
  const outCtx = out.getContext("2d");
  if (!outCtx) throw new Error("decode");
  outCtx.fillStyle = "#FBFAF7";
  outCtx.fillRect(0, 0, out.width, out.height);
  outCtx.drawImage(base, 0, 0);
  outCtx.fillStyle = BRASS;
  outCtx.fillRect(w, 0, DIVIDER, h);
  outCtx.drawImage(blend, w + DIVIDER, 0);

  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/png"));
  if (!blob || blob.size === 0) throw new Error("decode");
  return {
    url: URL.createObjectURL(blob),
    width: out.width,
    height: out.height,
    downloadName: `${kind}-redesign-${style.value}.png`,
    bytes: blob.size,
  };
}
