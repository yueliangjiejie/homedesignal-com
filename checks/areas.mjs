import assert from "node:assert/strict";
import { areaMask, areaHint } from "../lib/areas.ts";

const wall = { protect: false, points: [[0.1,0.4],[0.9,0.2],[0.9,0.8],[0.1,0.8]] };
const door = { protect: true, points: [[0.4,0.4],[0.6,0.4],[0.6,0.9],[0.4,0.9]] };
const patch = { protect: false, points: [[0,0],[0.2,0],[0,0.2]] };
for (const [width,height] of [[100,100],[751,1023],[1024,752]]) {
  const mask = areaMask(width,height,[wall,door,patch]);
  assert.deepEqual(mask,areaMask(width,height,[door,patch,wall]));
  let selected = 0;
  for (let i=0; i<mask.length; i++) {
    const x=(i%width+.5)/width, y=(Math.floor(i/width)+.5)/height;
    const inside = x+y < .2 || (x>=.1 && x<.9 && y>=.425-.25*x && y<.8);
    const locked = x>=.4 && x<.6 && y>=.4 && y<.9;
    if (!inside || locked) assert.equal(mask[i],0);
    if (mask[i]) selected++;
  }
  assert(selected > width*height*.28);
}
assert.equal(areaMask(100,100,[wall,{...wall,protect:true}]).some(Boolean),false);
assert.equal(areaHint([]),"");
assert.match(areaHint([patch]),/upper left/);
console.log("PASS perspective polygon, protected opening, union, empty selection, portrait and landscape");

const { designPrompt } = await import("../backend/design.mjs");
for (const scope of ["refresh", "restyle"]) {
  const input = { scope, capability: "interior", style: "warm-minimal", focus: "middle left" };
  const bedroom = designPrompt({ ...input, room: "bedroom", instructions: "Add linen" });
  assert.match(bedroom, /bedroom/);
  assert.doesNotMatch(bedroom, /sofa|living room/);
  assert.match(designPrompt({ ...input, room: "living room", instructions: "Woven rug" }), /living room/);
}
console.log("PASS bedroom and living room local edit instructions");
