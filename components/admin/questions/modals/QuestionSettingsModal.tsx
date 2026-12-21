"use client";

import type { Dispatch, SetStateAction } from "react";
import {
  AlertTriangle,
  ChevronDown,
  Eye,
  EyeOff,
  Settings,
  SlidersHorizontal,
  ToggleLeft,
  ToggleRight,
  X,
} from "lucide-react";
import type { SubjectInfo, TransferMode } from "../types";
import { QuestionTransferList } from "./QuestionTransferList";

interface QuestionSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isTransferListExpanded: boolean;
  onToggleTransferList: () => void;
  transferMode: TransferMode;
  onChangeMode: (mode: TransferMode) => void;
  subjectsList: SubjectInfo[];
  examTypeStatsList: SubjectInfo[];
  selectedInactiveItems: string[];
  setSelectedInactiveItems: Dispatch<SetStateAction<string[]>>;
  selectedActiveItems: string[];
  setSelectedActiveItems: Dispatch<SetStateAction<string[]>>;
  inactiveSearch: string;
  onInactiveSearchChange: (val: string) => void;
  activeSearch: string;
  onActiveSearchChange: (val: string) => void;
  isTogglingSubject: string | null;
  onTransferItems: (targetNames: string[], nextState: boolean) => void;
  onTransferAll: (nextState: boolean) => void;
  onDeleteGroup: (itemName: string, totalCount: number) => void;
  onDeleteSelected: (side: "inactive" | "active") => void;
  showCardActiveButtons: boolean;
  onToggleShowCardButtons: () => void;
  showQuestionId: boolean;
  onToggleShowQuestionId: () => void;
  onResetAllHistory: () => void;
}

export function QuestionSettingsModal({
  isOpen,
  onClose,
  isTransferListExpanded,
  onToggleTransferList,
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
  showCardActiveButtons,
  onToggleShowCardButtons,
  showQuestionId,
  onToggleShowQuestionId,
  onResetAllHistory,
}: QuestionSettingsModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-lg p-4 sm:p-5 space-y-4 border border-outline-variant">
        <div className="flex justify-between items-center border-b border-outline-variant pb-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-md bg-primary/10 text-primary">
              <Settings size={18} />
            </div>
            <div>
              <h3 className="ui-card-title text-on-surface">출제 및 문항 관리 설정</h3>
              <p className="ui-caption">
                과목 및 회차별 출제 상태 설정과 데이터 초기화를 관리합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 bg-surface-container-low rounded-md hover:bg-surface-container cursor-pointer transition-colors"
            title="닫기"
          >
            <X size={16} className="text-on-surface-variant" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="bg-surface-container-low rounded-lg border border-outline-variant overflow-hidden">
            <button
              type="button"
              onClick={onToggleTransferList}
              className="w-full p-4 flex items-center justify-between text-left hover:bg-surface-container/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`p-2 rounded-md transition-colors ${
                    isTransferListExpanded
                      ? "bg-primary text-on-primary"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  <SlidersHorizontal size={18} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="ui-card-title text-on-surface">과목 및 회차별 출제 설정</h4>
                    <span className="ui-badge px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                      출제 상태 변경
                    </span>
                  </div>
                  <p className="ui-caption mt-0.5 truncate">
                    {isTransferListExpanded
                      ? "목록 항목을 이동하여 모의고사 출제 여부를 설정합니다."
                      : `등록 과목 ${subjectsList.length}개 · 회차 ${examTypeStatsList.length}개 (클릭하여 설정 펼치기)`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span className="text-xs font-semibold text-on-surface-variant hidden sm:inline">
                  {isTransferListExpanded ? "접기" : "펼치기"}
                </span>
                <div
                  className={`p-1.5 rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface-variant transition-transform duration-200 ${
                    isTransferListExpanded ? "rotate-180" : ""
                  }`}
                >
                  <ChevronDown size={16} />
                </div>
              </div>
            </button>

            {isTransferListExpanded && (
              <QuestionTransferList
                transferMode={transferMode}
                onChangeMode={onChangeMode}
                subjectsList={subjectsList}
                examTypeStatsList={examTypeStatsList}
                selectedInactiveItems={selectedInactiveItems}
                setSelectedInactiveItems={setSelectedInactiveItems}
                selectedActiveItems={selectedActiveItems}
                setSelectedActiveItems={setSelectedActiveItems}
                inactiveSearch={inactiveSearch}
                onInactiveSearchChange={onInactiveSearchChange}
                activeSearch={activeSearch}
                onActiveSearchChange={onActiveSearchChange}
                isTogglingSubject={isTogglingSubject}
                onTransferItems={onTransferItems}
                onTransferAll={onTransferAll}
                onDeleteGroup={onDeleteGroup}
                onDeleteSelected={onDeleteSelected}
              />
            )}
          </div>

          <div className="flex items-center justify-between p-3 bg-surface-container-low rounded-lg border border-outline-variant gap-3">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-on-surface">
                문제 카드별 개별 활성화 버튼 표시
              </p>
              <p className="ui-caption">
                문제 목록 카드에 ON/OFF 버튼을 표시할지 여부를 설정합니다.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleShowCardButtons}
              className={`ui-button px-3 py-2 rounded-md text-xs flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                showCardActiveButtons
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {showCardActiveButtons ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
              <span>{showCardActiveButtons ? "표시 (ON)" : "숨김 (OFF)"}</span>
            </button>
          </div>

          <div className="flex items-center justify-between p-3 bg-surface-container-low rounded-lg border border-outline-variant gap-3">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-on-surface">문제 카드에 ID 표시</p>
              <p className="ui-caption">
                문제 목록 카드에 고유 식별자(ID) 표시 여부를 설정합니다.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleShowQuestionId}
              className={`ui-button px-3 py-2 rounded-md text-xs flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                showQuestionId
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {showQuestionId ? <Eye size={15} /> : <EyeOff size={15} />}
              <span>{showQuestionId ? "ON" : "OFF"}</span>
            </button>
          </div>

          <div className="p-3.5 bg-error/10 rounded-lg border border-error/30 space-y-2">
            <div className="flex items-center gap-1.5 text-error font-semibold">
              <AlertTriangle size={14} />
              <p className="text-xs sm:text-sm">데이터 초기화</p>
            </div>
            <p className="ui-caption">
              등록된 모든 회차의 문제 풀이 및 정답 이력을 초기화합니다.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onResetAllHistory();
              }}
              className="ui-button w-full flex justify-center items-center gap-1.5 text-xs bg-error hover:opacity-90 text-on-error py-2.5 rounded-md transition-opacity cursor-pointer"
            >
              전체 문제 풀이 이력 초기화
            </button>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={onClose}
            className="ui-button w-full py-2.5 bg-surface-container-low hover:bg-surface-container text-on-surface rounded-md text-xs border border-outline-variant cursor-pointer transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
