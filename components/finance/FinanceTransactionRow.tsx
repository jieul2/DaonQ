"use client";

import { Edit2, Receipt, Trash2 } from "lucide-react";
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
  const isFixed = Boolean(tx.isFixed || tx.isRecurring);

  return (
    <tr className="hover:bg-surface-container-low/60 transition-colors group">
      <td className="py-2.5 px-3 text-xs text-on-surface-variant tabular-nums whitespace-nowrap">
        {tx.date.slice(0, 10)}
      </td>

      <td className="py-2.5 px-3 min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium text-on-surface text-sm">{tx.title}</span>
          {isFixed && (
            <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-surface-container-low text-on-surface-variant border border-outline-variant/60">
              고정
            </span>
          )}
          {tx.receiptImage && (
            <button
              type="button"
              onClick={() => onZoomReceipt(tx.receiptImage || "")}
              className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-sm bg-primary-container text-on-primary-container hover:opacity-85 cursor-pointer"
              title="영수증 보기"
            >
              <Receipt size={11} />
              <span>영수증</span>
            </button>
          )}
        </div>
        {(tx.memo || (Array.isArray(tx.tags) && tx.tags.length > 0)) && (
          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-on-surface-variant">
            {tx.memo && <span className="truncate max-w-sm">{tx.memo}</span>}
            {Array.isArray(tx.tags) &&
              tx.tags.map((t) => (
                <span key={t} className="text-primary/80">
                  #{t}
                </span>
              ))}
          </div>
        )}
      </td>

      <td className="py-2.5 px-3 text-xs text-on-surface-variant hidden sm:table-cell whitespace-nowrap">
        {tx.category}
      </td>

      <td className="py-2.5 px-3 text-xs text-on-surface-variant hidden md:table-cell whitespace-nowrap">
        {tx.paymentMethod || "카드"}
      </td>

      <td
        className={`py-2.5 px-3 text-sm font-semibold tabular-nums text-right whitespace-nowrap ${
          isExpense
            ? "text-rose-700 dark:text-rose-400"
            : isIncome
            ? "text-emerald-700 dark:text-emerald-400"
            : "text-on-surface-variant"
        }`}
      >
        {isExpense ? "-" : isIncome ? "+" : ""}₩{tx.amount.toLocaleString()}
      </td>

      <td className="py-2.5 px-3 text-right whitespace-nowrap">
        <div className="inline-flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onEdit(tx)}
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
            title="수정"
            aria-label={`${tx.title} 수정`}
          >
            <Edit2 size={13} />
          </button>
          <button
            type="button"
            onClick={async () => {
              const confirmed = await alertModal.confirm({
                title: "내역 삭제",
                message: `"${tx.title}" 내역을 삭제하시겠습니까?`,
                confirmText: "삭제",
                cancelText: "취소",
                isDestructive: true,
              });
              if (confirmed) onDelete(tx._id);
            }}
            className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error-container/60 transition-colors cursor-pointer"
            title="삭제"
            aria-label={`${tx.title} 삭제`}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </td>
    </tr>
  );
}
