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
    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
      {CATEGORY_TABS.map((tab) => {
        const Icon = tab.icon;
        const isSelected = selectedType === tab.type;
        return (
          <button
            key={tab.type}
            type="button"
            onClick={() => onSelectType(tab.type)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap border ${
              isSelected
                ? "bg-primary text-on-primary border-primary shadow-xs"
                : "bg-surface-container-low hover:bg-surface-container border-outline-variant text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <Icon size={15} />
            <span>{tab.label}</span>
            {isSelected && (
              <span className="ml-1 px-1.5 py-0.5 rounded-full bg-surface-container-lowest text-primary text-[10px] font-mono leading-none">
                {selectedCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
