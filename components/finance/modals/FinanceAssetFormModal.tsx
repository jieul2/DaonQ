"use client";

import React from "react";
import { X } from "lucide-react";
import type { AssetType, FinanceAsset } from "../types";

export interface AssetFormState {
  type: AssetType;
  name: string;
  institution: string;
  currentBalance: string;
  interestRate: string;
  monthlyPayment: string;
  maturityDate: string;
  memo: string;
}

interface FinanceAssetFormModalProps {
  isOpen: boolean;
  editingAsset: FinanceAsset | null;
  form: AssetFormState;
  onClose: () => void;
  onChange: (patch: Partial<AssetFormState>) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const ASSET_TYPES: Array<{ id: AssetType; label: string }> = [
  { id: "savings", label: "저축/예적금" },
  { id: "real_estate", label: "부동산" },
  { id: "insurance", label: "보험" },
  { id: "loan", label: "대출/부채" },
];

export function FinanceAssetFormModal({
  isOpen,
  editingAsset,
  form,
  onClose,
  onChange,
  onSubmit,
}: FinanceAssetFormModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="max-w-md w-full bg-surface-container-lowest border border-outline-variant rounded-xl p-5 sm:p-6 space-y-4 my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-outline-variant">
          <h3 className="ui-section-title text-on-surface">
            {editingAsset ? "자산 / 부채 수정" : "새 자산 / 부채 등록"}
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
          <div className="grid grid-cols-4 gap-1.5">
            {ASSET_TYPES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChange({ type: t.id })}
                className={`py-2 px-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer border ${
                  form.type === t.id
                    ? "bg-primary text-on-primary border-primary"
                    : "bg-surface-container-low border-outline-variant text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              자산 / 대출명 *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => onChange({ name: e.target.value })}
              placeholder="예: 청년도약계좌, 전세자금대출, 아파트 매매"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-on-surface focus:outline-hidden focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              금융기관 / 기관명
            </label>
            <input
              type="text"
              value={form.institution}
              onChange={(e) => onChange({ institution: e.target.value })}
              placeholder="예: 카카오뱅크, 국민은행, 삼성생명"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg text-on-surface focus:outline-hidden focus:border-primary"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              현재 평가액 / 잔액 (원) *
            </label>
            <input
              type="number"
              required
              value={form.currentBalance}
              onChange={(e) => onChange({ currentBalance: e.target.value })}
              placeholder="예: 15000000"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-base font-bold text-on-surface focus:outline-hidden focus:border-primary tabular-nums"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                금리 (%)
              </label>
              <input
                type="number"
                step="0.01"
                value={form.interestRate}
                onChange={(e) => onChange({ interestRate: e.target.value })}
                placeholder="예: 4.5"
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-on-surface focus:outline-hidden focus:border-primary"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                월 상환/납입액 (원)
              </label>
              <input
                type="number"
                value={form.monthlyPayment}
                onChange={(e) => onChange({ monthlyPayment: e.target.value })}
                placeholder="예: 300000"
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-on-surface focus:outline-hidden focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              만기일 (선택)
            </label>
            <input
              type="date"
              value={form.maturityDate}
              onChange={(e) => onChange({ maturityDate: e.target.value })}
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-lg font-mono text-on-surface focus:outline-hidden focus:border-primary cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              메모 (보장범위 등)
            </label>
            <textarea
              value={form.memo}
              onChange={(e) => onChange({ memo: e.target.value })}
              rows={2}
              placeholder="실손 의료비 보장 범위, 특약 등"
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
              {editingAsset ? "변경사항 저장" : "등록하기"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
