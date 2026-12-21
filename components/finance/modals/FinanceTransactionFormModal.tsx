"use client";

import React from "react";
import { X } from "lucide-react";
import type { FinanceCategory, FinanceTransaction, TransactionType } from "../types";

export interface FinanceFormState {
  type: TransactionType;
  title: string;
  amount: string;
  category: string;
  date: string;
  isFixed: boolean;
  paymentMethod: string;
  tags: string[];
  tagInput: string;
  memo: string;
  receiptUrl: string;
}

interface FinanceTransactionFormModalProps {
  isOpen: boolean;
  editingTx: FinanceTransaction | null;
  form: FinanceFormState;
  categories: FinanceCategory[];
  onClose: () => void;
  onChange: (patch: Partial<FinanceFormState>) => void;
  onAddTag: () => void;
  onRemoveTag: (tag: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function FinanceTransactionFormModal({
  isOpen,
  editingTx,
  form,
  categories,
  onClose,
  onChange,
  onAddTag,
  onRemoveTag,
  onSubmit,
}: FinanceTransactionFormModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="max-w-lg w-full bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 space-y-4 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
          <h3 className="ui-section-title text-on-surface">
            {editingTx ? "가계 내역 수정" : "새 가계 내역 등록"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "expense", label: "지출", activeClass: "bg-rose-500 text-white border-rose-500" },
                { id: "income", label: "수입", activeClass: "bg-emerald-500 text-white border-emerald-500" },
                { id: "transfer", label: "이체", activeClass: "bg-sky-500 text-white border-sky-500" },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => onChange({ type: btn.id })}
                className={`py-2 rounded-lg font-semibold transition-colors cursor-pointer border ${
                  form.type === btn.id
                    ? btn.activeClass
                    : "bg-surface-container-low border-outline-variant text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              금액 (원) *
            </label>
            <input
              type="number"
              required
              value={form.amount}
              onChange={(e) => onChange({ amount: e.target.value })}
              placeholder="예: 25000"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-base font-bold font-mono tabular-nums text-on-surface focus:outline-hidden focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              내용 (사용처/상호명) *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => onChange({ title: e.target.value })}
              placeholder="예: 점심 돈까스, 넷플릭스 구독료"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-on-surface focus:outline-hidden focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                카테고리 *
              </label>
              <select
                value={form.category}
                onChange={(e) => onChange({ category: e.target.value })}
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-on-surface focus:outline-hidden focus:border-primary cursor-pointer"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                날짜 *
              </label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => onChange({ date: e.target.value })}
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-on-surface focus:outline-hidden focus:border-primary font-mono cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 items-center">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                결제 수단
              </label>
              <select
                value={form.paymentMethod}
                onChange={(e) => onChange({ paymentMethod: e.target.value })}
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-on-surface focus:outline-hidden focus:border-primary cursor-pointer"
              >
                <option value="신용카드">신용카드</option>
                <option value="체크카드">체크카드</option>
                <option value="계좌이체">계좌이체</option>
                <option value="현금">현금</option>
                <option value="간편결제">간편결제 (페이)</option>
              </select>
            </div>

            <div className="pt-4 flex items-center gap-2">
              <input
                type="checkbox"
                id="fixed_check"
                checked={form.isFixed}
                onChange={(e) => onChange({ isFixed: e.target.checked })}
                className="w-4 h-4 rounded text-primary focus:ring-primary cursor-pointer"
              />
              <label
                htmlFor="fixed_check"
                className="text-xs font-semibold text-on-surface select-none cursor-pointer"
              >
                정기결제(고정비)로 등록
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              #태그 (엔터로 추가)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={form.tagInput}
                onChange={(e) => onChange({ tagInput: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onAddTag();
                  }
                }}
                placeholder="예: 식비, 데이트, 내돈내산"
                className="flex-1 px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-on-surface focus:outline-hidden focus:border-primary"
              />
              <button
                type="button"
                onClick={onAddTag}
                className="px-3 py-2 bg-surface-container-high text-on-surface rounded-lg hover:bg-surface-container font-semibold cursor-pointer"
              >
                추가
              </button>
            </div>

            {form.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {form.tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-xs font-semibold"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => onRemoveTag(t)}
                      className="hover:text-rose-500 cursor-pointer"
                    >
                      <X size={11} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              영수증 사진 URL (선택)
            </label>
            <input
              type="url"
              value={form.receiptUrl}
              onChange={(e) => onChange({ receiptUrl: e.target.value })}
              placeholder="https://..."
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-on-surface focus:outline-hidden focus:border-primary font-mono text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              상세 메모
            </label>
            <textarea
              value={form.memo}
              onChange={(e) => onChange({ memo: e.target.value })}
              rows={2}
              placeholder="추가 지출 관련 메모나 품목 기록"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-on-surface focus:outline-hidden focus:border-primary text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="ui-button px-4 py-2 rounded-lg border border-outline-variant text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="ui-button px-5 py-2 rounded-lg bg-primary text-on-primary hover:opacity-90 transition-opacity cursor-pointer"
            >
              {editingTx ? "변경사항 저장" : "등록하기"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
