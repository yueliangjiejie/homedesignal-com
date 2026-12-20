import { areaMask, type Area, type Point } from "./areas";
import { downloads, exteriorStyles } from "./redesign-engine";

export type Coat = { color: string; areas: Area[] };

// Hand-traced brickwork on exterior-house.png. Discard on every upload.
function outline(points: Point[], protect = false): Area {
  return { protect, points: points.map(([x,y]) => [x / 600, y / 900]) };
}
export const brickwork = [
  outline([[83,446],[103,440],[125,380],[151,425],[199,422],[201,713],[86,715]]),
  outline([[114,451],[137,430],[173,448],[175,537],[114,542]], true),
  outline([[110,624],[130,623],[143,604],[162,624],[200,625],[200,720],[110,720]], true),
  outline([[304,417],[326,412],[362,333],[403,383],[484,379],[492,696],[463,690],[457,709],[439,693],[438,631],[419,630],[384,602],[351,629],[304,627]]),
  outline([[339,425],[362,402],[384,393],[424,414],[427,523],[339,527]], true),
  outline([[511,384],[600,370],[600,384],[567,388],[568,516],[600,514],[600,630],[552,630],[552,722],[539,734],[519,721],[514,704]]),
];

export async function paintPhoto(photo: string, coats: Coat[]) {
  const input = new Image();
  input.src = photo;
  await input.decode();
  const orig = document.createElement("canvas");
  const scale = Math.min(1, 2048 / Math.max(input.naturalWidth, input.naturalHeight));
  const w = orig.width = Math.round(input.naturalWidth * scale);
  const h = orig.height = Math.round(input.naturalHeight * scale);
  orig.getContext("2d")!.drawImage(input, 0, 0, w, h);
  if (!coats.some(coat => coat.areas.length)) return null;
  const out = orig.cloneNode() as HTMLCanvasElement;
  const ctx = out.getContext("2d")!;
  const pixels = orig.getContext("2d")!.getImageData(0, 0, w, h);
  const data = pixels.data;
  const source = data.slice();
  for (const { areas, color } of coats) {
    if (!areas.length) continue;
    const mask = areaMask(w, h, areas);
    const rgb = [1, 3, 5].map(start => parseInt(color.slice(start, start + 2), 16));
    // Anchor the chosen paint to the surface's mean light. Preserve texture and shadows.
    let total = 0, count = 0;
    const light = (i: number) => .213 * source[i] + .715 * source[i+1] + .072 * source[i+2];
    for (let i = 0; i < mask.length; i++) {
      if (mask[i]) { total += light(i*4); count++; }
    }
    if (!count) throw new Error("empty selection");
    const mean = total / count;
    for (let i = 0; i < mask.length; i++) {
      if (!mask[i]) continue;
      const delta = (light(i*4) - mean) * .82;
      for (let c = 0; c < 3; c++) {
        const j = i*4+c;
        data[j] += (rgb[c] + delta - data[j]) * mask[i] / 255;
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const result = await downloads(orig, out, exteriorStyles[0]);
  result.downloadName = "exterior-paint.png";
  return result;
}
