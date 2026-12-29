"use client";

import React, { useMemo } from "react";
import { AlertTriangle } from "lucide-react";
import { FinanceTransaction, MonthBudget } from "./types";

interface Props {
  transactions: FinanceTransaction[];
  budget: MonthBudget | null;
  currentMonthKey: string;
  onOpenBudgetModal: () => void;
  onSelectCategoryFilter: (cat: string) => void;
}

const CATEGORY_BAR_COLORS = [
  "bg-primary",
  "bg-slate-500",
  "bg-amber-600/80 dark:bg-amber-500/80",
  "bg-emerald-600/80 dark:bg-emerald-500/80",
  "bg-rose-500/80",
  "bg-slate-400",
];

export function FinanceOverviewTab({
  transactions,
  budget,
  currentMonthKey: _currentMonthKey,
  onOpenBudgetModal,
  onSelectCategoryFilter,
}: Props) {
  void _currentMonthKey;

  const stats = useMemo(() => {
    let income = 0;
    let expense = 0;
    let fixedExpense = 0;
    let variableExpense = 0;
    let incomeCount = 0;
    const catMap: Record<string, number> = {};

    transactions.forEach((tx) => {
      if (tx.type === "income") {
        income += tx.amount;
        incomeCount += 1;
      } else if (tx.type === "expense") {
        expense += tx.amount;
        if (tx.isRecurring || tx.isFixed) fixedExpense += tx.amount;
        else variableExpense += tx.amount;
        catMap[tx.category] = (catMap[tx.category] || 0) + tx.amount;
      }
    });

    const net = income - expense;
    const catList = Object.entries(catMap)
      .map(([name, total]) => ({
        name,
        total,
        ratio: expense > 0 ? Math.round((total / expense) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return { income, expense, fixedExpense, variableExpense, incomeCount, net, catList };
  }, [transactions]);

  const totalBudget = budget?.totalBudget || 0;
  const budgetRatio = totalBudget > 0 ? Math.round((stats.expense / totalBudget) * 100) : 0;
  const isOverBudget = totalBudget > 0 && stats.expense > totalBudget;
  const overAmount = isOverBudget ? stats.expense - totalBudget : 0;
  const remainBudget = totalBudget > 0 && !isOverBudget ? totalBudget - stats.expense : 0;

  const today = new Date();
  const lastDayOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const remainingDays = Math.max(1, lastDayOfMonth - today.getDate() + 1);
  const dailyRecommended = remainBudget > 0 ? Math.round(remainBudget / remainingDays) : 0;
  const fixedRatio = stats.expense > 0 ? Math.round((stats.fixedExpense / stats.expense) * 100) : 0;

  return (
    <div className="w-full space-y-8">
      {/* 1. 단일 요약 스트립 (중첩 카드 대신 구분선으로 정리) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-outline-variant rounded-lg bg-surface-container-lowest divide-y lg:divide-y-0 lg:divide-x divide-outline-variant">
        <div className="p-4 sm:p-5 space-y-1.5 min-w-0">
          <div className="text-xs text-on-surface-variant">총 수입</div>
          <div className="text-lg sm:text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400 truncate">
            +₩{stats.income.toLocaleString()}
          </div>
          <div className="text-[11px] text-on-surface-variant">입금 {stats.incomeCount}건</div>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5 min-w-0">
          <div className="text-xs text-on-surface-variant">총 지출</div>
          <div className="text-lg sm:text-xl font-bold tabular-nums text-rose-700 dark:text-rose-400 truncate">
            -₩{stats.expense.toLocaleString()}
          </div>
          <div className="text-[11px] text-on-surface-variant tabular-nums truncate">
            고정 ₩{stats.fixedExpense.toLocaleString()} · 변동 ₩{stats.variableExpense.toLocaleString()}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5 min-w-0">
          <div className="text-xs text-on-surface-variant">잔여 금액</div>
          <div
            className={`text-lg sm:text-xl font-bold tabular-nums truncate ${
              stats.net >= 0 ? "text-on-surface" : "text-rose-700 dark:text-rose-400"
            }`}
          >
            {stats.net >= 0 ? `+₩${stats.net.toLocaleString()}` : `-₩${Math.abs(stats.net).toLocaleString()}`}
          </div>
          <div className="text-[11px] text-on-surface-variant">
            {stats.net >= 0 ? "수입 내 지출 유지 중" : "수입 초과 지출"}
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-1.5 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-on-surface-variant">예산 소진율</span>
            <button
              type="button"
              onClick={onOpenBudgetModal}
              className="text-[11px] font-semibold text-primary hover:underline cursor-pointer shrink-0"
            >
              설정
            </button>
          </div>
          <div
            className={`text-lg sm:text-xl font-bold tabular-nums truncate ${
              isOverBudget
                ? "text-rose-700 dark:text-rose-400"
                : budgetRatio >= 80
                ? "text-amber-600 dark:text-amber-400"
                : "text-primary"
            }`}
          >
            {totalBudget > 0 ? `${budgetRatio}%` : "미설정"}
          </div>
          <div className="text-[11px] text-on-surface-variant tabular-nums truncate">
            {totalBudget > 0
              ? isOverBudget
                ? `₩${overAmount.toLocaleString()} 초과`
                : `₩${remainBudget.toLocaleString()} 남음`
              : "목표 한도 미지정"}
          </div>
        </div>
      </section>

      {/* 2. 예산 현황 · 카테고리 비중 (박스 중첩 없는 2열 평면 레이아웃) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* 좌측: 예산 & 고정비/변동비 */}
        <div className="lg:col-span-5 space-y-6">
          <div className="flex items-center justify-between pb-2.5 border-b border-outline-variant">
            <h2 className="ui-section-title">예산 현황</h2>
            {isOverBudget && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400">
                <AlertTriangle size={13} />
                한도 초과
              </span>
            )}
          </div>

          {totalBudget > 0 ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-baseline justify-between text-xs gap-2">
                  <span className="text-on-surface-variant">사용 / 한도</span>
                  <span className="tabular-nums font-semibold text-on-surface">
                    ₩{stats.expense.toLocaleString()} / ₩{totalBudget.toLocaleString()}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden relative">
                  <div
                    style={{ width: `${Math.min(100, budgetRatio)}%` }}
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      isOverBudget ? "bg-rose-600" : budgetRatio >= 80 ? "bg-amber-500" : "bg-primary"
                    }`}
                  />
                  <span className="absolute top-0 bottom-0 left-[80%] w-px bg-on-surface/25" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between text-[11px] text-on-surface-variant tabular-nums">
                  <span>남은 기간 {remainingDays}일</span>
                  <span>
                    {isOverBudget
                      ? "지출 조정 필요"
                      : `하루 권장 ₩${dailyRecommended.toLocaleString()}`}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-outline-variant/70 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-on-surface">고정비 · 변동비 비율</span>
                  <span className="tabular-nums text-on-surface-variant">고정 {fixedRatio}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container overflow-hidden flex">
                  <div
                    style={{ width: `${fixedRatio}%` }}
                    className="bg-slate-600 dark:bg-slate-400 h-full"
                  />
                  <div
                    style={{ width: `${stats.expense > 0 ? 100 - fixedRatio : 0}%` }}
                    className="bg-primary h-full"
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-on-surface-variant tabular-nums">
                  <span>고정 ₩{stats.fixedExpense.toLocaleString()}</span>
                  <span>변동 ₩{stats.variableExpense.toLocaleString()}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-6 space-y-3">
              <p className="text-sm text-on-surface-variant leading-relaxed">
                월 예산을 정하면 남은 기간 기준 하루 권장 지출액과 초과 여부를 바로 확인할 수 있습니다.
              </p>
              <button
                type="button"
                onClick={onOpenBudgetModal}
                className="ui-button px-3.5 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 cursor-pointer"
              >
                이번 달 예산 설정
              </button>
            </div>
          )}
        </div>

        {/* 우측: 카테고리별 지출 랭킹 */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between pb-2.5 border-b border-outline-variant">
            <h2 className="ui-section-title">카테고리별 지출</h2>
            <span className="text-xs text-on-surface-variant tabular-nums">
              {stats.catList.length}개 항목 · 총 ₩{stats.expense.toLocaleString()}
            </span>
          </div>

          {stats.catList.length === 0 ? (
            <div className="py-10 text-sm text-on-surface-variant">
              이번 달 지출 기록이 없습니다.
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant/60">
              {stats.catList.map((item, idx) => (
                <li key={item.name}>
                  <button
                    type="button"
                    onClick={() => onSelectCategoryFilter(item.name)}
                    className="w-full py-2.5 px-1.5 -mx-1.5 rounded-md hover:bg-surface-container-low transition-colors text-left space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-4 text-xs tabular-nums text-on-surface-variant shrink-0">
                          {idx + 1}
                        </span>
                        <span className="font-medium text-on-surface truncate">{item.name}</span>
                        <span className="text-xs tabular-nums text-on-surface-variant shrink-0">
                          {item.ratio}%
                        </span>
                      </div>
                      <span className="text-sm font-semibold tabular-nums text-on-surface shrink-0">
                        ₩{item.total.toLocaleString()}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden pl-0">
                      <div
                        style={{ width: `${item.ratio}%` }}
                        className={`h-full rounded-full ${CATEGORY_BAR_COLORS[idx % CATEGORY_BAR_COLORS.length]}`}
                      />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* 3. 하단 핵심 메모 (카드 중첩 없이 수평 3열 구분선) */}
      <section className="pt-6 border-t border-outline-variant grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-1">
          <h3 className="text-xs font-semibold text-on-surface">가장 큰 지출 항목</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            {stats.catList[0]
              ? `${stats.catList[0].name} 항목이 ₩${stats.catList[0].total.toLocaleString()}(${stats.catList[0].ratio}%)로 가장 높은 비중을 차지합니다.`
              : "지출 내역이 등록되면 상위 항목을 표시합니다."}
          </p>
        </div>

        <div className="space-y-1">
          <h3 className="text-xs font-semibold text-on-surface">고정비 점검</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed tabular-nums">
            정기 지출 합계는 ₩{stats.fixedExpense.toLocaleString()}({fixedRatio}%)입니다. 사용하지 않는 구독을 정리하면 고정 부담을 줄일 수 있습니다.
          </p>
        </div>

        <div className="space-y-1">
          <h3 className="text-xs font-semibold text-on-surface">이번 달 균형</h3>
          <p className="text-xs text-on-surface-variant leading-relaxed tabular-nums">
            {stats.net >= 0
              ? `수입 대비 ₩${stats.net.toLocaleString()} 여유가 있습니다.`
              : `지출이 수입보다 ₩${Math.abs(stats.net).toLocaleString()} 많습니다.`}
          </p>
        </div>
      </section>
    </div>
  );
}
