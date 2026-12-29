"use client";

import { useState, useMemo } from "react";
import { toast } from "@/lib/toast";
import {
  FinanceTransaction,
  FinanceCategory,
  TransactionType,
} from "./types";
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES } from "./defaultCategories";
import { Camera, Plus, Receipt, Search, X } from "lucide-react";
import { Pagination } from "@/components/common/Pagination";
import { FinanceTransactionRow } from "./FinanceTransactionRow";
import { FinanceReceiptZoomModal } from "./modals/FinanceReceiptZoomModal";
import { FinanceOcrModal, type OcrReceiptType } from "./modals/FinanceOcrModal";
import {
  FinanceTransactionFormModal,
  type FinanceFormState,
} from "./modals/FinanceTransactionFormModal";

interface Props {
  transactions: FinanceTransaction[];
  monthKey: string;
  scope: "personal" | "group";
  onAddTransaction: (data: Partial<FinanceTransaction>) => Promise<void>;
  onUpdateTransaction: (id: string, data: Partial<FinanceTransaction>) => Promise<void>;
  onDeleteTransaction: (id: string) => Promise<void>;
}

const createInitialForm = (monthKey: string): FinanceFormState => ({
  type: "expense",
  title: "",
  amount: "",
  category: "식비",
  date: `${monthKey}-15`,
  isFixed: false,
  paymentMethod: "신용카드",
  tags: [],
  tagInput: "",
  memo: "",
  receiptUrl: "",
});

