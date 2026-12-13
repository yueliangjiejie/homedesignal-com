// The redesign engine: photo → graded, style-tinted redesign → comparison
// PNG. It runs entirely in the visitor's browser (canvas 2D); the photo is
// never sent anywhere. The paid cloud lane is a separate API route.

export type RedesignStyle = {
  value: string;
  label: string;
  /** The CSS filter the graded pass applies. */
  filter: string;
  /** The rgba tint laid over the graded pass. */
  tint: string;
};

export type Option = { value: string; label: string };

/** The room tool's styles, in the order the paint-chip shelf shows them. */
export const interiorStyles: RedesignStyle[] = [
  {
    value: "scandinavian",
    label: "Scandinavian",
    filter: "brightness(1.12) saturate(.8) contrast(.98) sepia(.06)",
    tint: "rgba(250, 248, 244, 0.08)",
  },
  {
    value: "japandi",
    label: "Japandi",
    filter: "brightness(1.03) saturate(.74) contrast(1.02) sepia(.12)",
    tint: "rgba(214, 196, 168, 0.1)",
  },
  {
    value: "warm-minimal",
    label: "Warm minimal",
    filter: "brightness(1.05) saturate(.92) contrast(1.03) sepia(.14)",
    tint: "rgba(232, 204, 166, 0.09)",
  },
  {
    value: "modern-farmhouse",
    label: "Modern farmhouse",
    filter: "brightness(1.07) saturate(.86) contrast(1.1) sepia(.08)",
    tint: "rgba(244, 239, 230, 0.07)",
  },
  {
    value: "industrial-loft",
    label: "Industrial loft",
    filter: "contrast(1.18) saturate(.68) brightness(.96)",
    tint: "rgba(58, 62, 66, 0.12)",
  },
  {
    value: "coastal",
    label: "Coastal",
    filter: "brightness(1.1) saturate(1.02) contrast(1) hue-rotate(-4deg)",
    tint: "rgba(214, 233, 236, 0.12)",
  },
];

/** The exterior tool's improvements, one select each. */
export const exteriorStyles: RedesignStyle[] = [
  {
    value: "modern",
    label: "Modern refresh",
    filter: "contrast(1.12) saturate(.8) brightness(1.04)",
    tint: "rgba(235, 238, 240, 0.08)",
  },
  {
    value: "farmhouse",
    label: "Farmhouse warmth",
    filter: "brightness(1.03) saturate(1.05) contrast(1.05) sepia(.12)",
    tint: "rgba(238, 226, 200, 0.09)",
  },
  {
    value: "coastal",
    label: "Coastal whitewash",
    filter: "brightness(1.1) saturate(1.05) contrast(1)",
    tint: "rgba(210, 232, 238, 0.13)",
  },
  {
    value: "new-paint",
    label: "New paint colour",
    filter: "saturate(1.3) contrast(1.12) brightness(1.06)",
    tint: "rgba(228, 236, 242, 0.06)",
  },
  {
    value: "landscaping",
    label: "Landscaping green-up",
    filter: "saturate(1.22) hue-rotate(6deg) brightness(1.04) contrast(1.04)",
    tint: "rgba(216, 233, 210, 0.1)",
  },
];

/** The room tool's room select. The room grades the light it works in. */
export const roomOptions: Option[] = [
  { value: "living-room", label: "Living room" },
  { value: "bedroom", label: "Bedroom" },
  { value: "kitchen", label: "Kitchen" },
  { value: "dining-room", label: "Dining room" },
  { value: "bathroom", label: "Bathroom" },
  { value: "home-office", label: "Home office" },
];

/** What happens to the furniture: keep it, or restyle it to match. */
export const furnitureOptions: Option[] = [
  { value: "keep", label: "Keep my existing furniture" },
  { value: "new", label: "New furniture to match the style" },
];

/** Per-room grade: the light each kind of room is judged in. */
const roomGrades: Record<string, { filter: string; tint: string }> = {
  "living-room": { filter: "", tint: "" },
  bedroom: { filter: "brightness(.98) contrast(.94) sepia(.05)", tint: "rgba(236, 222, 200, 0.07)" },
  kitchen: { filter: "brightness(1.06) contrast(1.05)", tint: "" },
  "dining-room": { filter: "brightness(.97) contrast(1.02) sepia(.08)", tint: "rgba(233, 210, 172, 0.08)" },
  bathroom: { filter: "brightness(1.1) contrast(1.02)", tint: "rgba(232, 240, 243, 0.06)" },
  "home-office": { filter: "brightness(1.02) contrast(1.06)", tint: "rgba(222, 231, 238, 0.05)" },
};

