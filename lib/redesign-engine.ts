// The redesign engine. Everything runs on the visitor's own device: the photo
// never leaves the browser. The render reads the uploaded image's real pixels,
// maps their luminance onto the chosen style's palette, grades the result
// toward the chosen region's light and sky, and composes a side-by-side
// comparison PNG — original left, redesign right — from that same photo.
// No placeholder images, no cloud call, no model download.

import { areaMask, type Area } from "./areas";

export type StyleKind = "room" | "exterior";

export type StyleDef = {
  id: string;
  label: string;
  kind: StyleKind;
  /** Paint-chip palette, dark to light: the chip rack draws these swatches. */
  palette: [string, string, string, string];
  /** Grading the render applies: -1..1 saturation, -1 cool .. 1 warm, contrast multiplier. */
  sat: number;
  warmth: number;
  contrast: number;
};

/** A region preset: the grading bias it adds on top of the style. */
export type RegionDef = {
  id: string;
  label: string;
  sat: number;
  warmth: number;
  contrast: number;
  /** The sky tone exterior renders clean their upper region toward. */
  sky: [number, number, number];
};

export const regions: RegionDef[] = [
  { id: "europe", label: "Europe", sat: -0.05, warmth: -0.07, contrast: 1.05, sky: [199, 211, 223] },
  { id: "north-america", label: "North America", sat: 0.03, warmth: 0.09, contrast: 1.07, sky: [205, 218, 228] },
  { id: "asia-pacific", label: "Asia-Pacific", sat: 0.06, warmth: 0.02, contrast: 1.02, sky: [212, 226, 236] },
  { id: "latin-america", label: "Latin America", sat: 0.13, warmth: 0.13, contrast: 1.03, sky: [215, 229, 233] },
];

export const interiorStyles: StyleDef[] = [
  { id: "warm-minimal", label: "Warm Minimal", kind: "room", palette: ["#3A332C", "#B59B7F", "#E0CDB9", "#F6F1E9"], sat: -0.08, warmth: 0.22, contrast: 1.05 },
  { id: "nordic-light", label: "Nordic Light", kind: "room", palette: ["#4E4A44", "#A9B2AC", "#DCD8CF", "#F7F6F3"], sat: -0.22, warmth: 0.05, contrast: 1.04 },
  { id: "industrial-grey", label: "Industrial Grey", kind: "room", palette: ["#1F1E1D", "#4A4A48", "#9B958D", "#E8E4DE"], sat: -0.3, warmth: -0.04, contrast: 1.14 },
  { id: "botanic-green", label: "Botanic Green", kind: "room", palette: ["#2E332C", "#6F8567", "#AFC1A6", "#F1EFE6"], sat: 0.12, warmth: 0.06, contrast: 1.02 },
];

export const exteriorStyles: StyleDef[] = [
  { id: "classic-cottage", label: "Classic Cottage", kind: "exterior", palette: ["#4A332A", "#B98E5F", "#7E8F6B", "#EFE7D8"], sat: 0.1, warmth: 0.2, contrast: 1.03 },
  { id: "scandinavian-facade", label: "Scandinavian Facade", kind: "exterior", palette: ["#232628", "#54595C", "#C9CECF", "#F2F1ED"], sat: -0.24, warmth: -0.02, contrast: 1.08 },
  { id: "modern-slate", label: "Modern Slate", kind: "exterior", palette: ["#1E2224", "#3E4A4E", "#8C979B", "#E6E9E8"], sat: -0.2, warmth: -0.06, contrast: 1.12 },
  { id: "lush-garden", label: "Lush Garden", kind: "exterior", palette: ["#2F4A33", "#6E8F5E", "#C9D6B8", "#F2EFE4"], sat: 0.16, warmth: 0.1, contrast: 1.02 },
];

export type RedesignResult = {
  href: string;
  /** The redesigned panel alone, for the tool's draggable before/after reveal. */
  previewHref: string;
  downloadName: string;
  width: number;
  height: number;
  bytes: number;
  styleLabel: string;
  styleId: string;
  regionLabel: string;
  regionId: string;
};

function hexToRgb(hex: string): [number, number, number] {
  const v = hex.replace("#", "");
  return [
    parseInt(v.slice(0, 2), 16),
    parseInt(v.slice(2, 4), 16),
    parseInt(v.slice(4, 6), 16),
  ];
}

const PANEL_W = 880;
const MAX_PANEL_H = 1100;
const SEAM = 8;

