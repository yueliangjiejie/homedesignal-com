import { downloads, type StyleDef } from "./redesign-engine";

export async function requestDesign(photo: string, style: StyleDef, room: string, scope: string, instructions: string, provider: string) {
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
      room, scope, instructions, provider, consent: true, requestId: crypto.randomUUID(),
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
  async function compose(keepTop: number) {
    const output = document.createElement("canvas");
    output.width = width;
    output.height = height;
    const ctx = output.getContext("2d")!;
    ctx.drawImage(ai, 0, 0, width, height);
    if (keepTop) {
      const rows = Math.round(height * keepTop / 100);
      ctx.drawImage(canvas, 0, 0, width, rows, 0, 0, width, rows);
    }
    const result = await downloads(canvas, output, style);
    result.downloadName = result.downloadName.replace(".png", "-" + scope + ".png");
    return result;
  }
  return { result: { ...await compose(0), compose, instructions }, creditsRemaining };
}

export type Design = Awaited<ReturnType<typeof requestDesign>>["result"];
