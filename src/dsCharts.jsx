// Chart helpers that need recharts. Kept out of ds.jsx so the entry chunk does
// not pull recharts in: only lazy chart modules import this file.
import { ReferenceLine } from "recharts";
import { BRAND, FONT } from "./theme.js";

/**
 * Gold "Today" rule with a pill. Returns a <ReferenceLine> ELEMENT (call it as
 * a function inside the chart: {todayRule(T, "Dec 26")}).
 */
export function todayRule(T, x, { label = "Today", yAxisId, ...rest } = {}) {
  if (x === undefined || x === null) return null;
  const g = T.gold || BRAND.gold;
  const Pill = ({ viewBox }) => {
    if (!viewBox) return null;
    const w = label.length * 6 + 14, px = viewBox.x - w / 2, py = Math.max(0, viewBox.y - 2);
    return (
      <g>
        <rect x={px} y={py} width={w} height={16} rx={8} fill={g} />
        <text x={viewBox.x} y={py + 11.5} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily={FONT.body} fill="#0B2740">{label}</text>
      </g>
    );
  };
  return <ReferenceLine key="ds-today" x={x} yAxisId={yAxisId} stroke={g} strokeWidth={1.5} strokeDasharray="4 3" ifOverflow="extendDomain"
    label={<Pill />} {...rest} />;
}

