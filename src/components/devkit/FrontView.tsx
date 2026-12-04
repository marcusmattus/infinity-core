import type { SimState } from "@/lib/devkit/sim";

const W = 640;
const H = 360;
// Metres to SVG units: the desk spans ±0.32 m, height up to 0.3 m.
const sx = (x: number) => W / 2 + (x / 0.32) * (W / 2 - 24);
const sy = (y: number) => H - 40 - (y / 0.3) * (H - 70);
const s = (m: number) => (m / 0.32) * (W / 2 - 24);

/**
 * A flat front view of the scene, used while the 3D view loads, without
 * WebGL, and for anyone who prefers reduced motion.
 */
export function FrontView({ state }: { state: SimState }) {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-full w-full"
      role="img"
      aria-label={`Front view of the scene: ${state.nodes.length} nodes`}
    >
      <rect width={W} height={H} fill="#09090B" />
      <line x1={16} x2={W - 16} y1={sy(0)} y2={sy(0)} stroke="#26262C" strokeWidth={2} />
      <text
        x={20}
        y={sy(0) + 22}
        fill="#A3A3AB"
        fontSize={11}
        fontFamily="JetBrains Mono, monospace"
      >
        DESK
      </text>
      <path
        d={`M ${sx(-0.03)} ${sy(0.018)} L ${sx(-0.28)} ${sy(0.3)} L ${sx(0.28)} ${sy(0.3)} L ${sx(0.03)} ${sy(0.018)} Z`}
        fill="#5B8CFF"
        opacity={0.05}
      />
      <rect
        x={sx(-0.03)}
        y={sy(0.018)}
        width={s(0.06)}
        height={sy(0) - sy(0.018)}
        rx={4}
        fill="#1C1C21"
        stroke="#2F6BFF"
      />
      <text
        x={sx(0)}
        y={sy(0) + 22}
        fill="#E8B84A"
        fontSize={11}
        textAnchor="middle"
        fontFamily="JetBrains Mono, monospace"
      >
        POD
      </text>
      {state.nodes.map((node) => {
        const [x, y] = node.position;
        const selected = state.selected === node.id;
        const stroke = selected ? "#5B8CFF" : (node.emissive ?? "#3A3A42");
        let shape;
        if (node.kind === "panel") {
          shape = (
            <rect
              x={sx(x) - s(node.size[0]) / 2}
              y={sy(y) - s(node.size[1]) / 2}
              width={s(node.size[0])}
              height={s(node.size[1])}
              rx={4}
              fill={node.color}
              opacity={node.opacity}
              stroke={stroke}
            />
          );
        } else if (node.kind === "box") {
          shape = (
            <rect
              x={sx(x) - s(node.size[0]) / 2}
              y={sy(y + node.size[1])}
              width={s(node.size[0])}
              height={Math.max(2, s(node.size[1]))}
              fill={node.color}
              stroke={stroke}
            />
          );
        } else if (node.kind === "sphere") {
          shape = (
            <circle
              cx={sx(x)}
              cy={sy(y)}
              r={Math.max(3, s(node.size[0]))}
              fill={node.color}
              stroke={stroke}
            />
          );
        } else {
          const w = s(0.06 * node.size[0]);
          shape = (
            <rect
              x={sx(x) - w / 2}
              y={sy(y) - w * 0.3}
              width={w}
              height={w * 0.3}
              rx={4}
              fill="#1C1C21"
              stroke={stroke}
            />
          );
        }
        return (
          <g key={node.id}>
            {node.anchor && (
              <line
                x1={sx(x)}
                x2={sx(x)}
                y1={sy(0)}
                y2={sy(y)}
                stroke="#E8B84A"
                strokeDasharray="4 4"
              />
            )}
            {shape}
            <text
              x={sx(x)}
              y={sy(y) - (node.kind === "panel" ? s(node.size[1]) / 2 + 6 : 14)}
              fill={selected ? "#FAFAF7" : "#D9D9DE"}
              fontSize={10}
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
            >
              {node.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
