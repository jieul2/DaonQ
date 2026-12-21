"use client";

import { ArrowDownLeft, ArrowUpRight, Edit2, Receipt, RefreshCw, Trash2 } from "lucide-react";
import { alertModal } from "@/lib/alert";
import type { FinanceTransaction } from "./types";

interface FinanceTransactionRowProps {
  tx: FinanceTransaction;
  onZoomReceipt: (url: string) => void;
  onEdit: (tx: FinanceTransaction) => void;
  onDelete: (id: string) => void;
}

export function FinanceTransactionRow({
  tx,
  onZoomReceipt,
  onEdit,
  onDelete,
}: FinanceTransactionRowProps) {
  const isExpense = tx.type === "expense";
  const isIncome = tx.type === "income";

  return (
    <div className="py-3 px-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg hover:bg-surface-container-low transition-colors group">
      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
            isExpense
              ? "bg-rose-500/10 text-rose-500 border-rose-500/20"
              : isIncome
              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
              : "bg-sky-500/10 text-sky-500 border-sky-500/20"
          }`}
        >
          {isExpense ? (
            <ArrowUpRight size={16} />
          ) : isIncome ? (
            <ArrowDownLeft size={16} />
          ) : (
            <RefreshCw size={14} />
          )}
        </div>

        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-sm text-on-surface truncate">{tx.title}</span>
            <span className="text-[11px] px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
              {tx.category}
            </span>
            {tx.isFixed && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-semibold">
                고정비
              </span>
            )}
            {tx.receiptImage && (
              <button
                type="button"
                onClick={() => onZoomReceipt(tx.receiptImage || "")}
                className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 font-semibold hover:bg-amber-500/20 cursor-pointer"
                title="영수증 사진 확대 보기"
              >
                <Receipt size={11} /> 영수증
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-on-surface-variant">
            <span className="font-mono text-[11px]">{tx.date.slice(0, 10)}</span>
            <span>·</span>
            <span>{tx.paymentMethod || "카드"}</span>
            {Array.isArray(tx.tags) && tx.tags.length > 0 && (
              <div className="flex items-center gap-1">
                {tx.tags.map((t: string) => (
                  <span
                    key={t}
                    className="text-[10px] font-mono text-primary bg-primary/5 px-1.5 rounded"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
            {tx.memo && (
              <span className="text-[11px] text-on-surface-variant/80 truncate max-w-xs">
                ({tx.memo})
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-1 sm:pt-0">
        <div
          className={`text-sm font-bold font-mono tabular-nums ${
            isExpense ? "text-rose-500" : isIncome ? "text-emerald-500" : "text-sky-500"
          }`}
        >
          {isExpense ? "-" : isIncome ? "+" : ""}₩{tx.amount.toLocaleString()}
        </div>

        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={() => onEdit(tx)}
            className="p-1.5 rounded-lg text-on-surface-variant hover:text-primary hover:bg-surface-container transition-colors cursor-pointer"
            title="수정"
          >
            <Edit2 size={14} />
          </button>
          <button
            type="button"
            onClick={async () => {
              const confirmed = await alertModal.confirm({
                title: "가계 내역 삭제",
                message: `"${tx.title}" 내역을 삭제하시겠습니까?`,
                confirmText: "삭제",
                cancelText: "취소",
                isDestructive: true,
              });
              if (confirmed) {
                onDelete(tx._id);
              }
            }}
            className="p-1.5 rounded-lg text-on-surface-variant hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
            title="삭제"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
