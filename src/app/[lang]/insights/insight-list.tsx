"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { withArrow } from "@/components/home/with-arrow";
import { cn } from "@/lib/cn";
import { fill } from "@/lib/i18n";
import type { InsightCategory } from "@/lib/insights";

export type TabId = "all" | InsightCategory;

// A post as the list shows it; dates and reading time come formatted from
// the server so the list needs no locale data of its own.
export type ListPost = {
  slug: string;
  href: string;
  title: string;
  description: string;
  category: InsightCategory;
  categoryName: string;
  dateTime: string;
  dateLabel: string;
  readingLabel: string;
};

export type ListTab = { id: TabId; name: string; description: string };

// Posts per page. Pagination only appears once a list is longer than this.
const pageSize = 10;

// The Insights list: category tabs (each tab says what its category holds),
// the posts of the selected tab, newest first, and pagination once a tab has
// more than one page. A tab with no posts shows the empty state, never an
// empty list. Without JavaScript the first page of all posts is shown.
export function InsightList({
  posts,
  tabs,
  labels,
}: {
  posts: ListPost[];
  tabs: ListTab[];
  labels: {
    tabs: string;
    count: string;
    empty: { body: string; link: string; href: string };
    pagination: { label: string; previous: string; next: string; page: string };
  };
}) {
  const [active, setActive] = useState<TabId>("all");
  const [page, setPage] = useState(1);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const id = useId();
  const panelId = `${id}-panel`;

  const shown = active === "all" ? posts : posts.filter((post) => post.category === active);
  const totalPages = Math.max(1, Math.ceil(shown.length / pageSize));
  const current = Math.min(page, totalPages);
  const visible = shown.slice((current - 1) * pageSize, current * pageSize);

  function select(tab: TabId) {
    setActive(tab);
    setPage(1);
  }

  function countOf(tab: TabId) {
    return tab === "all" ? posts.length : posts.filter((post) => post.category === tab).length;
  }

  // Arrow keys, Home and End move between tabs and select them (WAI-ARIA
  // tabs pattern with automatic activation and a roving tabindex).
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = tabs.findIndex((tab) => tab.id === active);
    const last = tabs.length - 1;
    const next =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? index === last ? 0 : index + 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? index === 0 ? last : index - 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (next === null) return;
    event.preventDefault();
    select(tabs[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        role="tablist"
        aria-label={labels.tabs}
        onKeyDown={onKeyDown}
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0"
      >
        {tabs.map((tab, index) => {
          const selected = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={`${id}-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId}
              tabIndex={selected ? 0 : -1}
              onClick={() => select(tab.id)}
              className={cn(
                "flex w-56 shrink-0 flex-col gap-1 rounded-lg border p-4 text-left transition-colors lg:w-auto motion-reduce:transition-none",
                selected
                  ? "border-action bg-surface shadow-sm"
                  : "border-line bg-transparent hover:border-line-strong",
              )}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className={cn("text-sm leading-5 font-semibold", selected ? "text-strong" : "text-body")}>
                  {tab.name}
                </span>
                <span className="font-mono text-xs text-soft">
                  <span aria-hidden="true">{countOf(tab.id)}</span>
                  <span className="sr-only">{fill(labels.count, { count: countOf(tab.id) })}</span>
                </span>
              </span>
              <span className="text-[0.8125rem] leading-5 text-soft">{tab.description}</span>
            </button>
          );
        })}
      </div>

      <div id={panelId} role="tabpanel" aria-labelledby={`${id}-${active}`} className="max-w-200">
        {visible.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-line-strong p-6">
            <p className="text-base leading-7 text-soft">{labels.empty.body}</p>
            <Link
              href={labels.empty.href}
              className="text-sm font-medium text-kicker underline-offset-4 hover:underline"
            >
              {withArrow(labels.empty.link)}
            </Link>
          </div>
        ) : (
          <ol className="flex flex-col gap-4">
            {visible.map((post) => (
              <li key={post.slug}>
                <article className="group relative flex flex-col gap-2 rounded-lg border border-line bg-surface p-5 shadow-sm transition-colors hover:border-line-strong motion-reduce:transition-none">
                  <h3 className="text-lg leading-7 font-semibold text-balance text-strong">
                    {/* The link covers the card, so the whole card is clickable. */}
                    <Link
                      href={post.href}
                      className="underline-offset-4 after:absolute after:inset-0 after:rounded-lg group-hover:underline"
                    >
                      {post.title}
                    </Link>
                  </h3>
                  <p className="text-sm leading-6 text-soft">{post.description}</p>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.8125rem] leading-5 text-soft">
                    <span className="font-medium text-kicker">{post.categoryName}</span>
                    <span aria-hidden="true">·</span>
                    <time dateTime={post.dateTime}>{post.dateLabel}</time>
                    <span aria-hidden="true">·</span>
                    <span>{post.readingLabel}</span>
                  </p>
                </article>
              </li>
            ))}
          </ol>
        )}

        {totalPages > 1 && (
          <nav aria-label={labels.pagination.label} className="mt-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current === 1}
              className="type-small rounded-lg border border-line px-3 py-2 font-medium text-body hover:border-line-strong disabled:opacity-40"
            >
              {labels.pagination.previous}
            </button>
            <span className="text-sm text-soft" aria-live="polite">
              {fill(labels.pagination.page, { page: current, total: totalPages })}
            </span>
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current === totalPages}
              className="type-small rounded-lg border border-line px-3 py-2 font-medium text-body hover:border-line-strong disabled:opacity-40"
            >
              {labels.pagination.next}
            </button>
          </nav>
        )}
      </div>
    </div>
  );
}
