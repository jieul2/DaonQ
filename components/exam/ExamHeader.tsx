"use client";

import {
  Trophy,
  RefreshCw,
  Settings2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
} from "lucide-react";
import { ExamCountMode } from "./types";

interface ExamHeaderProps {
  paramSubject: string;
  paramExamType: string;
  accuracy: number;
  isSidePanelOpen: boolean;
  onToggleSidePanel: () => void;
  onOpenQuickNav: () => void;
  isSettingOpen: boolean;
  onToggleSetting: () => void;
  pendingCountMode: ExamCountMode;
  onChangeCountMode: (mode: ExamCountMode) => void;
  pendingUnsolved: boolean;
  onChangeUnsolved: (checked: boolean) => void;
  pendingSequential: boolean;
  onChangeSequential: (checked: boolean) => void;
  onApplyNewSet: () => void;
  hasSettingsChanged: boolean;
}

export function ExamHeader({
  paramSubject,
  paramExamType,
  accuracy,
  isSidePanelOpen,
  onToggleSidePanel,
  onOpenQuickNav,
  isSettingOpen,
  onToggleSetting,
  pendingCountMode,
  onChangeCountMode,
  pendingUnsolved,
  onChangeUnsolved,
  pendingSequential,
  onChangeSequential,
  onApplyNewSet,
  hasSettingsChanged,
}: ExamHeaderProps) {
  return (
    <div className="pb-3 border-b border-outline-variant space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-on-surface truncate">
          <span className="text-xl sm:text-2xl font-bold text-on-surface tracking-tight mr-1">
            기출 풀이
          </span>
          <span className="px-2.5 py-0.5 bg-surface-container rounded-full font-medium text-xs text-on-surface">
            {paramSubject}
          </span>
          <span className="px-2.5 py-0.5 bg-secondary/10 rounded-full font-medium text-xs text-secondary">
            {paramExamType}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* 화면이 클 때(xl 이상): 우측 사이드 패널 열기/닫기 토글 버튼 */}
          <button
            type="button"
            onClick={onToggleSidePanel}
            className={`hidden xl:flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md border font-medium transition-colors cursor-pointer ${
              isSidePanelOpen
                ? "bg-primary text-on-primary border-primary shadow-xs font-semibold"
                : "bg-surface-container-low text-on-surface hover:bg-surface-container border-outline-variant"
            }`}
            title="실시간 현황 & 바로가기 패널 열기/닫기"
          >
            <Trophy size={13} />
            <span>정답률 {accuracy}%</span>
            {isSidePanelOpen ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
          </button>

          {/* 화면이 줄어들었을 때(xl 미만): 문제번호 바로가기 팝업 버튼 */}
          <button
            type="button"
            onClick={onOpenQuickNav}
            className="xl:hidden flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md border border-primary/40 bg-primary/10 text-primary font-bold transition-colors cursor-pointer hover:bg-primary/20 shadow-xs"
            title="문제 번호 바로가기 및 실시간 정답률 확인"
          >
            <ListOrdered size={13} />
            <span>문제 번호</span>
            <span className="px-1.5 py-0.5 rounded-sm bg-primary text-on-primary text-[11px] tabular-nums leading-none">
              {accuracy}%
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSetting}
            className="lg:hidden flex items-center gap-1.5 text-xs bg-surface-container-low px-3 py-1.5 rounded-md border border-outline-variant text-on-surface shrink-0 cursor-pointer"
          >
            <Settings2 size={13} /> 설정변경
          </button>
        </div>
      </div>

      {/* 세부 필터 및 다시 뽑기 툴바 */}
      <div
        className={`flex-wrap lg:flex-row gap-2.5 items-center w-full pt-1.5 ${
          isSettingOpen ? "flex" : "hidden lg:flex"
        }`}
      >
        <select
          value={pendingCountMode}
          onChange={(e) => onChangeCountMode(e.target.value as ExamCountMode)}
          className="bg-surface-container-low border border-outline-variant rounded-md px-3 py-1.5 text-xs sm:text-sm text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary cursor-pointer font-medium"
        >
          <option value="10">10문제</option>
          <option value="20">20문제</option>
          <option value="30">30문제</option>
          <option value="all">전체 문제</option>
        </select>

        <label
          className="flex items-center gap-2 cursor-pointer bg-surface-container-low border border-outline-variant px-3 py-1.5 rounded-md text-xs sm:text-sm text-on-surface select-none font-medium"
          title="아직 한 번도 풀지 않은 문제만 필터링합니다"
        >
          <input
            type="checkbox"
            checked={pendingUnsolved}
            onChange={(e) => onChangeUnsolved(e.target.checked)}
            className="accent-primary w-3.5 h-3.5 cursor-pointer"
          />
          <span>안 푼 문제만 보기</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer bg-surface-container-low border border-outline-variant px-3 py-1.5 rounded-md text-xs sm:text-sm text-on-surface select-none font-medium">
          <input
            type="checkbox"
            checked={pendingSequential}
            onChange={(e) => onChangeSequential(e.target.checked)}
            className="accent-primary w-3.5 h-3.5 cursor-pointer"
          />
          <span>순차적 보기 (번호순)</span>
        </label>

        <button
          type="button"
          onClick={onApplyNewSet}
          className="w-full sm:w-auto sm:ml-auto justify-center flex items-center gap-1.5 bg-primary hover:opacity-90 text-on-primary font-medium rounded-md px-3.5 py-1.5 text-xs sm:text-sm transition-[color,background-color,border-color,opacity,transform] cursor-pointer"
        >
          <RefreshCw size={13} /> <span>새로 뽑기</span>
        </button>
      </div>

      {hasSettingsChanged && (
        <div className="flex items-center gap-2 bg-primary/10 border border-primary/30 text-primary px-3 py-1.5 rounded-xl text-xs">
          <AlertCircle size={14} className="shrink-0" />
          <span>
            설정이 변경되었습니다. 적용하려면 <strong>[새로 뽑기]</strong> 버튼을 눌러주세요.
          </span>
        </div>
      )}
    </div>
  );
}
