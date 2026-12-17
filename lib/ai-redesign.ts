import { areaHint, areaMask, type Area } from "./areas";
import { downloads, type StyleDef } from "./redesign-engine";

export async function requestDesign(photo: string, style: StyleDef, room: string, scope: string, instructions: string, provider: string, areas: Area[]) {
  const original = new Image();
  original.src = photo;
  await original.decode();
  const scale = 1024 / Math.max(original.naturalWidth, original.naturalHeight);
  const width = 16 * Math.round(original.naturalWidth * scale / 16);
  const height = 16 * Math.round(original.naturalHeight * scale / 16);
  if (Math.min(width, height) < 256) throw new Error("Choose a less panoramic photo for AI redesign.");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(original, 0, 0, width, height);
  // Canvas re-encoding strips camera metadata and GPS tags.
  const response = await fetch("/api/render/cloud", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      photo_base64: canvas.toDataURL("image/jpeg", 0.92).split(",")[1], mime_type: "image/jpeg",
      width, height, style: style.id, capability: style.kind === "room" ? "interior" : "exterior",
      room, scope, instructions, focus: areaHint(areas), provider, consent: true, requestId: crypto.randomUUID(),
    }),
  });
  if (response.status === 401) throw new Error("Sign in again to generate a design.");
  if (response.status === 412) throw new Error("The AI provider changed. Check the provider and confirm again.");
  if (response.status === 429) throw new Error("You’re out of AI credits. Your local preview is still free.");
  if (response.status === 409) throw new Error("A request is already using this credit. Please wait.");
  if (response.status === 502) throw new Error("Generation failed. No credit was used. Try again.");
  if (!response.ok) throw new Error("AI redesign is unavailable. Check your balance before retrying.");
  const { comparison, creditsRemaining } = await response.json();
  const ai = new Image();
  ai.src = comparison;
  await ai.decode();
  // Match the source aspect ratio, independent of the model's 16px grid.
  const factor = Math.min(1, 2048 / Math.max(original.naturalWidth, original.naturalHeight));
  const source = document.createElement("canvas");
  source.width = Math.round(original.naturalWidth * factor);
  source.height = Math.round(original.naturalHeight * factor);
  source.getContext("2d")!.drawImage(original, 0, 0, source.width, source.height);

  async function compose(keepTop: number, selection: Area[]) {
    const { width, height } = source;
    const output = document.createElement("canvas");
    output.width = width;
    output.height = height;
    const ctx = output.getContext("2d")!;
    ctx.drawImage(ai, 0, 0, width, height);
    if (selection.length) {
      const mask = areaMask(width, height, selection, style.kind === "room" ? Math.max(3, Math.round(width / 65)) : 2);
      if (!mask.some(Boolean)) throw new Error("Empty selection");
      const layer = ctx.createImageData(width, height);
      for (let i = 0; i < mask.length; i++) layer.data[4*i+3] = mask[i];
      const alpha = document.createElement("canvas");
      alpha.width = width;
      alpha.height = height;
      alpha.getContext("2d")!.putImageData(layer, 0, 0);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(alpha, 0, 0);
      ctx.globalCompositeOperation = "destination-over";
      ctx.drawImage(source, 0, 0);
    } else if (keepTop) {
      const rows = Math.round(height * keepTop / 100);
      ctx.drawImage(source, 0, 0, width, rows, 0, 0, width, rows);
    }
    const result = await downloads(source, output, style);
    result.downloadName = result.downloadName.replace(".png", "-" + scope + ".png");
    return result;
  }
  return { result: { ...await compose(0, []), compose, instructions }, creditsRemaining };
}

export type Design = Awaited<ReturnType<typeof requestDesign>>["result"];
