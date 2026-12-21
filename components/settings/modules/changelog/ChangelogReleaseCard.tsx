"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import type { ChangelogCategory, ChangelogRelease } from "@/lib/changelog";

interface ChangelogReleaseCardProps {
  release: ChangelogRelease;
  isExpanded: boolean;
  onToggle: () => void;
}

const CATEGORY_BADGE_CLASS: Record<ChangelogCategory, string> = {
  추가: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 border-emerald-500/25",
  변경: "bg-primary/10 text-primary border-primary/25",
  수정: "bg-amber-500/12 text-amber-700 dark:text-amber-400 border-amber-500/25",
  리팩토링: "bg-sky-500/12 text-sky-700 dark:text-sky-400 border-sky-500/25",
  기타: "bg-surface-container text-on-surface-variant border-outline-variant",
};

function renderInlineCode(text: string) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="px-1 py-0.5 rounded bg-surface-container font-mono text-[11.5px] text-on-surface"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-on-surface">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function ChangelogReleaseCard({
  release,
  isExpanded,
  onToggle,
}: ChangelogReleaseCardProps) {
  const totalItems = release.sections.reduce((acc, s) => acc + s.items.length, 0);

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-surface-container-low transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
          {isExpanded ? (
            <ChevronDown size={16} className="text-on-surface-variant shrink-0" />
          ) : (
            <ChevronRight size={16} className="text-on-surface-variant shrink-0" />
          )}
          <span className="ui-badge font-mono px-2 py-0.5 rounded bg-surface-container text-on-surface border border-outline-variant shrink-0">
            {release.version}
          </span>
          {release.title && (
            <h3 className="ui-card-title text-on-surface truncate">{release.title}</h3>
          )}
        </div>

        <span className="ui-caption text-on-surface-variant font-mono tabular-nums shrink-0">
          {totalItems}건
        </span>
      </button>

      {isExpanded && (
        <div className="px-4 pb-4 pt-2 border-t border-outline-variant/60 space-y-3.5">
          {release.sections.map((section) => (
            <div key={section.category} className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span
                  className={`ui-badge px-2 py-0.5 rounded border font-semibold ${
                    CATEGORY_BADGE_CLASS[section.category]
                  }`}
                >
                  {section.category}
                </span>
                <span className="text-[11px] text-on-surface-variant font-mono tabular-nums">
                  {section.items.length}
                </span>
              </div>

              <ul className="space-y-1.5 pl-1">
                {section.items.map((item, idx) => (
                  <li
                    key={idx}
                    className="ui-body text-xs sm:text-[13px] text-on-surface-variant leading-relaxed flex items-start gap-2"
                  >
                    <span className="w-1 h-1 rounded-full bg-on-surface-variant/60 mt-2 shrink-0" />
                    <span className="min-w-0 break-keep">{renderInlineCode(item)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
