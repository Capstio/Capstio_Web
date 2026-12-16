"use client";

import { Check, Copy } from "lucide-react";
import { useClipboard } from "@/components/ui/use-clipboard";
import { cn } from "@/lib/cn";

// A code block of a post. Commands and config get a copy button and are
// copied exactly as shown (posts never put a "$" prompt inside). Command
// output is labelled as such and has no copy button: it is there to compare
// with, not to paste. Fully readable without JavaScript.
export function CodeBlock({
  code,
  title,
  output,
  labels,
}: {
  code: string;
  // A file name or path the block belongs to, for example /etc/docker/daemon.json.
  title?: string;
  output: boolean;
  labels: { copy: string; copied: string; copyFailed: string; output: string };
}) {
  const { state, copy } = useClipboard();
  const caption = output ? labels.output : title;

  return (
    <figure className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-code">
      {(caption || !output) && (
        <div className="flex min-h-10 items-center justify-between gap-3 border-b border-line pr-1.5 pl-4">
          <figcaption className="truncate font-mono text-xs text-soft">{caption}</figcaption>
          {!output && (
            <button
              type="button"
              onClick={() => copy(code)}
              aria-label={state === "idle" ? labels.copy : undefined}
              className="type-small inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 font-medium text-body transition-colors hover:bg-heading/10 hover:text-heading motion-reduce:transition-none"
            >
              {state === "copied" ? (
                <Check aria-hidden="true" className="size-4 text-tile-success" />
              ) : (
                <Copy aria-hidden="true" className="size-4" />
              )}
              <span aria-live="polite" className={state === "idle" ? "max-sm:sr-only" : undefined}>
                {state === "copied" ? labels.copied : state === "failed" ? labels.copyFailed : labels.copy}
              </span>
            </button>
          )}
        </div>
      )}
      <pre
        tabIndex={0}
        className={cn(
          "overflow-x-auto px-4 py-3 font-mono text-[0.8125rem] leading-6 whitespace-pre",
          output ? "text-soft" : "text-strong",
        )}
      >
        <code>{code}</code>
      </pre>
    </figure>
  );
}
