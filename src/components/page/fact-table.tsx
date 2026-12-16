import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type FactRow = { key: string; header: ReactNode; cells: ReactNode[] };

// A table of plain facts (text and links), as real <table> markup so it reads
// without JavaScript and crawlers can quote it: a header row of <th
// scope="col"> and a <th scope="row"> per row, so a screen reader announces
// which column each cell belongs to. `columns` starts with the label of the
// row-header column. On narrow screens only the table scrolls sideways, inside
// a named, keyboard-focusable region (the same frame as the plan table on
// /pricing).
export function FactTable({
  caption,
  columns,
  rows,
  minWidth = "min-w-160",
}: {
  caption: string;
  columns: ReactNode[];
  rows: FactRow[];
  // Width below which the table scrolls instead of squeezing its columns.
  minWidth?: string;
}) {
  return (
    <div
      role="region"
      aria-label={caption}
      tabIndex={0}
      className="overflow-x-auto rounded-[20px] border border-bento-line bg-bento-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kicker"
    >
      <table className={cn("w-full border-collapse text-left text-[0.9375rem]", minWidth)}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-bento-line">
            {columns.map((column, index) => (
              <th
                key={index}
                scope="col"
                className={cn(
                  "px-4 py-4 align-bottom font-semibold",
                  index === 0 ? "text-soft" : "text-strong",
                )}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-bento-line align-top last:border-b-0">
              <th scope="row" className="px-4 py-3.5 text-left font-semibold text-strong">
                {row.header}
              </th>
              {row.cells.map((cell, index) => (
                <td key={index} className="px-4 py-3.5 leading-6 text-soft">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// A link to a vendor's own site, for names inside comparison tables and text.
export function VendorLink({ name, url }: { name: string; url: string }) {
  return (
    <a
      href={url}
      rel="noopener"
      className="text-section-link underline underline-offset-4 hover:text-strong"
    >
      {name}
    </a>
  );
}
