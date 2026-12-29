"use client";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronsLeft,
  ChevronsRight,
  Layers,
  Search,
  SlidersHorizontal,
  Square,
  Trash2,
} from "lucide-react";
import type { SubjectInfo, TransferMode } from "../types";

interface TransferColumnProps {
  variant: "inactive" | "active";
  transferMode: TransferMode;
  totalCount: number;
  items: SubjectInfo[];
  selectedItems: string[];
  searchValue: string;
  onSearchChange: (val: string) => void;
  onToggleSelectAll: (filteredNames: string[]) => void;
  onToggleSelectItem: (name: string) => void;
  onQuickTransfer: (name: string) => void;
  onDeleteGroup: (name: string, total: number) => void;
  onDeleteSelected: () => void;
}

function TransferColumn({
  variant,
  transferMode,
  totalCount,
  items,
  selectedItems,
  searchValue,
  onSearchChange,
  onToggleSelectAll,
  onToggleSelectItem,
  onQuickTransfer,
  onDeleteGroup,
  onDeleteSelected,
}: TransferColumnProps) {
  const isInactive = variant === "inactive";
  const allFilteredSelected = selectedItems.length === items.length && items.length > 0;
  const label = transferMode === "subject" ? "과목" : "회차";
  const placeholder = isInactive ? `비활성 ${label} 검색...` : `출제 ${label} 검색...`;

  return (
    <div
      className={`bg-surface-container-lowest rounded-lg border p-3.5 space-y-3 flex flex-col h-[380px] ${
        isInactive ? "border-error/35" : "border-emerald-500/35"
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isInactive ? "bg-error" : "bg-emerald-500"
            }`}
          />
          <span className="text-xs font-semibold text-on-surface">
            {isInactive ? "미출제 목록 (비활성)" : "출제 목록 (활성)"}
          </span>
          <span
            className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
              isInactive
                ? "bg-error/15 text-error"
                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {totalCount}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onToggleSelectAll(items.map((i) => i.name))}
          className="text-[11px] text-on-surface-variant hover:text-on-surface font-semibold cursor-pointer"
        >
          {allFilteredSelected ? "선택 해제" : "전체 선택"}
        </button>
      </div>

      <div className="relative">
        <Search size={13} className="absolute left-2.5 top-2.5 text-on-surface-variant" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-surface-container-low border border-outline-variant rounded-md pl-7 pr-3 py-1.5 text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
        />
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-on-surface-variant space-y-1 py-8">
            <Layers size={22} className="opacity-30" />
            <p className="text-xs">
              {isInactive ? "미출제 항목이 없습니다." : "출제 중인 항목이 없습니다."}
            </p>
          </div>
        ) : (
          items.map((item) => {
            const isSelected = selectedItems.includes(item.name);
            return (
              <div
                key={item.name}
                onClick={() => onToggleSelectItem(item.name)}
                className={`p-2.5 rounded-md border transition-colors cursor-pointer flex items-center justify-between gap-2 text-xs select-none ${
                  isSelected
                    ? isInactive
                      ? "bg-error/10 border-error/40 text-on-surface font-semibold"
                      : "bg-secondary/15 border-secondary/40 text-on-surface font-semibold"
                    : "bg-surface-container-low border-outline-variant hover:border-primary/40"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {isSelected ? (
                    <CheckSquare
                      size={15}
                      className={`shrink-0 ${isInactive ? "text-error" : "text-secondary"}`}
                    />
                  ) : (
                    <Square size={15} className="text-on-surface-variant shrink-0" />
                  )}
                  <span className="truncate" title={item.name}>
                    {item.name}
                  </span>
                  <span className="text-[10px] text-on-surface-variant font-mono shrink-0">
                    ({item.total}문제)
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickTransfer(item.name);
                    }}
                    className={`p-1 rounded-md transition-colors cursor-pointer ${
                      isInactive
                        ? "hover:bg-secondary/15 text-secondary"
                        : "hover:bg-error/15 text-error"
                    }`}
                    title={isInactive ? "출제 활성화" : "비활성화"}
                  >
                    {isInactive ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteGroup(item.name, item.total);
                    }}
                    className="p-1 hover:bg-error/15 text-on-surface-variant hover:text-error rounded-md transition-colors cursor-pointer"
                    title="해당 과목/회차 전체 문제 삭제"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {selectedItems.length > 0 && (
        <div className="pt-2 border-t border-outline-variant flex justify-between items-center text-xs">
          <span
            className={`font-semibold text-[11px] ${
              isInactive ? "text-error" : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {selectedItems.length}개 선택됨
          </span>
          <button
            type="button"
            onClick={onDeleteSelected}
            className="text-[11px] text-error font-semibold hover:underline cursor-pointer flex items-center gap-1"
          >
            <Trash2 size={12} />
            <span>선택 항목 삭제</span>
          </button>
        </div>
      )}
    </div>
  );
}

interface QuestionTransferListProps {
  transferMode: TransferMode;
  onChangeMode: (mode: TransferMode) => void;
  subjectsList: SubjectInfo[];
  examTypeStatsList: SubjectInfo[];
  selectedInactiveItems: string[];
  setSelectedInactiveItems: React.Dispatch<React.SetStateAction<string[]>>;
  selectedActiveItems: string[];
  setSelectedActiveItems: React.Dispatch<React.SetStateAction<string[]>>;
  inactiveSearch: string;
  onInactiveSearchChange: (val: string) => void;
  activeSearch: string;
  onActiveSearchChange: (val: string) => void;
  isTogglingSubject: string | null;
  onTransferItems: (targetNames: string[], nextState: boolean) => void;
  onTransferAll: (nextState: boolean) => void;
  onDeleteGroup: (itemName: string, totalCount: number) => void;
  onDeleteSelected: (side: "inactive" | "active") => void;
}

export function QuestionTransferList({
  transferMode,
  onChangeMode,
  subjectsList,
  examTypeStatsList,
  selectedInactiveItems,
  setSelectedInactiveItems,
  selectedActiveItems,
  setSelectedActiveItems,
  inactiveSearch,
  onInactiveSearchChange,
  activeSearch,
  onActiveSearchChange,
  isTogglingSubject,
  onTransferItems,
  onTransferAll,
  onDeleteGroup,
  onDeleteSelected,
}: QuestionTransferListProps) {
  const currentGroupList = transferMode === "subject" ? subjectsList : examTypeStatsList;
  const inactiveList = currentGroupList.filter((item) => !item.isActive);
  const activeList = currentGroupList.filter((item) => item.isActive);

  const filteredInactive = inactiveList.filter((item) =>
    item.name.toLowerCase().includes(inactiveSearch.toLowerCase()),
  );
  const filteredActive = activeList.filter((item) =>
    item.name.toLowerCase().includes(activeSearch.toLowerCase()),
  );

  const toggleSelectAllInactive = (names: string[]) => {
    setSelectedInactiveItems((prev) =>
      prev.length === names.length && names.length > 0 ? [] : names,
    );
  };

  const toggleSelectAllActive = (names: string[]) => {
    setSelectedActiveItems((prev) =>
      prev.length === names.length && names.length > 0 ? [] : names,
    );
  };

  const toggleSelectItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    name: string,
  ) => {
    setter((prev) => (prev.includes(name) ? prev.filter((id) => id !== name) : [...prev, name]));
  };

  return (
    <div className="p-4 sm:p-5 border-t border-outline-variant space-y-4 bg-surface-container-lowest">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-outline-variant pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onChangeMode("subject")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              transferMode === "subject"
                ? "bg-primary text-on-primary"
                : "bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-outline-variant"
            }`}
          >
            <BookOpen size={14} />
            <span>과목 기준 관리 ({subjectsList.length}개)</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeMode("examType")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              transferMode === "examType"
                ? "bg-primary text-on-primary"
                : "bg-surface-container-lowest text-on-surface-variant hover:text-on-surface border border-outline-variant"
            }`}
          >
            <Calendar size={14} />
            <span>회차 기준 관리 ({examTypeStatsList.length}개)</span>
          </button>
        </div>

        <div className="text-[11px] text-on-surface-variant flex items-center gap-1">
          <SlidersHorizontal size={13} className="text-primary" />
          <span>
            {transferMode === "subject" ? "과목" : "회차"}을 양쪽 목록 간 이동하여 출제 상태를 설정합니다.
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3.5 items-center">
        <TransferColumn
          variant="inactive"
          transferMode={transferMode}
          totalCount={inactiveList.length}
          items={filteredInactive}
          selectedItems={selectedInactiveItems}
          searchValue={inactiveSearch}
          onSearchChange={onInactiveSearchChange}
          onToggleSelectAll={toggleSelectAllInactive}
          onToggleSelectItem={(name) => toggleSelectItem(setSelectedInactiveItems, name)}
          onQuickTransfer={(name) => onTransferItems([name], true)}
          onDeleteGroup={onDeleteGroup}
          onDeleteSelected={() => onDeleteSelected("inactive")}
        />

        <div className="flex md:flex-col justify-center items-center gap-2 py-2">
          <button
            type="button"
            disabled={selectedInactiveItems.length === 0 || isTogglingSubject !== null}
            onClick={() => onTransferItems(selectedInactiveItems, true)}
            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-on-primary rounded-md text-xs font-semibold transition-colors disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
            title="선택 항목 활성화"
          >
            <span>활성화</span>
            <ArrowRight size={14} className="hidden md:inline" />
          </button>

          <button
            type="button"
            disabled={selectedActiveItems.length === 0 || isTogglingSubject !== null}
            onClick={() => onTransferItems(selectedActiveItems, false)}
            className="px-3 py-2 bg-error hover:opacity-90 text-on-error rounded-md text-xs font-semibold transition-opacity disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
            title="선택 항목 비활성화"
          >
            <ArrowLeft size={14} className="hidden md:inline" />
            <span>비활성화</span>
          </button>

          <div className="hidden md:block w-8 border-b border-outline-variant my-1" />

          <button
            type="button"
            disabled={isTogglingSubject !== null || inactiveList.length === 0}
            onClick={() => onTransferAll(true)}
            className="p-2 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-md text-xs transition-colors disabled:opacity-30 cursor-pointer border border-outline-variant"
            title="전체 출제 활성화"
          >
            <ChevronsRight size={15} />
          </button>

          <button
            type="button"
            disabled={isTogglingSubject !== null || activeList.length === 0}
            onClick={() => onTransferAll(false)}
            className="p-2 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-md text-xs transition-colors disabled:opacity-30 cursor-pointer border border-outline-variant"
            title="전체 비활성화"
          >
            <ChevronsLeft size={15} />
          </button>
        </div>

        <TransferColumn
          variant="active"
          transferMode={transferMode}
          totalCount={activeList.length}
          items={filteredActive}
          selectedItems={selectedActiveItems}
          searchValue={activeSearch}
          onSearchChange={onActiveSearchChange}
          onToggleSelectAll={toggleSelectAllActive}
          onToggleSelectItem={(name) => toggleSelectItem(setSelectedActiveItems, name)}
          onQuickTransfer={(name) => onTransferItems([name], false)}
          onDeleteGroup={onDeleteGroup}
          onDeleteSelected={() => onDeleteSelected("active")}
        />
      </div>
    </div>
  );
}
