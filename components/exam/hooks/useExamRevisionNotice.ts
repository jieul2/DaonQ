"use client";

import { useState, useEffect, useCallback } from "react";
import { QuestionItem } from "@/lib/questionsClient";

interface UseExamRevisionNoticeParams {
  displayQuestions: QuestionItem[];
  sessionStatus: "authenticated" | "loading" | "unauthenticated";
  userEmail?: string | null;
}

/**
 * 출제 문항 중 미확인 수정 내역이 있는 문항을 계정별(DB + 로컬) 1회성으로 감지/확인 처리하는 훅
 */
export function useExamRevisionNotice({
  displayQuestions,
  sessionStatus,
  userEmail,
}: UseExamRevisionNoticeParams) {
  const [revisionNoticeQuestions, setRevisionNoticeQuestions] = useState<QuestionItem[]>([]);
  const [isRevisionNoticeOpen, setIsRevisionNoticeOpen] = useState(false);
  const [dbSeenRevisionKeys, setDbSeenRevisionKeys] = useState<string[] | null>(null);

  const getRevisionStorageKey = useCallback(
    () => `daonq_seen_question_revisions_${userEmail || "guest"}`,
    [userEmail],
  );

  // 로그인 계정의 확인 완료 수정 이력 DB 조회 (다른 PC/브라우저에서도 1회성 유지)
  useEffect(() => {
    if (sessionStatus === "loading") return;
    if (sessionStatus !== "authenticated" || !userEmail) {
      const t = setTimeout(() => setDbSeenRevisionKeys([]), 0);
      return () => clearTimeout(t);
    }

    let ignore = false;
    fetch("/api/questions/revisions/seen", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { seenKeys: [] }))
      .then((data) => {
        if (!ignore) {
          setDbSeenRevisionKeys(Array.isArray(data?.seenKeys) ? data.seenKeys : []);
        }
      })
      .catch(() => {
        if (!ignore) setDbSeenRevisionKeys([]);
      });

    return () => {
      ignore = true;
    };
  }, [sessionStatus, userEmail]);

  useEffect(() => {
    if (
      sessionStatus === "loading" ||
      dbSeenRevisionKeys === null ||
      displayQuestions.length === 0 ||
      isRevisionNoticeOpen
    ) {
      return;
    }

    const timer = setTimeout(() => {
      try {
        const rawSeen = localStorage.getItem(getRevisionStorageKey());
        const parsedSeen = rawSeen ? JSON.parse(rawSeen) : [];
        const seenSet = new Set<string>([
          ...(Array.isArray(parsedSeen) ? parsedSeen : []),
          ...dbSeenRevisionKeys,
        ]);

        const unseenRevised = displayQuestions.filter((q) => {
          if (!q.latestRevision) return false;
          const hasText = Boolean(
            q.latestRevision.summary?.trim() || q.latestRevision.reason?.trim(),
          );
          if (!hasText || !q.latestRevision.updatedAt) return false;
          const fp = `${q._id}::${new Date(q.latestRevision.updatedAt).toISOString()}`;
          return !seenSet.has(fp);
        });

        if (unseenRevised.length > 0) {
          setRevisionNoticeQuestions(unseenRevised);
          setIsRevisionNoticeOpen(true);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [
    displayQuestions,
    sessionStatus,
    dbSeenRevisionKeys,
    getRevisionStorageKey,
    isRevisionNoticeOpen,
  ]);

  const handleConfirmRevisionNotice = useCallback(() => {
    const newlyConfirmedKeys = revisionNoticeQuestions
      .filter((q) => q.latestRevision?.updatedAt)
      .map((q) => `${q._id}::${new Date(q.latestRevision!.updatedAt).toISOString()}`);

    try {
      const storageKey = getRevisionStorageKey();
      const rawSeen = localStorage.getItem(storageKey);
      const parsedSeen = rawSeen ? JSON.parse(rawSeen) : [];
      const seenSet = new Set<string>([
        ...(Array.isArray(parsedSeen) ? parsedSeen : []),
        ...newlyConfirmedKeys,
      ]);
      localStorage.setItem(storageKey, JSON.stringify(Array.from(seenSet)));
    } catch {
      // ignore
    }

    if (newlyConfirmedKeys.length > 0) {
      setDbSeenRevisionKeys((prev) =>
        Array.from(new Set([...(prev || []), ...newlyConfirmedKeys])),
      );
      if (sessionStatus === "authenticated" && userEmail) {
        fetch("/api/questions/revisions/seen", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ keys: newlyConfirmedKeys }),
        }).catch(() => {});
      }
    }

    setIsRevisionNoticeOpen(false);
    setRevisionNoticeQuestions([]);
  }, [revisionNoticeQuestions, getRevisionStorageKey, sessionStatus, userEmail]);

  return {
    revisionNoticeQuestions,
    isRevisionNoticeOpen,
    handleConfirmRevisionNotice,
  };
}