export async function renderRedesign(opts: {
  image: HTMLImageElement;
  style: StyleDef;
  strength?: number;
  areas?: Area[];
  /** Region preset: grades the result toward that region's light and sky. */
  region: RegionDef;
}): Promise<RedesignResult> {
  const { image, style, region } = opts;
  const amount = (opts.strength ?? 25) / 100;
  const contrast = style.contrast * region.contrast;
  const warmR = (style.warmth * 20 + region.warmth * 14) * amount * 2;
  const warmB = -warmR;
  const satF = 1 + style.sat * amount * 1.6 + region.sat * 0.35;
  const sky = region.sky;
  const skyBlend = Math.min(1, amount * 1.8);

  let pw = PANEL_W;
  let ph = Math.round((image.naturalHeight / image.naturalWidth) * PANEL_W);
  if (ph > MAX_PANEL_H) {
    ph = MAX_PANEL_H;
    pw = Math.round(image.naturalWidth * (MAX_PANEL_H / image.naturalHeight));
  }
  if (pw < 1 || ph < 1) throw new Error("image-too-small");

  const orig = document.createElement("canvas");
  orig.width = pw;
  orig.height = ph;
  const octx0 = orig.getContext("2d");
  if (!octx0) throw new Error("canvas-unavailable");
  octx0.drawImage(image, 0, 0, pw, ph);

  const src = document.createElement("canvas");
  src.width = pw;
  src.height = ph;
  const sctx = src.getContext("2d", { willReadFrequently: true });
  if (!sctx) throw new Error("canvas-unavailable");
  // Resize once so comparison panels use identical pixels outside the selection.
  const data = octx0.getImageData(0, 0, pw, ph);
  const px = data.data;
  const mask = opts.areas?.length ? areaMask(pw, ph, opts.areas) : null;
  const ramp = style.palette.map(hexToRgb);
  const isExterior = style.kind === "exterior";
  const skyR = sky[0];
  const skyG = sky[1];
  const skyB = sky[2];

  for (let i = 0; i < px.length; i += 4) {
    const mix = mask ? mask[i / 4] / 255 : 1;
    if (!mix) continue;
    let r = px[i];
    let g = px[i + 1];
    let b = px[i + 2];
    const row = i / 4 / pw;

    // Luminance with a gentle contrast curve, then the palette ramp position.
    let luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    luma = (luma - 0.5) * contrast + 0.5;
    if (luma < 0) luma = 0;
    if (luma > 1) luma = 1;
    const tt = luma * 3;
    const seg = tt < 1 ? 0 : tt < 2 ? 1 : 2;
    const f = tt - seg;
    const c0 = ramp[seg];
    const c1 = ramp[seg + 1];
    const rr = c0[0] + (c1[0] - c0[0]) * f;
    const gg = c0[1] + (c1[1] - c0[1]) * f;
    const bb = c0[2] + (c1[2] - c0[2]) * f;

    // Saturation and warmth shifts on the visitor's own pixels.
    const gray = 0.299 * r + 0.587 * g + 0.114 * b;
    r = gray + (r - gray) * satF + warmR;
    g = gray + (g - gray) * satF;
    b = gray + (b - gray) * satF + warmB;

    // Blend toward the style ramp.
    r = r + (rr - r) * amount;
    g = g + (gg - g) * amount;
    b = b + (bb - b) * amount;

    // Exteriors: a blue, bright upper region reads as sky — clean it toward
    // the region preset's own sky tone instead of grading over the facade.
    if (isExterior && row < ph * 0.45 && b > r + 14 && gray > 110) {
      r += (skyR - r) * skyBlend;
      g += (skyG - g) * skyBlend;
      b += (skyB - b) * skyBlend;
    }

    px[i] += (r - px[i]) * mix;
    px[i + 1] += (g - px[i + 1]) * mix;
    px[i + 2] += (b - px[i + 2]) * mix;
  }
  sctx.putImageData(data, 0, 0);

  return downloads(orig, src, style, region);
}

export async function downloads(orig: HTMLCanvasElement, src: HTMLCanvasElement, style: StyleDef, region?: RegionDef): Promise<RedesignResult> {
  const { width: pw, height: ph } = orig;
  const out = document.createElement("canvas");
  out.width = pw * 2 + SEAM;
  out.height = ph;
  const octx = out.getContext("2d");
  if (!octx) throw new Error("canvas-unavailable");
  octx.fillStyle = "#FFFFFF";
  octx.fillRect(0, 0, out.width, out.height);
  octx.drawImage(orig, 0, 0);
  octx.drawImage(src, pw + SEAM, 0);

  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("encode-failed");

  const soloBlob = await new Promise<Blob | null>((resolve) => src.toBlob(resolve, "image/png"));
  if (!soloBlob) throw new Error("encode-failed");

  return {
    href: URL.createObjectURL(blob),
    previewHref: URL.createObjectURL(soloBlob),
    downloadName: `${style.kind}-redesign-${style.id}-${region?.id ?? "ai"}.png`,
    width: out.width,
    height: out.height,
    bytes: blob.size,
    styleLabel: style.label,
    styleId: style.id,
    regionLabel: region?.label ?? "",
    regionId: region?.id ?? "",
  };
}
