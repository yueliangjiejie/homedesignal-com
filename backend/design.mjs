import { Buffer } from "node:buffer";

const looks = {
  interior: {
    "warm-minimal": "warm minimal, ivory linen, pale oak and natural textures",
    "nordic-light": "Scandinavian, ash wood, cool blues and white linen",
    "industrial-grey": "industrial loft, distressed wood, charcoal steel and leather",
    "botanic-green": "botanical, emerald upholstery, plants and woven fibres",
  },
  exterior: {
    "classic-cottage": "classic cottage, ivory walls, sage trim and a timber door",
    "scandinavian-facade": "Scandinavian, pale natural timber and white trim",
    "modern-slate": "modern, slate grey with charcoal trim and oak accents",
    "lush-garden": "garden cottage, olive and cream finishes and planted pots",
  },
};

export function designPrompt(body) {
  const { capability, room, style, scope, instructions = "", focus = "" } = body;
  const inside = capability === "interior";
  if (!["interior", "exterior"].includes(capability) || !Object.hasOwn(looks[capability], style) ||
      !(inside ? ["living room", "bedroom"] : ["facade"]).includes(room) ||
      !["refresh", "restyle"].includes(scope) || typeof instructions !== "string" || instructions.length > 300) return null;
  if (typeof focus !== "string" || (focus && !/^(upper|middle|lower) (left|centre|right)$/.test(focus))) return null;
  const target = focus ? `Focus on the ${focus} part of the photograph. Keep the existing outlines aligned. Never add or move windows, doors, walls or roof edges. ` : "";
  if (focus && inside && scope === "refresh" && instructions.trim()) {
    if (room === "bedroom") {
      return target + `Edit only the requested bedding and textiles in this bedroom. ${instructions.trim()} Use a ${looks.interior[style]} palette. Keep the bed frame, headboard, furniture, light and viewpoint unchanged.`;
    }
    return `Retouch this exact living room photograph by adding only the requested removable accessories. ${instructions.trim()} ` +
      "Keep the existing sofa, its original fabric pattern, colour, seat and back cushions, and every piece of furniture unchanged. " +
      "Any new accent pillows must be small separate loose throw pillows. Preserve all lighting, viewpoint and shadows. " + target;
  }
  if (focus && inside && instructions.trim()) {
    return target + `Edit only the requested movable furniture and textiles in this ${room}. ${instructions.trim()}. Match a ${looks.interior[style]} palette. ` +
      "Preserve the original light, camera, walls, floor and surroundings exactly. Photorealistic interior photograph.";
  }
  if (inside && scope === "refresh") {
    return target + `Edit only soft accessories in this exact photograph of a ${room}. ` +
      (room === "bedroom" ? "Update just the duvet and pillow covers" : "Add decorative cushions and a patterned area rug") +
      ` in a ${looks.interior[style]} palette. ` +
      `Preserve the exact furniture shapes, upholstery, silhouettes, walls, floors, lighting and all openings. ` +
      `No new windows, no curtains, no construction, no changes to the view or camera. ` +
      (instructions.trim() ? `Within these limits: ${instructions.trim()}.` : "");
  }
  if (!inside && scope === "refresh") {
    return target + `Color edit only. Tint the existing facade surfaces, trim and front door in this photograph using a ${looks.exterior[style]} palette. ` +
      `Retain original textures, brick joints, wood grain, roof, glass, window frames, garden, geometry and perspective. No new materials or objects. ` +
      instructions.trim();
  }
  const changes = inside
    ? "Replace the movable furniture with distinctly different shapes, change the textiles and lighting."
    : "Use horizontal wooden siding and new trim only on the requested surfaces. Leave any excluded areas untouched.";
  return target + (instructions.trim() ? `Owner preferences within this scope: ${instructions.trim()}. ` : "") +
    `Edit the supplied ${room} photo in a ${looks[capability][style]} style. ${changes} ` +
    `Keep the camera angle, perspective, proportions, walls, all doors and windows in exactly the same locations. ` +
    (inside ? "Keep the floor plan." : "Preserve roofline, roof material, storeys, garage and surroundings.") +
    " Photorealistic architectural photograph, no lettering or collage.";
}

export async function generate(env, body, prompt) {
  const { width, height, photo_base64, mime_type } = body;
  if (env.AI) {
    const form = new FormData();
    form.set("prompt", prompt);
    form.set("input_image_0", new Blob([Buffer.from(photo_base64, "base64")], { type: mime_type }), "photo.jpg");
    form.set("width", String(width));
    form.set("height", String(height));
    const payload = new Response(form);
    const { image } = await env.AI.run("@cf/black-forest-labs/flux-2-klein-4b", {
      multipart: { body: payload.body, contentType: payload.headers.get("content-type") },
    });
    if (!image?.startsWith("/9j/") || image.length < 512) throw new Error("Invalid AI image");
    return "data:image/jpeg;base64," + image;
  }
  const res = await fetch("https://api.replicate.com/v1/models/black-forest-labs/flux-kontext-pro/predictions", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.REPLICATE_API_TOKEN, "Content-Type": "application/json", Prefer: "wait", "Cancel-After":"55s" },
    body: JSON.stringify({ input: { prompt, input_image: `data:${mime_type};base64,${photo_base64}`, output_format:"png" } }),
  });
  if (!res.ok) throw new Error("Provider unavailable");
  const { output } = await res.json();
  const url = Array.isArray(output) ? output[0] : output;
  if (!url) throw new Error("No output");
  const img = await fetch(url);
  if (!img.ok) throw new Error("Image unavailable");
  const data = Buffer.from(await img.arrayBuffer()).toString("base64");
  if (!data.startsWith("iVBORw0KGgo")) throw new Error("Invalid result");
  return "data:image/png;base64," + data;
}
