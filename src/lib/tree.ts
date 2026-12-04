export type Segment = { d: string; depth: number; width: number };
export type Leaf = { x: number; y: number; r: number; order: number; hue: number };
export type TreeShape = { segments: Segment[]; leaves: Leaf[]; maxDepth: number };

/** Small seeded PRNG (mulberry32) so a session's tree always looks the same. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Builds a branching tree inside a 200 x 220 viewBox, trunk at (100, 210). */
export function buildTree(seed: number, maxDepth = 5): TreeShape {
  const rand = rng(seed);
  const segments: Segment[] = [];
  const leaves: Leaf[] = [];

  const branch = (x: number, y: number, angle: number, len: number, depth: number) => {
    const rad = (angle * Math.PI) / 180;
    const x2 = x + Math.sin(rad) * len;
    const y2 = y - Math.cos(rad) * len;
    // Bend each limb a little for a hand-drawn feel.
    const bend = (rand() - 0.5) * len * 0.35;
    const cx = (x + x2) / 2 + Math.cos(rad) * bend;
    const cy = (y + y2) / 2 + Math.sin(rad) * bend;
    segments.push({ d: `M${x.toFixed(1)} ${y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`, depth, width: Math.max(1.2, 9 * 0.62 ** depth) });

    if (depth >= maxDepth) {
      const n = 2 + Math.floor(rand() * 3);
      for (let i = 0; i < n; i++) {
        leaves.push({
          x: x2 + (rand() - 0.5) * 16,
          y: y2 + (rand() - 0.5) * 14,
          r: 4 + rand() * 5,
          order: rand(),
          hue: rand(),
        });
      }
      return;
    }
    const kids = depth === 0 ? 2 : rand() < 0.3 ? 3 : 2;
    const spread = 22 + rand() * 18;
    for (let i = 0; i < kids; i++) {
      const offset = kids === 2 ? (i === 0 ? -spread : spread) : (i - 1) * spread;
      branch(x2, y2, angle + offset + (rand() - 0.5) * 14, len * (0.68 + rand() * 0.14), depth + 1);
    }
  };

  branch(100, 210, (rand() - 0.5) * 6, 52, 0);
  return { segments, leaves, maxDepth };
}

/** How much of a segment at `depth` is drawn when the tree is `progress` (0..1) grown. Leaves use the last 25%. */
export function segmentProgress(progress: number, depth: number, maxDepth: number) {
  const woodShare = 0.78;
  const slot = woodShare / (maxDepth + 1);
  const start = depth * slot;
  return Math.min(1, Math.max(0, (progress - start) / slot));
}

export function leafProgress(progress: number, order: number) {
  const start = 0.74 + order * 0.22;
  return Math.min(1, Math.max(0, (progress - start) / 0.06));
}
