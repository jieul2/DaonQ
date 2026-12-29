"use client";

import { useMemo } from "react";
import { Award, CalendarCheck, Check } from "lucide-react";
import type { FinanceTransaction } from "./types";

interface Props {
  transactions: FinanceTransaction[];
  monthKey: string;
}

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

const MILESTONES = [
  { days: 3, label: "3일 달성", desc: "무지출 기록 시작" },
  { days: 7, label: "7일 달성", desc: "한 주 지출 관리" },
  { days: 14, label: "14일 달성", desc: "보름 지출 방어" },
];

export function FinanceChallengeTab({ transactions, monthKey }: Props) {
  const [year, month] = useMemo(() => {
    const parts = monthKey.split("-").map(Number);
    return [parts[0] || 2026, parts[1] || 1];
  }, [monthKey]);

  const { noSpendDays, expenseDaySet, totalExpenseDays, totalDaysInMonth, elapsedDays, firstWeekday } =
    useMemo(() => {
      const lastDay = new Date(year, month, 0).getDate();
      const firstDow = new Date(year, month - 1, 1).getDay();
      const expSet = new Set<number>();

      transactions.forEach((tx) => {
        if (tx.type === "expense" && tx.amount > 0) {
          const d = parseInt(tx.date.slice(8, 10), 10);
          if (!Number.isNaN(d)) expSet.add(d);
        }
      });

      const today = new Date();
      const isCurrentMonth = today.getFullYear() === year && today.getMonth() + 1 === month;
      const maxDay = isCurrentMonth ? today.getDate() : lastDay;

      let noSpend = 0;
      for (let day = 1; day <= maxDay; day++) {
        if (!expSet.has(day)) noSpend++;
      }

      return {
        noSpendDays: noSpend,
        expenseDaySet: expSet,
        totalExpenseDays: expSet.size,
        totalDaysInMonth: lastDay,
        elapsedDays: maxDay,
        firstWeekday: firstDow,
      };
    }, [transactions, year, month]);

  const successRate = elapsedDays > 0 ? Math.round((noSpendDays / elapsedDays) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* 단일 요약 스트립 */}
      <section className="grid grid-cols-3 border border-outline-variant rounded-lg bg-surface-container-lowest divide-x divide-outline-variant">
        <div className="p-4 space-y-1">
          <div className="text-xs text-on-surface-variant">무지출 일수</div>
          <div className="text-xl font-bold tabular-nums text-on-surface">
            {noSpendDays}
            <span className="text-xs font-normal text-on-surface-variant ml-1">일</span>
          </div>
          <div className="text-[11px] text-on-surface-variant tabular-nums">
            기준 {elapsedDays}일 중
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="text-xs text-on-surface-variant">지출 발생일</div>
          <div className="text-xl font-bold tabular-nums text-on-surface">
            {totalExpenseDays}
            <span className="text-xs font-normal text-on-surface-variant ml-1">일</span>
          </div>
          <div className="text-[11px] text-on-surface-variant tabular-nums">
            전체 {totalDaysInMonth}일 중
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="text-xs text-on-surface-variant">달성률</div>
          <div className="text-xl font-bold tabular-nums text-primary">{successRate}%</div>
          <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden mt-1.5">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-300"
              style={{ width: `${successRate}%` }}
            />
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* 좌측: 월간 무지출 달력 기록 */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
            <h2 className="ui-section-title flex items-center gap-1.5">
              <CalendarCheck size={16} className="text-primary" />
              <span>{month}월 일별 기록</span>
            </h2>
            <div className="flex items-center gap-3 text-[11px] text-on-surface-variant">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-primary-container border border-primary/30" />
                무지출
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-surface-container-low border border-outline-variant" />
                지출
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-on-surface-variant font-medium">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`empty-${i}`} className="h-10" />
            ))}
            {Array.from({ length: totalDaysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const isFuture = day > elapsedDays;
              const hasExpense = expenseDaySet.has(day);
              return (
                <div
                  key={day}
                  className={`h-10 rounded-md border flex flex-col items-center justify-center tabular-nums text-xs ${
                    isFuture
                      ? "border-outline-variant/40 text-on-surface-variant/40 bg-transparent"
                      : hasExpense
                      ? "border-outline-variant bg-surface-container-low text-on-surface-variant"
                      : "border-primary/30 bg-primary-container/60 text-on-primary-container font-semibold"
                  }`}
                >
                  <span>{day}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 우측: 목표 달성 체크리스트 */}
        <div className="lg:col-span-5 space-y-3">
          <div className="pb-2 border-b border-outline-variant">
            <h2 className="ui-section-title flex items-center gap-1.5">
              <Award size={16} className="text-primary" />
              <span>단계별 목표</span>
            </h2>
          </div>

          <ul className="divide-y divide-outline-variant/70">
            {MILESTONES.map((m) => {
              const done = noSpendDays >= m.days;
              return (
                <li key={m.days} className="py-3 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className={`text-sm font-semibold ${done ? "text-on-surface" : "text-on-surface-variant"}`}>
                      {m.label}
                    </div>
                    <div className="text-xs text-on-surface-variant">{m.desc}</div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium shrink-0 ${
                      done
                        ? "bg-primary-container text-on-primary-container"
                        : "bg-surface-container-low text-on-surface-variant tabular-nums"
                    }`}
                  >
                    {done ? (
                      <>
                        <Check size={12} />
                        달성
                      </>
                    ) : (
                      `${Math.max(0, m.days - noSpendDays)}일 남음`
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
