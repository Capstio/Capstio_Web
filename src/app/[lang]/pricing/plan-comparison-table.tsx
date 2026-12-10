import { Check, Minus } from "lucide-react";

export type ComparisonCell = boolean | string;
export type ComparisonRow = {
  label: string;
  free: ComparisonCell;
  pro: ComparisonCell;
  team: ComparisonCell;
};

// The Free / Pro / Team comparison under /pricing. A real <table> with a
// header row and a <th scope="row"> label per row, so a screen reader announces
// which plan each cell belongs to. Booleans render an icon plus hidden text;
// strings are already filled copy from the page.
export function PlanComparisonTable({
  columns,
  rows,
  labels,
  caption,
}: {
  columns: { feature: string; free: string; pro: string; team: string };
  rows: ComparisonRow[];
  labels: { included: string; notIncluded: string };
  caption: string;
}) {
  const cell = (value: ComparisonCell) => {
    if (typeof value === "string") {
      return <span className="text-[0.9375rem] leading-5 text-strong">{value}</span>;
    }
    const Icon = value ? Check : Minus;
    return (
      <span className="inline-flex items-center gap-2">
        <Icon
          aria-hidden="true"
          className={value ? "size-4 text-tile-success" : "size-4 text-muted"}
          strokeWidth={2.2}
        />
        <span className="sr-only">{value ? labels.included : labels.notIncluded}</span>
      </span>
    );
  };

  return (
    // Wide tables scroll sideways on narrow screens and at high zoom; a
    // keyboard-focusable region with a name lets keyboard users scroll too.
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="overflow-x-auto rounded-[20px] border border-bento-line bg-bento-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kicker"
    >
      <table className="w-full min-w-160 border-collapse text-left text-[0.9375rem]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-bento-line">
            <th scope="col" className="px-4 py-4 font-semibold text-soft">
              {columns.feature}
            </th>
            <th scope="col" className="px-4 py-4 font-semibold text-strong">
              {columns.free}
            </th>
            <th scope="col" className="px-4 py-4 font-semibold text-strong">
              {columns.pro}
            </th>
            <th scope="col" className="px-4 py-4 font-semibold text-strong">
              {columns.team}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-bento-line last:border-b-0">
              <th scope="row" className="px-4 py-3.5 text-left font-medium text-strong">
                {row.label}
              </th>
              <td className="px-4 py-3.5">{cell(row.free)}</td>
              <td className="px-4 py-3.5">{cell(row.pro)}</td>
              <td className="px-4 py-3.5">{cell(row.team)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
