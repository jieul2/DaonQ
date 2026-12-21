"use client";

import { useState, useEffect, useCallback, type MouseEvent as ReactMouseEvent } from "react";
import { invalidateQuestionsCache } from "@/lib/questionsClient";
import { alertModal } from "@/lib/alert";
import type { QuestionItem, SubjectInfo, TransferMode, ViewMode } from "./types";

export function useAdminQuestions() {
  const [savedQuestions, setSavedQuestions] = useState<QuestionItem[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const [filterSubject, setFilterSubject] = useState("All");
  const [filterExamType, setFilterExamType] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState("default");

  const [subjectsList, setSubjectsList] = useState<SubjectInfo[]>([]);
  const [examTypesList, setExamTypesList] = useState<string[]>(["All"]);
  const [examTypeStatsList, setExamTypeStatsList] = useState<SubjectInfo[]>([]);
  const [isTogglingSubject, setIsTogglingSubject] = useState<string | null>(null);

  const [transferMode, setTransferMode] = useState<TransferMode>("subject");
  const [selectedInactiveItems, setSelectedInactiveItems] = useState<string[]>([]);
  const [selectedActiveItems, setSelectedActiveItems] = useState<string[]>([]);
  const [inactiveSearch, setInactiveSearch] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [isTransferListExpanded, setIsTransferListExpanded] = useState(false);

  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("adminQuestionViewMode");
      if (saved === "list" || saved === "card") return saved;
    }
    return "card";
  });

  const [showQuestionId, setShowQuestionId] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAIModalOpen, setIsAIModalOpen] = useState(false);
  const [showCardActiveButtons, setShowCardActiveButtons] = useState(() => {
    if (typeof window !== "undefined") {
      const savedCardToggle = localStorage.getItem("showCardActiveButtons");
      if (savedCardToggle !== null) return savedCardToggle === "true";
    }
    return true;
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState<QuestionItem | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleChangeViewMode = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    if (typeof window !== "undefined") {
      localStorage.setItem("adminQuestionViewMode", mode);
    }
  }, []);

  const handleToggleShowCardButtons = useCallback(() => {
    setShowCardActiveButtons((prev) => {
      const nextVal = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("showCardActiveButtons", String(nextVal));
      }
      return nextVal;
    });
  }, []);

  const fetchQuestions = useCallback(() => {
    setRefreshKey((k) => k + 1);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let ignore = false;
    async function loadData() {
      setIsLoading(true);
      try {
        invalidateQuestionsCache();
        const params = new URLSearchParams({
          page: String(currentPage),
          limit: String(pageSize),
          subject: filterSubject,
          examType: filterExamType,
          search: debouncedSearch,
          sortBy,
        });

        const res = await fetch(`/api/questions?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          if (!ignore) {
            setSavedQuestions(data.questions || []);
            setTotalCount(data.total || 0);
            setTotalPages(data.totalPages || 1);
            if (Array.isArray(data.subjects)) {
              setSubjectsList(data.subjects);
            }
            if (Array.isArray(data.examTypes)) {
              setExamTypesList(["All", ...data.examTypes]);
            }
            if (Array.isArray(data.examTypeStats)) {
              setExamTypeStatsList(data.examTypeStats);
            }
          }
        }
      } catch {
        console.error("Failed to fetch questions");
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }

    loadData();
    return () => {
      ignore = true;
    };
  }, [currentPage, pageSize, filterSubject, filterExamType, debouncedSearch, sortBy, refreshKey]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isModalOpen) setIsModalOpen(false);
        if (isSettingsOpen) setIsSettingsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isModalOpen, isSettingsOpen]);

  const handleTransferModeChange = useCallback((mode: TransferMode) => {
    setTransferMode(mode);
    setSelectedInactiveItems([]);
    setSelectedActiveItems([]);
  }, []);

  const handleTransferItems = useCallback(
    async (targetNames: string[], nextState: boolean) => {
      if (targetNames.length === 0) return;
      const modeLabel = transferMode === "subject" ? "과목" : "회차";

      setIsTogglingSubject(targetNames.join(","));
      try {
        const body =
          transferMode === "subject"
            ? { targetSubjects: targetNames, isActive: nextState }
            : { targetExamTypes: targetNames, isActive: nextState };

        const res = await fetch("/api/questions", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (res.ok) {
          if (nextState) {
            setSelectedInactiveItems((prev) => prev.filter((id) => !targetNames.includes(id)));
          } else {
            setSelectedActiveItems((prev) => prev.filter((id) => !targetNames.includes(id)));
          }
          invalidateQuestionsCache();
          fetchQuestions();
        } else {
          alertModal.error(`${modeLabel} 상태 변경에 실패했습니다.`);
        }
      } catch {
        alertModal.error("서버 통신 중 오류가 발생했습니다.");
      } finally {
        setIsTogglingSubject(null);
      }
    },
    [transferMode, fetchQuestions],
  );

  const handleTransferAll = useCallback(
    async (nextState: boolean) => {
      const modeLabel = transferMode === "subject" ? "모든 과목" : "모든 회차";
      const actionLabel = nextState ? "전체 출제 활성화" : "전체 비활성화";

      if (!(await alertModal.confirm(`${modeLabel}을 ${actionLabel}하시겠습니까?`, "일괄 상태 변경"))) {
        return;
      }

      setIsTogglingSubject("All");
      try {
        const body =
          transferMode === "subject"
            ? { targetSubject: "All", isActive: nextState }
            : { targetExamType: "All", isActive: nextState };

        const res = await fetch("/api/questions", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });

        if (res.ok) {
          setSelectedInactiveItems([]);
          setSelectedActiveItems([]);
          invalidateQuestionsCache();
          fetchQuestions();
        } else {
          alertModal.error("일괄 변경에 실패했습니다.");
        }
      } catch {
        alertModal.error("서버 통신 중 오류가 발생했습니다.");
      } finally {
        setIsTogglingSubject(null);
      }
    },
    [transferMode, fetchQuestions],
  );

  const handleDeleteGroup = useCallback(
    async (itemName: string, itemTotalCount: number) => {
      const modeLabel = transferMode === "subject" ? "과목" : "회차";
      const paramKey = transferMode === "subject" ? "deleteSubject" : "deleteExamType";

      const confirmed = await alertModal.confirm({
        title: "데이터 삭제 확인",
        message: `'${itemName}' ${modeLabel}에 속한 문제 (${itemTotalCount}개)를 데이터베이스에서 삭제하시겠습니까?\n\n※ 삭제된 데이터는 복구할 수 없습니다.`,
        confirmText: "삭제",
        cancelText: "취소",
        isDestructive: true,
      });

      if (!confirmed) return;

      try {
        const res = await fetch(`/api/questions?${paramKey}=${encodeURIComponent(itemName)}`, {
          method: "DELETE",
        });

        if (res.ok) {
          const data = await res.json();
          alertModal.success(data.message || `${modeLabel}의 모든 문제가 삭제되었습니다.`);
          setSelectedInactiveItems((prev) => prev.filter((id) => id !== itemName));
          setSelectedActiveItems((prev) => prev.filter((id) => id !== itemName));
          invalidateQuestionsCache();
          fetchQuestions();
        } else {
          alertModal.error("삭제 처리에 실패했습니다.");
        }
      } catch {
        alertModal.error("서버 통신 중 오류가 발생했습니다.");
      }
    },
    [transferMode, fetchQuestions],
  );

  const handleDeleteSelected = useCallback(
    async (fromSide: "inactive" | "active") => {
      const targets = fromSide === "inactive" ? selectedInactiveItems : selectedActiveItems;
      if (targets.length === 0) return;
      const modeLabel = transferMode === "subject" ? "과목" : "회차";
      const paramKey = transferMode === "subject" ? "deleteSubject" : "deleteExamType";

      const confirmed = await alertModal.confirm({
        title: "선택 항목 삭제 확인",
        message: `선택한 ${targets.length}개의 ${modeLabel} (${targets.join(
          ", ",
        )})에 포함된 모든 문제를 삭제하시겠습니까?\n\n※ 삭제된 데이터는 복구할 수 없습니다.`,
        confirmText: "일괄 삭제",
        cancelText: "취소",
        isDestructive: true,
      });

      if (!confirmed) return;

      try {
        for (const name of targets) {
          await fetch(`/api/questions?${paramKey}=${encodeURIComponent(name)}`, {
            method: "DELETE",
          });
        }
        alertModal.success(`선택한 ${targets.length}개 ${modeLabel}의 모든 문제가 삭제되었습니다.`);
        setSelectedInactiveItems([]);
        setSelectedActiveItems([]);
        invalidateQuestionsCache();
        fetchQuestions();
      } catch {
        alertModal.error("삭제 중 오류가 발생했습니다.");
      }
    },
    [selectedInactiveItems, selectedActiveItems, transferMode, fetchQuestions],
  );

  const handleToggleCardActive = useCallback(
    async (e: ReactMouseEvent, q: QuestionItem) => {
      e.stopPropagation();
      const nextState = q.isActive === false ? true : false;
      try {
        const res = await fetch("/api/questions", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ _id: q._id, isActive: nextState }),
        });
        if (res.ok) {
          invalidateQuestionsCache();
          fetchQuestions();
        } else {
          alertModal.error("상태 변경에 실패했습니다.");
        }
      } catch {
        alertModal.error("서버 통신 중 오류가 발생했습니다.");
      }
    },
    [fetchQuestions],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const confirmed = await alertModal.confirm({
        title: "문제 삭제 확인",
        message: "정말로 이 문제를 삭제하시겠습니까?\n\n※ 삭제된 문제는 복구할 수 없습니다.",
        confirmText: "삭제",
        cancelText: "취소",
        isDestructive: true,
      });
      if (!confirmed) return;

      try {
        const res = await fetch(`/api/questions?id=${id}`, { method: "DELETE" });
        if (res.ok) {
          alertModal.success("문제가 성공적으로 삭제되었습니다.");
          invalidateQuestionsCache();
          fetchQuestions();
        } else {
          alertModal.error("삭제에 실패했습니다.");
        }
      } catch {
        alertModal.error("서버 통신 중 오류가 발생했습니다.");
      }
    },
    [fetchQuestions],
  );

  const handleResetHistory = useCallback(
    async (id: string) => {
      const confirmed = await alertModal.confirm({
        title: "풀이 기록 초기화",
        message: "이 문제의 풀이 기록을 완전히 초기화하시겠습니까?",
        confirmText: "초기화",
        cancelText: "취소",
        isDestructive: true,
      });
      if (!confirmed) return;

      try {
        const res = await fetch("/api/questions", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ _id: id, history: [] }),
        });
        if (res.ok) {
          alertModal.success("풀이 기록이 초기화되었습니다.");
          invalidateQuestionsCache();
          fetchQuestions();
        } else {
          alertModal.error("기록 초기화에 실패했습니다.");
        }
      } catch {
        alertModal.error("서버 오류가 발생했습니다.");
      }
    },
    [fetchQuestions],
  );

  const handleResetAllHistory = useCallback(async () => {
    const confirmed = await alertModal.confirm({
      title: "전체 풀이 이력 초기화",
      message: "모든 문제의 풀이 및 정답 이력이 영구적으로 초기화됩니다. 계속 진행하시겠습니까?",
      confirmText: "전체 초기화",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!confirmed) return;

    try {
      const res = await fetch("/api/questions?resetAll=true", { method: "DELETE" });
      if (res.ok) {
        alertModal.success("모든 문제의 풀이 기록이 초기화되었습니다.");
        invalidateQuestionsCache();
        fetchQuestions();
      } else {
        alertModal.error("전체 초기화에 실패했습니다.");
      }
    } catch {
      alertModal.error("서버 오류가 발생했습니다.");
    }
  }, [fetchQuestions]);

  const openAddModal = useCallback(() => {
    setSelectedQuestion(null);
    setIsModalOpen(true);
  }, []);

  const openEditModal = useCallback((q: QuestionItem) => {
    setSelectedQuestion(q);
    setIsModalOpen(true);
  }, []);

  return {
    savedQuestions,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    totalCount,
    totalPages,
    isLoading,
    filterSubject,
    setFilterSubject,
    filterExamType,
    setFilterExamType,
    searchQuery,
    setSearchQuery,
    sortBy,
    setSortBy,
    subjectsList,
    examTypesList,
    examTypeStatsList,
    isTogglingSubject,
    transferMode,
    handleTransferModeChange,
    selectedInactiveItems,
    setSelectedInactiveItems,
    selectedActiveItems,
    setSelectedActiveItems,
    inactiveSearch,
    setInactiveSearch,
    activeSearch,
    setActiveSearch,
    isTransferListExpanded,
    setIsTransferListExpanded,
    viewMode,
    handleChangeViewMode,
    showQuestionId,
    setShowQuestionId,
    isSettingsOpen,
    setIsSettingsOpen,
    isAIModalOpen,
    setIsAIModalOpen,
    showCardActiveButtons,
    handleToggleShowCardButtons,
    isModalOpen,
    setIsModalOpen,
    selectedQuestion,
    fetchQuestions,
    handleTransferItems,
    handleTransferAll,
    handleDeleteGroup,
    handleDeleteSelected,
    handleToggleCardActive,
    handleDelete,
    handleResetHistory,
    handleResetAllHistory,
    openAddModal,
    openEditModal,
  };
}
