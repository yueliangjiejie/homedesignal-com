export type Point = [number, number];
export type Area = { protect: boolean; points: Point[] };

// Fill between pairs of intersections at each pixel centre. Protection wins
// even when a later edit polygon overlaps a window or door.
export function areaMask(width: number, height: number, areas: Area[], feather = 2) {
  const mask = new Uint8Array(width * height);
  for (const protect of [false, true]) {
    for (const area of areas) {
      if (area.protect !== protect) continue;
      const points = area.points;
      for (let row = 0; row < height; row++) {
        const y = (row + 0.5) / height;
        const cuts: number[] = [];
        for (let i = 0; i < points.length; i++) {
          const [x1, y1] = points[i], [x2, y2] = points[(i + 1) % points.length];
          if ((y1 > y) === (y2 > y)) continue;
          cuts.push((x1 + (y - y1) * (x2 - x1) / (y2 - y1)) * width);
        }
        cuts.sort((a, b) => a - b);
        for (let i = 0; i < cuts.length; i += 2) {
          const left = Math.ceil(cuts[i] - 0.5 - 1e-8), right = Math.ceil(cuts[i + 1] - 0.5 - 1e-8);
          mask.fill(protect ? 0 : 255, row * width + left, row * width + right);
        }
      }
    }
  }
  // Feather only inwards. Never blur generated pixels onto protected surfaces.
  const step = Math.ceil(255 / feather);
  for (let i = 0; i < mask.length; i++) {
    if (i % width) mask[i] = Math.min(mask[i], mask[i - 1] + step);
    if (i >= width) mask[i] = Math.min(mask[i], mask[i - width] + step);
  }
  for (let i = mask.length - 1; i >= 0; i--) {
    if ((i + 1) % width) mask[i] = Math.min(mask[i], mask[i + 1] + step);
    if (i + width < mask.length) mask[i] = Math.min(mask[i], mask[i + width] + step);
  }
  return mask;
}

export function areaHint(areas: Area[]) {
  const points = areas.filter(a => !a.protect).flatMap(a => a.points);
  if (!points.length) return "";
  function position(axis: number) {
    const values = points.map(p => p[axis]);
    const centre = (Math.max(...values) + Math.min(...values)) / 2;
    return centre < 0.36 ? 0 : centre > 0.64 ? 2 : 1;
  }
  return ["upper", "middle", "lower"][position(1)] + " " + ["left", "centre", "right"][position(0)];
}