/**
 * The visitor's own brief ("keep the sofa, warmer lighting"): words the
 * palette engine can honestly read, applied to the free preview and sent
 * with a cloud render as the full brief.
 */
export function briefMood(brief: string): { filter: string; tint: string; heard: string[] } {
  const words = brief.toLowerCase();
  const filter: string[] = [];
  const tints: string[] = [];
  const heard: string[] = [];
  const add = (word: string, f?: string, t?: string) => {
    heard.push(word);
    if (f) filter.push(f);
    if (t) tints.push(t);
  };
  if (/\bbright(er|en)?\b|\blight(er)?\b|\bairy\b/.test(words)) add("brighter", "brightness(1.06)");
  if (/\bdark(er|en)?\b|\bmoody\b|\bdim\b/.test(words)) add("darker", "brightness(.95)");
  if (/\bwarm(er)?\b|\bcozy\b|\bcosy\b|\bgolden\b/.test(words)) add("warmer", "sepia(.1)", "rgba(236, 210, 168, 0.08)");
  if (/\bcool(er)?\b|\bcrisp\b/.test(words)) add("cooler", "saturate(.95)", "rgba(214, 226, 235, 0.07)");
  if (/\bbold(er)?\b|\bvibrant\b|\bcolorful\b|\bcolourful\b/.test(words)) add("bolder", "saturate(1.18)");
  if (/\bsoft(er)?\b|\bcalm\b|\bquiet\b|\bpeaceful\b/.test(words)) add("softer", "contrast(.95) saturate(.93)");
  return { filter: filter.join(" "), tint: tints[0] ?? "", heard };
}

export const MAX_PHOTO_BYTES = 30 * 1024 * 1024;
const MAX_EDGE = 1800;
/** The paint-edge seam between before and after, in the site's accent. */
const SEAM = "#274A5B";

export type RedesignResult = {
  url: string;
  width: number;
  height: number;
  downloadName: string;
  bytes: number;
};

