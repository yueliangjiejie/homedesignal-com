// Run after static export so a missing studio or asset blocks this build.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const html = readFileSync("dist/index.html", "utf8");
const studio = html.match(/<section\b[^>]*data-tool=""[\s\S]*?<\/section>/)?.[0];
assert(studio, "Missing home studio");
for (const input of ["photo", "style", "region", "strength"]) {
  assert(studio.includes(`data-tool-input="${input}"`), `Missing initial ${input} control`);
}
for (const marker of ["Interior", "Exterior", "/brand/lounge-ai.webp", "HomeDesignal", "/brand/logo.svg", "/brand/lounge.webp", "/favicon.svg"]) {
  assert(html.includes(marker), `Missing home brand or sample: ${marker}`);
}
for (const path of ["brand/house-ai.webp", "brand/lounge-ai.webp", "brand/logo.svg", "brand/lounge.webp", "brand/styles.webp", "apple-touch-icon.png", "favicon.ico", "favicon.svg"]) {
  const asset = readFileSync("dist/" + path);
  assert(asset.length && asset.equals(readFileSync("public/" + path)), `Bad studio asset: ${path}`);
}
console.log("Home studio controls and brand assets present");
