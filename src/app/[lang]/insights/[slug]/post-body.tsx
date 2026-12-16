import Link from "next/link";
import type { ReactNode } from "react";
import { localizePath, type Locale } from "@/lib/i18n";
import { CodeBlock } from "./code-block";

// Renders the Markdown body of an Insights post to React elements. It
// supports the subset posts are written in, and nothing that would need raw
// HTML:
//
//   ## / ### / #### headings (the page owns the only h1; "# " is an error)
//   paragraphs, - and 1. lists (a continuation line is indented)
//   > callouts, | tables | with a separator row
//   ```lang title="file" fenced code; ```text is command output (no copy
//   button), every other block gets a copy button, so commands and config
//   are shown exactly as they are copied
//   inline `code`, **bold**, *emphasis* and [links](/path)
//
// Links that start with "/" are site paths and are opened in the reader's
// language. Anything the renderer cannot read fails the build with the line
// number, so a typo never ships as broken markup.

type Block =
  | { type: "heading"; level: 2 | 3 | 4; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "quote"; paragraphs: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "code"; lang: string; title?: string; code: string };

const fence = /^```([a-z0-9-]*)(?:\s+title="([^"]+)")?\s*$/;
const heading = /^(#{1,6})\s+(.+)$/;
const bullet = /^[-*]\s+(.*)$/;
const numbered = /^\d+\.\s+(.*)$/;
const tableSeparator = /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/;

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function startsBlock(line: string, next: string | undefined): boolean {
  return (
    fence.test(line) ||
    heading.test(line) ||
    bullet.test(line) ||
    numbered.test(line) ||
    line.startsWith(">") ||
    (line.startsWith("|") && next !== undefined && tableSeparator.test(next.trim()))
  );
}

export function parseMarkdown(source: string, where: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  const fail = (index: number, message: string): never => {
    throw new Error(`${where} line ${index + 1} of the body: ${message}`);
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed === "") {
      i++;
      continue;
    }

    const open = fence.exec(trimmed);
    if (open) {
      const start = i;
      const code: string[] = [];
      i++;
      while (i < lines.length && lines[i].trim() !== "```") code.push(lines[i++]);
      if (i >= lines.length) fail(start, "code block is never closed");
      i++;
      blocks.push({ type: "code", lang: open[1] || "text", title: open[2], code: code.join("\n") });
      continue;
    }
    if (trimmed.startsWith("```")) fail(i, `cannot read code fence "${trimmed}"`);

    const head = heading.exec(trimmed);
    if (head) {
      const level = head[1].length;
      if (level < 2 || level > 4) fail(i, "use ## to #### headings; the page title is the only h1");
      blocks.push({ type: "heading", level: level as 2 | 3 | 4, text: head[2].trim() });
      i++;
      continue;
    }

    if (trimmed.startsWith("|") && tableSeparator.test((lines[i + 1] ?? "").trim())) {
      const head = splitRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const row = splitRow(lines[i]);
        if (row.length !== head.length) fail(i, `table row has ${row.length} cells, expected ${head.length}`);
        rows.push(row);
        i++;
      }
      blocks.push({ type: "table", head, rows });
      continue;
    }

    if (trimmed.startsWith(">")) {
      const paragraphs: string[] = [];
      let current: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        const text = lines[i].trim().replace(/^>\s?/, "");
        if (text.trim() === "") {
          if (current.length) paragraphs.push(current.join(" "));
          current = [];
        } else {
          current.push(text.trim());
        }
        i++;
      }
      if (current.length) paragraphs.push(current.join(" "));
      blocks.push({ type: "quote", paragraphs });
      continue;
    }

    const ordered = numbered.test(trimmed);
    if (ordered || bullet.test(trimmed)) {
      const pattern = ordered ? numbered : bullet;
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i];
        const item = pattern.exec(current.trim());
        if (item && !/^\s{2,}/.test(current)) {
          items.push(item[1].trim());
        } else if (/^\s{2,}\S/.test(current) && items.length) {
          items[items.length - 1] += ` ${current.trim()}`;
        } else {
          break;
        }
        i++;
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const paragraph: string[] = [trimmed];
    i++;
    while (i < lines.length && lines[i].trim() !== "" && !startsBlock(lines[i].trim(), lines[i + 1])) {
      paragraph.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "paragraph", text: paragraph.join(" ") });
  }
  return blocks;
}

