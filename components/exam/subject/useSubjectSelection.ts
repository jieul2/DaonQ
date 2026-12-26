"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { getQuestions, invalidateQuestionsCache, QuestionItem } from "@/lib/questionsClient";
import { alertModal } from "@/lib/alert";
import type { ExamTypeSummary, SubjectSummary } from "./types";
import type {
  UserQuestionAccessRequest,
  UserQuestionGrant,
} from "./ExamAccessRequestPanel";

export function useSubjectSelection() {
  const router = useRouter();
  const { data: session } = useSession();
  const userEmail = session?.user?.email || "";
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [selectedExamTypes, setSelectedExamTypes] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [myGrant, setMyGrant] = useState<UserQuestionGrant | null>(null);
  const [accessRequests, setAccessRequests] = useState<UserQuestionAccessRequest[]>([]);

  const reloadAccess = useCallback(async () => {
    try {
      invalidateQuestionsCache();
      const [accessRes, data] = await Promise.all([
        fetch("/api/questions/access", { cache: "no-store" }),
        getQuestions(true),
      ]);
      if (accessRes.ok) {
        const accessData = await accessRes.json();
        setIsAdmin(Boolean(accessData.isAdmin));
        setMyGrant(accessData.grant || null);
        setAccessRequests(Array.isArray(accessData.requests) ? accessData.requests : []);
      }
      setQuestions(data);
    } catch (e) {
      console.error(e);
    }
  }, []);

  // 네비게이션 메뉴 클릭 또는 외부 초기화 이벤트 수신 시 선택 상태 초기화
  useEffect(() => {
    const handleReset = () => {
      setSelectedSubjects([]);
      setSelectedExamTypes([]);
    };
    window.addEventListener("daonq:reset-exam-selection", handleReset);
    return () => {
      window.removeEventListener("daonq:reset-exam-selection", handleReset);
    };
  }, []);

  // 계정별 권한 정보 및 허용된 기출문제 로드
  useEffect(() => {
    let ignore = false;
    async function fetchQuestions() {
      setIsLoading(true);
      try {
        invalidateQuestionsCache();
        const [accessRes, data] = await Promise.all([
          fetch("/api/questions/access", { cache: "no-store" }),
          getQuestions(true),
        ]);
        if (!ignore) {
          if (accessRes.ok) {
            const accessData = await accessRes.json();
            setIsAdmin(Boolean(accessData.isAdmin));
            setMyGrant(accessData.grant || null);
            setAccessRequests(Array.isArray(accessData.requests) ? accessData.requests : []);
          }
          setQuestions(data);
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (!ignore) {
          setIsLoading(false);
        }
      }
    }
    fetchQuestions();
    return () => {
      ignore = true;
    };
  }, [userEmail]);

  // 1. 활성화된(isActive !== false) 전체 문제 목록
  const activeQuestions = useMemo(() => {
    return questions.filter((q) => q.isActive !== false && q.subject);
  }, [questions]);

  // 2. 전체 과목 목록 및 통계 (가나다 순 정렬)
  const subjectSummaries = useMemo<SubjectSummary[]>(() => {
    const bySubject = new Map<string, { questionCount: number; examTypes: Set<string> }>();
    for (const q of activeQuestions) {
      let entry = bySubject.get(q.subject);
      if (!entry) {
        entry = { questionCount: 0, examTypes: new Set<string>() };
        bySubject.set(q.subject, entry);
      }
      entry.questionCount += 1;
      if (q.examType) entry.examTypes.add(q.examType);
    }

    return Array.from(bySubject.keys())
      .sort()
      .map((subject) => {
        const entry = bySubject.get(subject)!;
        return {
          subject,
          questionCount: entry.questionCount,
          examCount: entry.examTypes.size,
        };
      });
  }, [activeQuestions]);

  const subjects = useMemo(
    () => subjectSummaries.map((item) => item.subject),
    [subjectSummaries]
  );

  // 3. 선택된 과목들에 속하는 활성 문제들
  const questionsForSelectedSubjects = useMemo(() => {
    if (selectedSubjects.length === 0) return [];
    const selectedSet = new Set(selectedSubjects);
    return activeQuestions.filter((q) => selectedSet.has(q.subject));
  }, [activeQuestions, selectedSubjects]);

  // 4. 선택된 과목들에 존재하는 회차 목록 및 통계 (최신순 내림차순 정렬)
  const examTypeSummaries = useMemo<ExamTypeSummary[]>(() => {
    const byExamType = new Map<string, { questionCount: number; subjects: Set<string> }>();
    for (const q of questionsForSelectedSubjects) {
      if (!q.examType) continue;
      let entry = byExamType.get(q.examType);
      if (!entry) {
        entry = { questionCount: 0, subjects: new Set<string>() };
        byExamType.set(q.examType, entry);
      }
      entry.questionCount += 1;
      entry.subjects.add(q.subject);
    }

    return Array.from(byExamType.keys())
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true, sensitivity: "base" }))
      .map((examType) => {
        const entry = byExamType.get(examType)!;
        return {
          examType,
          questionCount: entry.questionCount,
          coveredSubjects: Array.from(entry.subjects),
        };
      });
  }, [questionsForSelectedSubjects]);

  const availableExamTypes = useMemo(
    () => examTypeSummaries.map((item) => item.examType),
    [examTypeSummaries]
  );

  // 5. 유효한 선택 회차 (렌더 단계 계산으로 cascading render 방지)
  const effectiveSelectedExamTypes = useMemo(() => {
    return selectedExamTypes.filter((et) => availableExamTypes.includes(et));
  }, [selectedExamTypes, availableExamTypes]);

  // 6. 최종적으로 선택된 과목 및 회차에 해당하는 총 문제 목록
  const finalSelectedQuestions = useMemo(() => {
    if (selectedSubjects.length === 0 || effectiveSelectedExamTypes.length === 0) return [];
    const examTypeSet = new Set(effectiveSelectedExamTypes);
    return questionsForSelectedSubjects.filter((q) => examTypeSet.has(q.examType));
  }, [selectedSubjects.length, questionsForSelectedSubjects, effectiveSelectedExamTypes]);

  const isAllSubjectsSelected =
    selectedSubjects.length === subjects.length && subjects.length > 0;
  const isAllExamTypesSelected =
    effectiveSelectedExamTypes.length === availableExamTypes.length &&
    availableExamTypes.length > 0;

  const handleToggleSubject = useCallback((sub: string) => {
    setSelectedSubjects((prev) =>
      prev.includes(sub) ? prev.filter((s) => s !== sub) : [...prev, sub]
    );
  }, []);

  const handleToggleAllSubjects = useCallback(() => {
    if (isAllSubjectsSelected) {
      setSelectedSubjects([]);
      setSelectedExamTypes([]);
    } else {
      setSelectedSubjects([...subjects]);
    }
  }, [isAllSubjectsSelected, subjects]);

  const handleSelectAllSubjects = useCallback(() => {
    setSelectedSubjects([...subjects]);
  }, [subjects]);

  const handleToggleExamType = useCallback((exam: string) => {
    setSelectedExamTypes((prev) =>
      prev.includes(exam) ? prev.filter((e) => e !== exam) : [...prev, exam]
    );
  }, []);

  const handleToggleAllExamTypes = useCallback(() => {
    if (isAllExamTypesSelected) {
      setSelectedExamTypes([]);
    } else {
      setSelectedExamTypes([...availableExamTypes]);
    }
  }, [isAllExamTypesSelected, availableExamTypes]);

  const handleResetAll = useCallback(() => {
    setSelectedSubjects([]);
    setSelectedExamTypes([]);
  }, []);

  const handleResetExamTypes = useCallback(() => {
    setSelectedExamTypes([]);
  }, []);

  const handleStartExam = useCallback(() => {
    if (isLoading) return;
    if (selectedSubjects.length === 0) {
      alertModal.warning("최소 한 개 이상의 과목을 선택해주세요.");
      return;
    }
    if (effectiveSelectedExamTypes.length === 0) {
      alertModal.warning("최소 한 개 이상의 기출 회차를 선택해주세요.");
      return;
    }

    const isAllSubjects = selectedSubjects.length === subjects.length && subjects.length > 0;
    const isAllExams =
      effectiveSelectedExamTypes.length === availableExamTypes.length &&
      availableExamTypes.length > 0;

    const subjectQuery = isAllSubjects ? "All" : selectedSubjects.join(",");
    const examTypeQuery = isAllExams ? "All" : effectiveSelectedExamTypes.join(",");

    router.push(
      `/exam?subject=${encodeURIComponent(subjectQuery)}&examType=${encodeURIComponent(examTypeQuery)}`
    );
  }, [isLoading, selectedSubjects, effectiveSelectedExamTypes, subjects.length, availableExamTypes.length, router]);

  return {
    isLoading,
    isAdmin,
    myGrant,
    accessRequests,
    reloadAccess,
    subjects,
    subjectSummaries,
    selectedSubjects,
    availableExamTypes,
    examTypeSummaries,
    effectiveSelectedExamTypes,
    finalQuestionCount: finalSelectedQuestions.length,
    isAllSubjectsSelected,
    isAllExamTypesSelected,
    handleToggleSubject,
    handleToggleAllSubjects,
    handleSelectAllSubjects,
    handleToggleExamType,
    handleToggleAllExamTypes,
    handleResetAll,
    handleResetExamTypes,
    handleStartExam,
  };
}
