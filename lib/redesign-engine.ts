// The redesign engine: photo → graded, style-tinted redesign → before/after
// comparison. It runs entirely in the visitor's browser (canvas 2D); the photo
// is never sent anywhere. Cloud rendering is a separate, metered paid lane.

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
    value: "modern-minimalist",
    label: "Modern minimalist",
    filter: "grayscale(.48) contrast(1.14) brightness(1.07) saturate(.8)",
    tint: "rgba(244, 243, 240, 0.06)",
  },
  {
    value: "scandinavian",
    label: "Scandinavian",
    filter: "brightness(1.14) saturate(.78) contrast(.98) sepia(.05)",
    tint: "rgba(250, 249, 246, 0.09)",
  },
  {
    value: "industrial-loft",
    label: "Industrial loft",
    filter: "contrast(1.24) saturate(.55) brightness(.9)",
    tint: "rgba(58, 56, 54, 0.12)",
  },
  {
    value: "warm-farmhouse",
    label: "Warm farmhouse",
    filter: "sepia(.24) saturate(1.12) contrast(1.05) brightness(1.01)",
    tint: "rgba(214, 168, 98, 0.10)",
  },
  {
    value: "japanese-zen",
    label: "Japanese zen",
    filter: "saturate(.6) brightness(1.05) contrast(.97) hue-rotate(-6deg)",
    tint: "rgba(198, 204, 192, 0.10)",
  },
];

// The same five improvements for a house's exterior — each restyles paint,
// material and light on the same structure, never moving walls or roofline.
export const exteriorStyles: RedesignStyle[] = [
  {
    value: "modern-minimalist",
    label: "Modern minimalist",
    filter: "grayscale(.3) contrast(1.1) brightness(1.09) saturate(.9)",
    tint: "rgba(242, 244, 243, 0.07)",
  },
  {
    value: "scandinavian",
    label: "Scandinavian",
    filter: "brightness(1.12) saturate(.85) contrast(1.0) sepia(.04)",
    tint: "rgba(248, 248, 246, 0.08)",
  },
  {
    value: "industrial-loft",
    label: "Industrial loft",
    filter: "contrast(1.2) saturate(.62) brightness(.93)",
    tint: "rgba(52, 54, 56, 0.11)",
  },
  {
    value: "warm-farmhouse",
    label: "Warm farmhouse",
    filter: "sepia(.2) saturate(1.18) contrast(1.06) brightness(1.03)",
    tint: "rgba(210, 160, 92, 0.10)",
  },
  {
    value: "japanese-zen",
    label: "Japanese zen",
    filter: "saturate(.68) brightness(1.03) contrast(.98) hue-rotate(-4deg)",
    tint: "rgba(186, 196, 186, 0.09)",
  },
];

export const MAX_PHOTO_BYTES = 30 * 1024 * 1024;
const MAX_EDGE = 1800;
const DIVIDER = 6;
/** The site's accent: the seam the visitor drags, echoed in the download. */
const SEAM = "#E3A857";
const GROUND = "#241A12";

export type RedesignResult = {
  /** The redesigned photo alone — the "after" side of the wipe view. */
  url: string;
  /** The comparison PNG: original | seam | redesign, the file the visitor downloads. */
  downloadUrl: string;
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

function toBlob(out: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    out.toBlob((blob) => (blob && blob.size > 0 ? resolve(blob) : reject(new Error("decode"))), "image/png"),
  );
}

/**
 * The whole job: grade and tint the photo in the chosen style at the given
 * strength (0-100). Returns the redesigned photo (the wipe's after side) and
 * the comparison PNG — original | seam | redesign — for the download. The
 * walls, windows and layout are never moved, only colour, light and finish.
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

  const redesignedBlob = await toBlob(blend);

  // 4. The comparison: original | amber seam | redesign, one PNG.
  const out = canvas(w * 2 + DIVIDER, h);
  const outCtx = out.getContext("2d");
  if (!outCtx) throw new Error("decode");
  outCtx.fillStyle = GROUND;
  outCtx.fillRect(0, 0, out.width, out.height);
  outCtx.drawImage(base, 0, 0);
  outCtx.fillStyle = SEAM;
  outCtx.fillRect(w, 0, DIVIDER, h);
  outCtx.drawImage(blend, w + DIVIDER, 0);

  const downloadBlob = await toBlob(out);
  return {
    url: URL.createObjectURL(redesignedBlob),
    downloadUrl: URL.createObjectURL(downloadBlob),
    width: out.width,
    height: out.height,
    downloadName: `${kind}-redesign-${style.value}.png`,
    bytes: downloadBlob.size,
  };
}

/**
 * The paid cloud lane returns the rendered photo alone; this composes the same
 * result the device lane gives: the after side for the wipe view and the
 * comparison PNG — original | seam | redesign — for the download.
 */
export async function composeCloudResult(
  before: ImageBitmap,
  afterUrl: string,
  style: RedesignStyle,
  kind: "room" | "house",
  downloadName?: string,
): Promise<RedesignResult> {
  const res = await fetch(afterUrl);
  if (!res.ok) throw new Error("decode");
  const afterBlob = await res.blob();
  const after = await createImageBitmap(afterBlob);

  const scale = fit(Math.max(before.width, before.height));
  const w = Math.max(1, Math.round(before.width * scale));
  const h = Math.max(1, Math.round(before.height * scale));

  const base = canvas(w, h);
  const baseCtx = base.getContext("2d");
  if (!baseCtx) throw new Error("decode");
  baseCtx.drawImage(before, 0, 0, w, h);

  // Cover-fit the returned render (the model may return a square) into the
  // photo's aspect without distortion.
  const blend = canvas(w, h);
  const blendCtx = blend.getContext("2d");
  if (!blendCtx) throw new Error("decode");
  const target = w / h;
  const source = after.width / after.height;
  let sw = after.width;
  let sh = after.height;
  if (source > target) sw = Math.round(after.height * target);
  else sh = Math.round(after.width / target);
  const sx = Math.round((after.width - sw) / 2);
  const sy = Math.round((after.height - sh) / 2);
  blendCtx.drawImage(after, sx, sy, sw, sh, 0, 0, w, h);

  const redesignedBlob = await toBlob(blend);

  const out = canvas(w * 2 + DIVIDER, h);
  const outCtx = out.getContext("2d");
  if (!outCtx) throw new Error("decode");
  outCtx.fillStyle = GROUND;
  outCtx.fillRect(0, 0, out.width, out.height);
  outCtx.drawImage(base, 0, 0);
  outCtx.fillStyle = SEAM;
  outCtx.fillRect(w, 0, DIVIDER, h);
  outCtx.drawImage(blend, w + DIVIDER, 0);

  const downloadBlob = await toBlob(out);
  return {
    url: URL.createObjectURL(redesignedBlob),
    downloadUrl: URL.createObjectURL(downloadBlob),
    width: out.width,
    height: out.height,
    downloadName: downloadName || `${kind}-redesign-${style.value}.png`,
    bytes: downloadBlob.size,
  };
}
