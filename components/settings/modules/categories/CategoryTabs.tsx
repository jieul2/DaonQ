"use client";

import type { CategoryType } from "@/models/Category";
import { CATEGORY_TABS } from "./types";

interface CategoryTabsProps {
  selectedType: CategoryType;
  selectedCount: number;
  onSelectType: (type: CategoryType) => void;
}

export function CategoryTabs({
  selectedType,
  selectedCount,
  onSelectType,
}: CategoryTabsProps) {
  return (
    <div className="flex items-center gap-4 border-b border-outline-variant overflow-x-auto no-scrollbar scrollbar-none">
      {CATEGORY_TABS.map((tab) => {
        const isSelected = selectedType === tab.type;
        return (
          <button
            key={tab.type}
            type="button"
            onClick={() => onSelectType(tab.type)}
            className={`pb-2.5 text-xs sm:text-sm border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              isSelected
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span>{tab.label}</span>
            {isSelected && (
              <span className="text-[11px] tabular-nums opacity-75">{selectedCount}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
