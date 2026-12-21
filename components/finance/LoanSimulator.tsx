"use client";

import { useMemo, useState } from "react";
import { Calculator } from "lucide-react";

export function LoanSimulator() {
  const [simLoanAmount, setSimLoanAmount] = useState<number>(50000000);
  const [simInterestRate, setSimInterestRate] = useState<number>(4.5);
  const [simPeriodMonths, setSimPeriodMonths] = useState<number>(36);
  const [simRepayMethod, setSimRepayMethod] = useState<
    "equal_principal_interest" | "equal_principal"
  >("equal_principal_interest");

  const simResult = useMemo(() => {
    const P = simLoanAmount;
    const r = simInterestRate / 100 / 12;
    const n = simPeriodMonths;

    if (P <= 0 || n <= 0) {
      return { monthlyPayment: 0, totalPayment: 0, totalInterest: 0 };
    }

    if (simRepayMethod === "equal_principal_interest") {
      if (r === 0) {
        const pmt = Math.round(P / n);
        return { monthlyPayment: pmt, totalPayment: P, totalInterest: 0 };
      }
      const pmt = Math.round((P * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1));
      const total = pmt * n;
      return { monthlyPayment: pmt, totalPayment: total, totalInterest: total - P };
    }

    const principalPerMonth = P / n;
    const firstMonthPayment = Math.round(principalPerMonth + P * r);
    const totalInterest = Math.round((r * P * (n + 1)) / 2);
    return {
      monthlyPayment: firstMonthPayment,
      totalPayment: P + totalInterest,
      totalInterest,
    };
  }, [simLoanAmount, simInterestRate, simPeriodMonths, simRepayMethod]);

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div>
          <h3 className="ui-section-title text-on-surface flex items-center gap-1.5">
            <Calculator size={16} className="text-primary" />
            <span>대출 상환 시뮬레이터</span>
          </h3>
          <p className="ui-caption text-on-surface-variant">
            원리금 균등과 원금 균등 방식의 월 상환액 및 총 이자를 계산합니다.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg border border-outline-variant/60 text-xs shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setSimRepayMethod("equal_principal_interest")}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              simRepayMethod === "equal_principal_interest"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            원리금 균등
          </button>
          <button
            type="button"
            onClick={() => setSimRepayMethod("equal_principal")}
            className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
              simRepayMethod === "equal_principal"
                ? "bg-primary text-on-primary"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            원금 균등
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <div className="space-y-1.5 bg-surface-container-low p-3.5 rounded-lg border border-outline-variant/60">
          <label className="font-semibold text-on-surface-variant flex justify-between">
            <span>대출 원금</span>
            <span className="font-mono text-primary font-semibold tabular-nums">
              {(simLoanAmount / 10000).toLocaleString()}만원
            </span>
          </label>
          <input
            type="range"
            min={1000000}
            max={500000000}
            step={1000000}
            value={simLoanAmount}
            onChange={(e) => setSimLoanAmount(Number(e.target.value))}
            className="w-full accent-primary cursor-pointer"
          />
        </div>

        <div className="space-y-1.5 bg-surface-container-low p-3.5 rounded-lg border border-outline-variant/60">
          <label className="font-semibold text-on-surface-variant flex justify-between">
            <span>연 이자율 (%)</span>
            <span className="font-mono text-primary font-semibold tabular-nums">
              {simInterestRate.toFixed(1)}%
            </span>
          </label>
          <input
            type="range"
            min={1}
            max={15}
            step={0.1}
            value={simInterestRate}
            onChange={(e) => setSimInterestRate(Number(e.target.value))}
            className="w-full accent-primary cursor-pointer"
          />
        </div>

        <div className="space-y-1.5 bg-surface-container-low p-3.5 rounded-lg border border-outline-variant/60">
          <label className="font-semibold text-on-surface-variant flex justify-between">
            <span>대출 기간 (개월)</span>
            <span className="font-mono text-primary font-semibold tabular-nums">
              {simPeriodMonths}개월 ({Math.floor(simPeriodMonths / 12)}년)
            </span>
          </label>
          <input
            type="range"
            min={6}
            max={360}
            step={6}
            value={simPeriodMonths}
            onChange={(e) => setSimPeriodMonths(Number(e.target.value))}
            className="w-full accent-primary cursor-pointer"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-outline-variant rounded-lg border border-outline-variant bg-surface-container-low overflow-hidden text-center">
        <div className="p-3.5">
          <span className="text-xs text-on-surface-variant">
            {simRepayMethod === "equal_principal_interest" ? "매월 상환액" : "첫 달 상환액"}
          </span>
          <div className="text-lg font-bold font-mono tabular-nums text-primary mt-0.5">
            ₩{simResult.monthlyPayment.toLocaleString()}
          </div>
        </div>

        <div className="p-3.5">
          <span className="text-xs text-on-surface-variant">총 발생 이자</span>
          <div className="text-lg font-bold font-mono tabular-nums text-rose-500 mt-0.5">
            ₩{simResult.totalInterest.toLocaleString()}
          </div>
        </div>

        <div className="p-3.5">
          <span className="text-xs text-on-surface-variant">총 상환 원리금</span>
          <div className="text-lg font-bold font-mono tabular-nums text-on-surface mt-0.5">
            ₩{simResult.totalPayment.toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
}
