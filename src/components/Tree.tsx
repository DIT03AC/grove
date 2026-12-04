import { useMemo } from "react";
import { buildTree, leafProgress, segmentProgress } from "@/lib/tree";

const LEAF_GREENS = ["#8fcf72", "#6fb35a", "#a9dd84", "#5c9e4e"];

/** Procedural tree. `progress` 0..1 draws the trunk, then branches, then leaves. `withered` greys it out. */
export function Tree({ seed, progress, withered = false, className }: { seed: number; progress: number; withered?: boolean; className?: string }) {
  const tree = useMemo(() => buildTree(seed), [seed]);
  const bark = withered ? "#5b5f58" : "#b08a63";
  return (
    <svg viewBox="0 0 200 220" className={className} role="img" aria-label={withered ? "A withered tree" : `A tree, ${Math.round(progress * 100)}% grown`}>
      <ellipse cx="100" cy="212" rx={30 + progress * 34} ry="5" fill={withered ? "#2a2e2a" : "#203226"} />
      {tree.segments.map((s, i) => {
        const p = segmentProgress(progress, s.depth, tree.maxDepth);
        if (p <= 0) return null;
        return (
          <path
            key={i}
            d={s.d}
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - p}
            stroke={bark}
            strokeWidth={s.width}
            strokeLinecap="round"
            fill="none"
            style={{ transition: "stroke-dashoffset 0.9s linear" }}
          />
        );
      })}
      {!withered &&
        tree.leaves.map((l, i) => {
          const p = leafProgress(progress, l.order);
          return (
            <circle
              key={i}
              cx={l.x}
              cy={l.y}
              r={l.r}
              fill={LEAF_GREENS[Math.floor(l.hue * LEAF_GREENS.length)]}
              opacity={0.92}
              style={{
                transform: `scale(${p})`,
                transformOrigin: `${l.x}px ${l.y}px`,
                transition: "transform 0.6s cubic-bezier(.34,1.56,.64,1)",
              }}
            />
          );
        })}
    </svg>
  );
}
