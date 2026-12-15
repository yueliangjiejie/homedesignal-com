// The redesign engine. Everything runs on the visitor's own device: the photo
// never leaves the browser. The render reads the uploaded image's real pixels,
// maps their luminance onto the chosen style's palette with a
// strength-controlled blend (plus saturation, warmth and contrast shifts), and
// composes a side-by-side comparison PNG — original left, redesign right —
// from that same photo. No placeholder images, no cloud call.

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

export const interiorStyles: StyleDef[] = [
  { id: "scandinavian", label: "Scandinavian", kind: "room", palette: ["#4A4440", "#A8B0AA", "#D9CFC1", "#F4F1EC"], sat: -0.18, warmth: 0.08, contrast: 1.06 },
  { id: "japandi", label: "Japandi", kind: "room", palette: ["#38342E", "#7A8471", "#C9BBA8", "#EFEAE3"], sat: -0.22, warmth: 0.16, contrast: 1.0 },
  { id: "modern-farmhouse", label: "Modern farmhouse", kind: "room", palette: ["#26221F", "#B0987F", "#D8CFC2", "#F5F2ED"], sat: -0.12, warmth: 0.2, contrast: 1.1 },
  { id: "mid-century-modern", label: "Mid century modern", kind: "room", palette: ["#3A2F28", "#C97B3D", "#5B7B6C", "#EFE7DA"], sat: 0.16, warmth: 0.22, contrast: 1.04 },
  { id: "industrial", label: "Industrial", kind: "room", palette: ["#1F1E1D", "#4A4A48", "#9B958D", "#E8E4DE"], sat: -0.3, warmth: -0.04, contrast: 1.12 },
  { id: "coastal", label: "Coastal", kind: "room", palette: ["#33474E", "#7FA8B0", "#CFE0E4", "#F3F0E8"], sat: -0.06, warmth: -0.12, contrast: 1.02 },
];

export const exteriorStyles: StyleDef[] = [
  { id: "modern", label: "Modern", kind: "exterior", palette: ["#232628", "#54595C", "#BFC4C6", "#EDEDEA"], sat: -0.28, warmth: 0.0, contrast: 1.08 },
  { id: "modern-farmhouse", label: "Modern farmhouse", kind: "exterior", palette: ["#2B2B29", "#8B9E9A", "#D6CFC4", "#F2EFE9"], sat: -0.14, warmth: 0.06, contrast: 1.06 },
  { id: "craftsman", label: "Craftsman", kind: "exterior", palette: ["#4A3A2C", "#B98E5F", "#6E7B5E", "#E9E0D0"], sat: 0.1, warmth: 0.24, contrast: 1.02 },
  { id: "coastal", label: "Coastal", kind: "exterior", palette: ["#2F4750", "#8FB0B8", "#CFDFE3", "#F0EFE8"], sat: -0.08, warmth: -0.1, contrast: 1.0 },
  { id: "paint-refresh", label: "Paint refresh", kind: "exterior", palette: ["#3D4038", "#8C9A94", "#D9C6AE", "#F3EEE4"], sat: 0.04, warmth: 0.18, contrast: 1.0 },
  { id: "siding-swap", label: "Siding swap", kind: "exterior", palette: ["#3A4245", "#7D8A8C", "#C4C9C7", "#ECE9E2"], sat: -0.2, warmth: 0.02, contrast: 1.04 },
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
  strength: number;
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
  /** 10..100 — how far the photo moves toward the style's palette. */
  strength: number;
}): Promise<RedesignResult> {
  const { image, style, strength } = opts;
  const amount = Math.min(1, Math.max(0.1, strength / 100)) * 0.5;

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
  sctx.drawImage(image, 0, 0, pw, ph);

  const data = sctx.getImageData(0, 0, pw, ph);
  const px = data.data;
  const ramp = style.palette.map(hexToRgb);
  const isExterior = style.kind === "exterior";
  const warmR = style.warmth * 20 * amount * 2;
  const warmB = -warmR;
  const satF = 1 + style.sat * amount * 1.6;

  for (let i = 0; i < px.length; i += 4) {
    let r = px[i];
    let g = px[i + 1];
    let b = px[i + 2];
    const row = i / 4 / pw;

    // Luminance with a gentle contrast curve, then the palette ramp position.
    let luma = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    luma = (luma - 0.5) * style.contrast + 0.5;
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

    // Blend toward the style ramp — strength sets how far.
    r = r + (rr - r) * amount;
    g = g + (gg - g) * amount;
    b = b + (bb - b) * amount;

    // Exteriors: a blue, bright upper region reads as sky — clean it toward
    // the style's own sky tone instead of grading over the facade.
    if (isExterior && row < ph * 0.45 && b > r + 14 && gray > 110) {
      r += (206 - r) * amount * 0.45;
      g += (219 - g) * amount * 0.45;
      b += (226 - b) * amount * 0.45;
    }

    px[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    px[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    px[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }
  sctx.putImageData(data, 0, 0);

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

  // The redesigned panel alone, so the tool can lay it over the original
  // for the draggable before/after reveal.
  const solo = document.createElement("canvas");
  solo.width = pw;
  solo.height = ph;
  const soloCtx = solo.getContext("2d");
  if (!soloCtx) throw new Error("canvas-unavailable");
  soloCtx.drawImage(src, 0, 0);
  const soloBlob = await new Promise<Blob | null>((resolve) => solo.toBlob(resolve, "image/png"));
  if (!soloBlob) throw new Error("encode-failed");

  return {
    href: URL.createObjectURL(blob),
    previewHref: URL.createObjectURL(soloBlob),
    downloadName: `${style.kind}-redesign-${style.id}.png`,
    width: out.width,
    height: out.height,
    bytes: blob.size,
    styleLabel: style.label,
    styleId: style.id,
    strength,
  };
}