// Inline markup, earliest match first. Code spans are literal; bold,
// emphasis and link text may contain other inline markup.
const inlinePattern = /`([^`]+)`|\*\*(.+?)\*\*|\*([^*\s][^*]*?)\*|\[([^\]]+)\]\(([^)\s]+)\)/;

function renderInline(text: string, lang: Locale, keyPrefix = "i"): ReactNode[] {
  const nodes: ReactNode[] = [];
  let rest = text;
  let index = 0;
  while (rest.length > 0) {
    const match = inlinePattern.exec(rest);
    if (!match) {
      nodes.push(rest);
      break;
    }
    if (match.index > 0) nodes.push(rest.slice(0, match.index));
    const key = `${keyPrefix}-${index++}`;
    const [whole, code, bold, em, linkText, href] = match;
    if (code !== undefined) {
      nodes.push(
        // Short spans (a command, a flag, a path) stay on one line so they
        // never break at a hyphen; long ones may wrap rather than overflow.
        <code
          key={key}
          className={`rounded bg-code px-1.5 py-0.5 font-mono text-[0.875em] text-strong ${code.length <= 24 ? "whitespace-nowrap" : "break-words"}`}
        >
          {code}
        </code>,
      );
    } else if (bold !== undefined) {
      nodes.push(
        <strong key={key} className="font-semibold text-strong">
          {renderInline(bold, lang, key)}
        </strong>,
      );
    } else if (em !== undefined) {
      nodes.push(<em key={key}>{renderInline(em, lang, key)}</em>);
    } else if (linkText !== undefined && href !== undefined) {
      const className = "font-medium text-link underline underline-offset-4 hover:text-strong";
      const children = renderInline(linkText, lang, key);
      nodes.push(
        href.startsWith("/") ? (
          <Link key={key} href={localizePath(lang, href)} className={className}>
            {children}
          </Link>
        ) : (
          <a key={key} href={href} className={className} rel="noopener noreferrer">
            {children}
          </a>
        ),
      );
    }
    rest = rest.slice(match.index + whole.length);
  }
  return nodes;
}

// Heading anchors: ASCII, lowercase, hyphenated; Vietnamese marks are
// dropped (đ becomes d) so the anchors stay readable in a URL.
function headingId(text: string): string {
  return (
    text
      .replace(/[`*]/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[đĐ]/g, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "section"
  );
}

export function PostBody({
  source,
  where,
  lang,
  labels,
}: {
  source: string;
  // Names the file in build errors.
  where: string;
  lang: Locale;
  labels: { copy: string; copied: string; copyFailed: string; output: string };
}) {
  const blocks = parseMarkdown(source, where);
  const usedIds = new Map<string, number>();

  return (
    <div className="flex flex-col gap-5 text-base leading-7 text-body">
      {blocks.map((block, index) => {
        const key = `b-${index}`;
        switch (block.type) {
          case "heading": {
            const base = headingId(block.text);
            const seen = usedIds.get(base) ?? 0;
            usedIds.set(base, seen + 1);
            const id = seen === 0 ? base : `${base}-${seen + 1}`;
            const content = renderInline(block.text, lang, key);
            if (block.level === 2) {
              return (
                <h2 key={key} id={id} className="type-h3 mt-6 scroll-mt-24 text-balance text-strong">
                  {content}
                </h2>
              );
            }
            if (block.level === 3) {
              return (
                <h3 key={key} id={id} className="type-h4 mt-2 scroll-mt-24 text-strong">
                  {content}
                </h3>
              );
            }
            return (
              <h4 key={key} id={id} className="mt-2 scroll-mt-24 text-base font-semibold text-strong">
                {content}
              </h4>
            );
          }
          case "paragraph":
            return <p key={key}>{renderInline(block.text, lang, key)}</p>;
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return (
              <List
                key={key}
                className={`flex flex-col gap-2 pl-5 marker:text-section-link ${block.ordered ? "list-decimal" : "list-disc"}`}
              >
                {block.items.map((item, itemIndex) => (
                  <li key={`${key}-${itemIndex}`}>{renderInline(item, lang, `${key}-${itemIndex}`)}</li>
                ))}
              </List>
            );
          }
          case "quote":
            return (
              <aside
                key={key}
                className="flex flex-col gap-2 rounded-lg border border-line border-l-4 border-l-tile-warning bg-surface p-4 text-[0.9375rem] leading-7"
              >
                {block.paragraphs.map((text, paragraphIndex) => (
                  <p key={`${key}-${paragraphIndex}`}>{renderInline(text, lang, `${key}-${paragraphIndex}`)}</p>
                ))}
              </aside>
            );
          case "table":
            return (
              <div key={key} className="overflow-x-auto rounded-lg border border-line">
                <table className="w-full border-collapse text-left text-sm leading-6">
                  <thead className="bg-subtle">
                    <tr>
                      {block.head.map((cell, cellIndex) => (
                        <th
                          key={`${key}-h-${cellIndex}`}
                          scope="col"
                          className="border-b border-line px-3 py-2 font-semibold text-strong"
                        >
                          {renderInline(cell, lang, `${key}-h-${cellIndex}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={`${key}-r-${rowIndex}`} className="border-b border-line last:border-b-0">
                        {row.map((cell, cellIndex) => (
                          <td key={`${key}-r-${rowIndex}-${cellIndex}`} className="px-3 py-2 align-top">
                            {renderInline(cell, lang, `${key}-r-${rowIndex}-${cellIndex}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "code":
            return (
              <CodeBlock
                key={key}
                code={block.code}
                title={block.title}
                output={block.lang === "text"}
                labels={labels}
              />
            );
        }
      })}
    </div>
  );
}
