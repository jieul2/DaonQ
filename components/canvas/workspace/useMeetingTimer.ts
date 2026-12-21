"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "@/lib/toast";
import { DEFAULT_TIMER_SECONDS, formatTimer } from "./types";

export function useMeetingTimer() {
  const [timerSeconds, setTimerSeconds] = useState(DEFAULT_TIMER_SECONDS);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    if (!isTimerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          toast.info("회의 집중 시간이 종료되었습니다.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isTimerRunning]);

  const toggleTimer = useCallback(() => {
    setIsTimerRunning((prev) => !prev);
  }, []);

  const resetTimer = useCallback(() => {
    setIsTimerRunning(false);
    setTimerSeconds(DEFAULT_TIMER_SECONDS);
  }, []);

  return {
    timerSeconds,
    timerStr: formatTimer(timerSeconds),
    isTimerRunning,
    toggleTimer,
    resetTimer,
  };
}