export function FinanceTransactionsTab({
  transactions,
  monthKey,
  scope,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
}: Props) {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [recurringFilter, setRecurringFilter] = useState<"all" | "fixed" | "variable">("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<FinanceTransaction | null>(null);
  const [zoomReceiptUrl, setZoomReceiptUrl] = useState<string | null>(null);
  const [isOcrModalOpen, setIsOcrModalOpen] = useState(false);
  const [isOcrProcessing, setIsOcrProcessing] = useState(false);
  const [form, setForm] = useState<FinanceFormState>(() => createInitialForm(monthKey));

  const patchForm = (patch: Partial<FinanceFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    transactions.forEach((tx) => {
      if (Array.isArray(tx.tags)) tx.tags.forEach((t: string) => tagSet.add(t));
    });
    return Array.from(tagSet);
  }, [transactions]);

  const currentCategories: FinanceCategory[] =
    form.type === "income" ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES;

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      const isFixed = Boolean(tx.isFixed || tx.isRecurring);
      if (recurringFilter === "fixed" && !isFixed) return false;
      if (recurringFilter === "variable" && isFixed) return false;
      if (selectedTag && (!Array.isArray(tx.tags) || !tx.tags.includes(selectedTag))) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = tx.title.toLowerCase().includes(q);
        const matchCat = tx.category.toLowerCase().includes(q);
        const matchMemo = tx.memo?.toLowerCase().includes(q);
        const matchTag = tx.tags?.some((t: string) => t.toLowerCase().includes(q));
        if (!matchTitle && !matchCat && !matchMemo && !matchTag) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, recurringFilter, selectedTag, searchQuery]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE)));
  const pagedTransactions = filteredTransactions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const handleOpenAdd = () => {
    setEditingTx(null);
    setForm({
      ...createInitialForm(monthKey),
      date: new Date().toISOString().slice(0, 10),
      tags: [],
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tx: FinanceTransaction) => {
    setEditingTx(tx);
    setForm({
      type: tx.type,
      title: tx.title,
      amount: String(tx.amount),
      category: tx.category,
      date: tx.date.slice(0, 10),
      isFixed: Boolean(tx.isFixed || tx.isRecurring),
      paymentMethod: tx.paymentMethod || "신용카드",
      tags: Array.isArray(tx.tags) ? tx.tags : [],
      tagInput: "",
      memo: tx.memo || "",
      receiptUrl: tx.receiptImage || "",
    });
    setIsModalOpen(true);
  };

  const handleAddTag = () => {
    const clean = form.tagInput.trim().replace(/^#/, "");
    if (!clean || form.tags.includes(clean)) return;
    patchForm({ tags: [...form.tags, clean], tagInput: "" });
  };

  const handleRemoveTag = (tag: string) => {
    patchForm({ tags: form.tags.filter((t) => t !== tag) });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(form.amount);
    if (!form.title.trim() || Number.isNaN(amountNum) || amountNum <= 0) {
      toast.error("내역 이름과 올바른 금액을 입력해 주세요.");
      return;
    }

    const payload: Partial<FinanceTransaction> = {
      type: form.type,
      title: form.title.trim(),
      amount: amountNum,
      category: form.category,
      date: form.date,
      isFixed: form.isFixed,
      isRecurring: form.isFixed,
      paymentMethod: form.paymentMethod,
      tags: form.tags,
      memo: form.memo.trim(),
      receiptImage: form.receiptUrl || undefined,
      scope,
    };

    if (editingTx?._id) {
      await onUpdateTransaction(editingTx._id, payload);
      toast.success("내역을 수정했습니다.");
    } else {
      await onAddTransaction(payload);
      toast.success("내역을 추가했습니다.");
    }
    setIsModalOpen(false);
  };

  const handleRunOcr = async (receiptType: OcrReceiptType) => {
    setIsOcrProcessing(true);
    try {
      const res = await fetch("/api/finance/ocr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ receiptType }),
      });

      if (res.ok) {
        const ocr = await res.json();
        const merchantName = ocr.merchant || "영수증 결제";
        const totalAmountNum = Number(ocr.totalAmount) || 0;
        const parsedDate = ocr.date || new Date().toISOString().slice(0, 10);
        const parsedCategory = ocr.category || "식비";
        const parsedTags = Array.isArray(ocr.tags) ? ocr.tags : [];
        const itemsList = Array.isArray(ocr.items)
          ? ocr.items.map((it: { name: string }) => it.name).join(", ")
          : "";

        setEditingTx(null);
        setForm({
          type: "expense",
          title: merchantName,
          amount: String(totalAmountNum),
          category: parsedCategory,
          date: parsedDate,
          isFixed: false,
          paymentMethod: ocr.paymentMethod || "카드",
          tags: parsedTags,
          tagInput: "",
          memo: itemsList ? `[OCR] 품목: ${itemsList}` : `[OCR] ${merchantName}`,
          receiptUrl:
            ocr.imageUrl ||
            (receiptType === "cafe"
              ? "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?w=500&auto=format&fit=crop&q=80"
              : "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=500&auto=format&fit=crop&q=80"),
        });
        setIsOcrModalOpen(false);
        setIsModalOpen(true);
        toast.success(`'${merchantName}' 분석 완료: ₩${totalAmountNum.toLocaleString()}`);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.error || "영수증 분석에 실패했습니다.");
      }
    } catch {
      toast.error("영수증 분석 중 오류가 발생했습니다.");
    } finally {
      setIsOcrProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 오픈 검색·필터 툴바 */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant/70"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="항목, 분류, 메모, 태그 검색"
              className="w-full pl-8 pr-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as "all" | TransactionType);
              setPage(1);
            }}
            aria-label="거래 유형 필터"
            className="px-2.5 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
          >
            <option value="all">전체 유형</option>
            <option value="expense">지출</option>
            <option value="income">수입</option>
            <option value="transfer">이체</option>
          </select>

          <select
            value={recurringFilter}
            onChange={(e) => {
              setRecurringFilter(e.target.value as "all" | "fixed" | "variable");
              setPage(1);
            }}
            aria-label="고정 여부 필터"
            className="px-2.5 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 cursor-pointer"
          >
            <option value="all">고정·변동 전체</option>
            <option value="fixed">고정비</option>
            <option value="variable">변동비</option>
          </select>

          {selectedTag && (
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary-container text-on-primary-container text-xs font-medium cursor-pointer"
            >
              <span>#{selectedTag}</span>
              <X size={12} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsOcrModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low transition-colors text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <Camera size={13} className="text-on-surface-variant" />
            <span>영수증 스캔</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Plus size={14} />
            <span>내역 추가</span>
          </button>
        </div>
      </div>

      {/* 태그 빠른 필터 */}
      {allTags.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {allTags.slice(0, 10).map((tg) => (
            <button
              key={tg}
              type="button"
              onClick={() => setSelectedTag(selectedTag === tg ? null : tg)}
              className={`px-2 py-0.5 rounded-sm text-[11px] shrink-0 cursor-pointer transition-colors border ${
                selectedTag === tg
                  ? "bg-primary-container text-on-primary-container border-primary/30 font-medium"
                  : "bg-transparent text-on-surface-variant border-outline-variant hover:bg-surface-container-low"
              }`}
            >
              #{tg}
            </button>
          ))}
        </div>
      )}

      {/* 은행 내역형 단일 테이블 */}
      <div className="border border-outline-variant rounded-lg bg-surface-container-lowest overflow-x-auto">
        {filteredTransactions.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-2">
            <Receipt className="w-7 h-7 text-on-surface-variant/40 mx-auto" />
            <p className="text-sm font-medium text-on-surface">
              {monthKey} 거래 내역이 없습니다
            </p>
            <p className="text-xs text-on-surface-variant">
              내역 추가 또는 영수증 스캔으로 거래를 등록하세요.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/50 text-xs text-on-surface-variant font-medium">
                <th className="py-2.5 px-3 w-24">날짜</th>
                <th className="py-2.5 px-3">항목</th>
                <th className="py-2.5 px-3 w-28 hidden sm:table-cell">분류</th>
                <th className="py-2.5 px-3 w-24 hidden md:table-cell">결제</th>
                <th className="py-2.5 px-3 w-32 text-right">금액</th>
                <th className="py-2.5 px-3 w-20 text-right">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60">
              {pagedTransactions.map((tx) => (
                <FinanceTransactionRow
                  key={tx._id}
                  tx={tx}
                  onZoomReceipt={(url) => setZoomReceiptUrl(url || null)}
                  onEdit={handleOpenEdit}
                  onDelete={onDeleteTransaction}
                />
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Pagination
        currentPage={safePage}
        totalItems={filteredTransactions.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      <FinanceReceiptZoomModal
        receiptUrl={zoomReceiptUrl}
        onClose={() => setZoomReceiptUrl(null)}
      />

      <FinanceOcrModal
        isOpen={isOcrModalOpen}
        isProcessing={isOcrProcessing}
        onClose={() => setIsOcrModalOpen(false)}
        onRunOcr={handleRunOcr}
      />

      <FinanceTransactionFormModal
        isOpen={isModalOpen}
        editingTx={editingTx}
        form={form}
        categories={currentCategories}
        onClose={() => setIsModalOpen(false)}
        onChange={patchForm}
        onAddTag={handleAddTag}
        onRemoveTag={handleRemoveTag}
        onSubmit={handleSubmitForm}
      />
    </div>
  );
}
