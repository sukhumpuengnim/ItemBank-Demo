import type { Diagram } from "@/lib/exam";

const points = [
  { x: 55, y: 220, lx: 38, ly: 244, ax: 82, ay: 195 },
  { x: 305, y: 220, lx: 310, ly: 244, ax: 268, ay: 195 },
  { x: 250, y: 60, lx: 255, ly: 48, ax: 218, ay: 90 },
  { x: 115, y: 60, lx: 95, ly: 48, ax: 128, ay: 90 },
];

export function TrapezoidDiagram({ diagram }: { diagram: Diagram }) {
  const label = `รูปสี่เหลี่ยมคางหมู ABCD ${diagram.vertices.map((vertex) => `มุม ${vertex.label} ${vertex.angle}`).join(" ")}`;
  return (
    <figure className="border border-slate-200 bg-white p-3">
      <svg viewBox="0 0 360 270" role="img" aria-label={label} className="mx-auto h-auto w-full max-w-sm">
        <polygon
          points={points.map((point) => `${point.x},${point.y}`).join(" ")}
          fill="#f0fdfa"
          stroke="#0f766e"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {diagram.vertices.map((vertex, index) => {
          const point = points[index];
          return (
            <g key={vertex.label}>
              <text x={point.lx} y={point.ly} fill="#0f172a" fontSize="18" fontWeight="700">
                {vertex.label}
              </text>
              <text x={point.ax} y={point.ay} fill="#0f766e" fontSize="16" fontWeight="700" textAnchor="middle">
                {vertex.angle}
              </text>
            </g>
          );
        })}
        <text x="180" y="258" fill="#475569" fontSize="14" textAnchor="middle">
          AB ∥ CD
        </text>
      </svg>
      <figcaption className="mt-2 text-center text-xs text-slate-500">ภาพประกอบไม่เป็นไปตามสัดส่วน</figcaption>
    </figure>
  );
}
