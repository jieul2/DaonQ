"use client";

import { useState, useMemo } from "react";
import { toast } from "@/lib/toast";
import {
  FinanceTransaction,
  FinanceCategory,
  TransactionType,
} from "./types";
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES } from "./defaultCategories";
import { Camera, Plus, Receipt, Search, Tag } from "lucide-react";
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
      if (Array.isArray(tx.tags)) {
        tx.tags.forEach((t: string) => tagSet.add(t));
      }
    });
    return Array.from(tagSet);
  }, [transactions]);

  const currentCategories: FinanceCategory[] =
    form.type === "income" ? DEFAULT_INCOME_CATEGORIES : DEFAULT_EXPENSE_CATEGORIES;

  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      if (recurringFilter === "fixed" && !tx.isFixed) return false;
      if (recurringFilter === "variable" && tx.isFixed) return false;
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

  const handleOpenAdd = () => {
    setEditingTx(null);
    setForm({
      ...createInitialForm(monthKey),
      date: new Date().toISOString().slice(0, 10),
      tags: ["식비"],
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
      isFixed: Boolean(tx.isFixed),
      paymentMethod: tx.paymentMethod || "신용카드",
      tags: Array.isArray(tx.tags) ? tx.tags : [],
      tagInput: "",
      memo: tx.memo || "",
      receiptUrl: tx.receiptImage || "",
    });
    setIsModalOpen(true);
  };

  const handleAddTag = () => {
    const trimmed = form.tagInput.trim().replace(/^#/, "");
    if (trimmed && !form.tags.includes(trimmed)) {
      patchForm({ tags: [...form.tags, trimmed], tagInput: "" });
    }
  };

  const handleRemoveTag = (tag: string) => {
    patchForm({ tags: form.tags.filter((t) => t !== tag) });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(form.amount);
    if (!form.title.trim() || isNaN(amountNum) || amountNum <= 0) {
      toast.error("올바른 내용과 금액을 입력해주세요.");
      return;
    }

    const payload: Partial<FinanceTransaction> = {
      type: form.type,
      title: form.title.trim(),
      amount: amountNum,
      category: form.category,
      date: form.date,
      isFixed: form.isFixed,
      paymentMethod: form.paymentMethod,
      tags: form.tags,
      memo: form.memo.trim(),
      receiptImage: form.receiptUrl,
      scope,
    };

    if (editingTx?._id) {
      await onUpdateTransaction(editingTx._id, payload);
    } else {
      await onAddTransaction(payload);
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
        const result = await res.json();
        const ocr = result.ocrResult || result.extracted || result.data || result;
        if (!ocr) {
          toast.error("영수증 분석 결과를 불러오지 못했습니다.");
          return;
        }

        const merchantName = ocr.merchant || ocr.name || "영수증 지출";
        const totalAmountNum = Number(ocr.totalAmount ?? ocr.amount ?? 0);
        const parsedDate = ocr.date || new Date().toISOString().slice(0, 10);
        const parsedCategory = ocr.category || "식비";
        const parsedTags = Array.isArray(ocr.tags) && ocr.tags.length > 0 ? ocr.tags : ["영수증인식"];

        const itemsList = Array.isArray(ocr.items)
          ? (ocr.items as Array<string | { name?: string; item?: string }>)
              .map((it) => (typeof it === "string" ? it : it.name || it.item || String(it)))
              .filter(Boolean)
              .join(", ")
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
          memo: itemsList ? `[OCR 분석] 품목: ${itemsList}` : `[OCR 분석] ${merchantName}`,
          receiptUrl:
            ocr.imageUrl ||
            (receiptType === "cafe"
              ? "https://images.unsplash.com/photo-1559925393-8be0ec4767c8?w=500&auto=format&fit=crop&q=80"
              : "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=500&auto=format&fit=crop&q=80"),
        });
        setIsOcrModalOpen(false);
        setIsModalOpen(true);
        toast.success(`'${merchantName}' 영수증 분석 완료: ₩${totalAmountNum.toLocaleString()}`);
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.error || "영수증 OCR 분석에 실패했습니다.");
      }
    } catch {
      toast.error("OCR 영수증 분석 중 오류가 발생했습니다.");
    } finally {
      setIsOcrProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/70"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="내역, 카테고리, 메모, #태그 검색..."
              className="w-full pl-9 pr-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-hidden focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-0.5">
            <button
              type="button"
              onClick={() => setIsOcrModalOpen(true)}
              className="ui-button flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface-container-low text-on-surface border border-outline-variant hover:bg-surface-container transition-colors text-xs cursor-pointer shrink-0 whitespace-nowrap"
              title="영수증 사진을 분석하여 자동 입력합니다"
            >
              <Camera size={14} className="shrink-0 text-primary" />
              <span>영수증 OCR 인식</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="ui-button flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-on-primary text-xs hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus size={15} className="shrink-0" />
              <span>내역 추가</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/50 text-xs overflow-x-auto no-scrollbar scrollbar-none flex-nowrap sm:flex-wrap py-1 max-w-full">
          <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg border border-outline-variant/60 shrink-0">
            {(
              [
                { id: "all", label: "전체", active: "bg-surface-container-lowest text-on-surface" },
                { id: "expense", label: "지출만", active: "bg-rose-500 text-white" },
                { id: "income", label: "수입만", active: "bg-emerald-500 text-white" },
                { id: "transfer", label: "이체", active: "bg-sky-500 text-white" },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setTypeFilter(btn.id)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                  typeFilter === btn.id
                    ? btn.active
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-surface-container-low p-1 rounded-lg border border-outline-variant/60 shrink-0">
            {(
              [
                { id: "all", label: "모든 지출" },
                { id: "fixed", label: "정기 고정비" },
                { id: "variable", label: "변동 지출" },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setRecurringFilter(btn.id)}
                className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                  recurringFilter === btn.id
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {allTags.length > 0 && (
            <div className="flex items-center gap-1 overflow-x-auto py-0.5 max-w-full">
              <span className="text-[11px] text-on-surface-variant flex items-center gap-1 shrink-0">
                <Tag size={11} /> 태그:
              </span>
              {selectedTag && (
                <button
                  type="button"
                  onClick={() => setSelectedTag(null)}
                  className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-500 font-semibold hover:bg-rose-500/20 text-[11px] shrink-0 cursor-pointer"
                >
                  초기화
                </button>
              )}
              {allTags.slice(0, 8).map((tg) => (
                <button
                  key={tg}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === tg ? null : tg)}
                  className={`px-2 py-0.5 rounded-md text-[11px] font-mono shrink-0 cursor-pointer transition-colors ${
                    selectedTag === tg
                      ? "bg-primary text-on-primary font-semibold"
                      : "bg-surface-container text-on-surface-variant hover:bg-surface-container-high"
                  }`}
                >
                  #{tg}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-outline-variant/40">
          <div className="flex items-center gap-2">
            <h3 className="ui-section-title text-on-surface">{monthKey} 가계 내역</h3>
            <span className="ui-caption text-on-surface-variant font-mono">
              {filteredTransactions.length}건
            </span>
          </div>
          <span className="text-xs text-on-surface-variant">최신 등록순</span>
        </div>

        {filteredTransactions.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Receipt className="w-10 h-10 text-on-surface-variant/40 mx-auto" />
            <p className="ui-card-title text-sm text-on-surface-variant">
              등록된 가계 내역이 없습니다.
            </p>
            <p className="ui-caption text-xs text-on-surface-variant/70">
              상단의 [내역 추가] 또는 [영수증 OCR 인식] 버튼을 눌러 기록을 추가해보세요.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/30">
            {filteredTransactions.map((tx) => (
              <FinanceTransactionRow
                key={tx._id}
                tx={tx}
                onZoomReceipt={(url) => setZoomReceiptUrl(url || null)}
                onEdit={handleOpenEdit}
                onDelete={onDeleteTransaction}
              />
            ))}
          </div>
        )}
      </div>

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