export type RedesignJob = {
  style: RedesignStyle;
  room?: string;
  furniture?: string;
  brief?: string;
  kind: "room" | "house";
  /** True when the given file could not be read and a labeled sample scene
   *  stands in; the download name says so too. */
  sample?: boolean;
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
 * A drawn stand-in scene, used only when the given file cannot be read as
 * an image (a PDF renamed .jpg, a corrupt photo). The run continues on this
 * scene and the page labels the result a sample, so the visitor still sees
 * what the comparison looks like before they bring a real photo.
 */
export async function demoScene(kind: "room" | "house"): Promise<ImageBitmap> {
  const el = canvas(1440, 960);
  const ctx = el.getContext("2d");
  if (!ctx) throw new Error("decode");
  if (kind === "house") drawHouse(ctx, el.width, el.height);
  else drawRoom(ctx, el.width, el.height);
  const blob = await new Promise<Blob | null>((resolve) => el.toBlob(resolve, "image/png"));
  if (!blob || blob.size === 0) throw new Error("decode");
  return createImageBitmap(blob);
}

/** A plain room as photographed: the sample's "before". */
function drawRoom(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = "#CFC6B4";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#9C8867";
  ctx.fillRect(0, h * 0.62, w, h * 0.38);
  ctx.strokeStyle = "rgba(70, 58, 40, 0.25)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const y = h * (0.66 + i * 0.043);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#B7C9D4";
  ctx.fillRect(w * 0.6, h * 0.14, w * 0.26, h * 0.36);
  ctx.strokeStyle = "#EDE8DD";
  ctx.lineWidth = 14;
  ctx.strokeRect(w * 0.6, h * 0.14, w * 0.26, h * 0.36);
  ctx.beginPath();
  ctx.moveTo(w * 0.73, h * 0.14);
  ctx.lineTo(w * 0.73, h * 0.5);
  ctx.stroke();
  ctx.fillStyle = "#8A8272";
  ctx.fillRect(w * 0.12, h * 0.42, w * 0.36, h * 0.16);
  ctx.fillRect(w * 0.1, h * 0.56, w * 0.4, h * 0.08);
  ctx.fillStyle = "#B4A88D";
  ctx.fillRect(w * 0.2, h * 0.7, w * 0.44, h * 0.12);
  ctx.fillStyle = "#5E6B4C";
  const leaves: Array<[number, number, number, number]> = [
    [w * 0.84, h * 0.4, 30, 60],
    [w * 0.87, h * 0.36, 26, 52],
    [w * 0.81, h * 0.35, 24, 46],
  ];
  for (const [x, y, rx, ry] of leaves) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#7A5C42";
  ctx.fillRect(w * 0.81, h * 0.5, w * 0.06, h * 0.12);
}

/** A plain house facade as photographed: the exterior sample's "before". */
function drawHouse(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = "#B9CBD6";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#7E9264";
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.fillStyle = "#D8CCB4";
  ctx.fillRect(w * 0.18, h * 0.3, w * 0.64, h * 0.42);
  ctx.fillStyle = "#6B594A";
  ctx.beginPath();
  ctx.moveTo(w * 0.12, h * 0.32);
  ctx.lineTo(w * 0.5, h * 0.14);
  ctx.lineTo(w * 0.88, h * 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#5C4A3A";
  ctx.fillRect(w * 0.44, h * 0.48, w * 0.12, h * 0.24);
  ctx.fillStyle = "#AEC6CF";
  ctx.fillRect(w * 0.24, h * 0.4, w * 0.1, h * 0.12);
  ctx.fillRect(w * 0.66, h * 0.4, w * 0.1, h * 0.12);
  ctx.fillStyle = "#C4BBA8";
  ctx.fillRect(w * 0.44, h * 0.72, w * 0.12, h * 0.28);
}

/**
 * The whole job: grade and tint the photo in the chosen style, weighted by
 * the room's light, the furniture choice and the visitor's own brief, then
 * compose original | paint-edge seam | redesign as one PNG. Returns an
 * object URL the page shows and the visitor downloads.
 */
export async function renderRedesign(bitmap: ImageBitmap, job: RedesignJob): Promise<RedesignResult> {
  const scale = fit(Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));

  const room = job.room ? roomGrades[job.room] : undefined;
  const mood = briefMood(job.brief ?? "");
  // "Keep my furniture" is the gentle pass the room as photographed can
  // carry; "new furniture to match" is the full style pass.
  const intensity = job.furniture === "new" ? 0.92 : 0.62;

  // 1. The original, at the working size.
  const base = canvas(w, h);
  const baseCtx = base.getContext("2d");
  if (!baseCtx) throw new Error("decode");
  baseCtx.drawImage(bitmap, 0, 0, w, h);

  // 2. The styled pass: graded filter (style, room light, the brief's own
  //    words), then the style's tint and any tint the brief asks for.
  const styled = canvas(w, h);
  const styledCtx = styled.getContext("2d");
  if (!styledCtx) throw new Error("decode");
  styledCtx.filter = [job.style.filter, room?.filter ?? "", mood.filter].filter(Boolean).join(" ");
  styledCtx.drawImage(bitmap, 0, 0, w, h);
  styledCtx.filter = "none";
  styledCtx.fillStyle = job.style.tint;
  styledCtx.fillRect(0, 0, w, h);
  if (room?.tint) {
    styledCtx.fillStyle = room.tint;
    styledCtx.fillRect(0, 0, w, h);
  }
  if (mood.tint) {
    styledCtx.fillStyle = mood.tint;
    styledCtx.fillRect(0, 0, w, h);
  }

  // 3. Blend: 0 keeps the original, 1 takes the full grade.
  const blend = canvas(w, h);
  const blendCtx = blend.getContext("2d");
  if (!blendCtx) throw new Error("decode");
  blendCtx.drawImage(base, 0, 0);
  blendCtx.globalAlpha = intensity;
  blendCtx.drawImage(styled, 0, 0);
  blendCtx.globalAlpha = 1;

  // 4. The comparison: original | paint-edge seam | redesign, one PNG.
  const out = canvas(w * 2 + 6, h);
  const outCtx = out.getContext("2d");
  if (!outCtx) throw new Error("decode");
  outCtx.fillStyle = "#FFFFFF";
  outCtx.fillRect(0, 0, out.width, out.height);
  outCtx.drawImage(base, 0, 0);
  outCtx.fillStyle = SEAM;
  outCtx.fillRect(w, 0, 6, h);
  outCtx.drawImage(blend, w + 6, 0);

  const blob = await new Promise<Blob | null>((resolve) => out.toBlob(resolve, "image/png"));
  if (!blob || blob.size === 0) throw new Error("decode");
  return {
    url: URL.createObjectURL(blob),
    width: out.width,
    height: out.height,
    downloadName: `${job.sample ? "sample-" : ""}${job.kind}-${job.style.value}.png`,
    bytes: blob.size,
  };
}
