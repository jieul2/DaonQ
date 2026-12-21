"use client";

import { useMemo, useState } from "react";
import {
  Building,
  CreditCard,
  Edit2,
  PiggyBank,
  Plus,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type { AssetType, FinanceAsset } from "./types";
import { LoanSimulator } from "./LoanSimulator";
import {
  FinanceAssetFormModal,
  type AssetFormState,
} from "./modals/FinanceAssetFormModal";

interface Props {
  assets: FinanceAsset[];
  onAddAsset: (data: Partial<FinanceAsset>) => Promise<void>;
  onUpdateAsset: (id: string, data: Partial<FinanceAsset>) => Promise<void>;
  onDeleteAsset: (id: string) => Promise<void>;
}

const createInitialForm = (type: AssetType = "savings"): AssetFormState => ({
  type,
  name: "",
  institution: "",
  currentBalance: "",
  interestRate: "",
  monthlyPayment: "",
  maturityDate: "",
  memo: "",
});

export function FinanceAssetsTab({
  assets,
  onAddAsset,
  onUpdateAsset,
  onDeleteAsset,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<FinanceAsset | null>(null);
  const [form, setForm] = useState<AssetFormState>(() => createInitialForm());

  const patchForm = (patch: Partial<AssetFormState>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  const { totalSavings, totalInsurance, totalRealEstate, totalLoans, netWorth } = useMemo(() => {
    let savings = 0;
    let insurance = 0;
    let realEstate = 0;
    let loans = 0;

    assets.forEach((a) => {
      const bal = a.currentBalance || 0;
      if (a.type === "savings") savings += bal;
      else if (a.type === "insurance") insurance += bal;
      else if (a.type === "real_estate") realEstate += bal;
      else if (a.type === "loan") loans += bal;
    });

    return {
      totalSavings: savings,
      totalInsurance: insurance,
      totalRealEstate: realEstate,
      totalLoans: loans,
      netWorth: savings + realEstate + insurance - loans,
    };
  }, [assets]);

  const handleOpenAdd = (type: AssetType = "savings") => {
    setEditingAsset(null);
    setForm(createInitialForm(type));
    setIsModalOpen(true);
  };

  const handleOpenEdit = (a: FinanceAsset) => {
    setEditingAsset(a);
    setForm({
      type: a.type,
      name: a.name,
      institution: a.institution || "",
      currentBalance: String(a.currentBalance),
      interestRate: a.interestRate ? String(a.interestRate) : "",
      monthlyPayment: a.monthlyPayment ? String(a.monthlyPayment) : "",
      maturityDate: a.maturityDate ? a.maturityDate.slice(0, 10) : "",
      memo: a.memo || "",
    });
    setIsModalOpen(true);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const balNum = Number(form.currentBalance);
    if (!form.name.trim() || isNaN(balNum) || balNum < 0) {
      toast.error("올바른 자산명과 금액을 입력해주세요.");
      return;
    }

    const payload: Partial<FinanceAsset> = {
      type: form.type,
      name: form.name.trim(),
      institution: form.institution.trim(),
      currentBalance: balNum,
      interestRate: form.interestRate ? Number(form.interestRate) : undefined,
      monthlyPayment: form.monthlyPayment ? Number(form.monthlyPayment) : undefined,
      maturityDate: form.maturityDate || undefined,
      memo: form.memo.trim(),
    };

    if (editingAsset?._id) {
      await onUpdateAsset(editingAsset._id, payload);
    } else {
      await onAddAsset(payload);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className="ui-caption text-on-surface-variant">종합 순자산</span>
            <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-on-surface mt-0.5">
              ₩{netWorth.toLocaleString()}
            </div>
            <p className="ui-caption text-on-surface-variant mt-1">
              (저축·예적금 + 부동산 + 보험) - (대출 및 총부채)
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleOpenAdd("savings")}
            className="ui-button flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-xs sm:text-sm hover:opacity-90 cursor-pointer transition-opacity shrink-0"
          >
            <Plus size={15} />
            <span>새 자산 / 부채 등록</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-outline-variant border-t border-outline-variant pt-4 text-xs">
          <div className="pr-3 py-2 sm:py-0">
            <div className="flex items-center gap-1.5 text-on-surface-variant">
              <PiggyBank size={14} className="text-emerald-500" />
              <span>저축 / 예적금</span>
            </div>
            <div className="font-mono font-bold tabular-nums text-sm text-on-surface mt-1">
              ₩{totalSavings.toLocaleString()}
            </div>
          </div>

          <div className="px-0 sm:px-4 py-2 sm:py-0">
            <div className="flex items-center gap-1.5 text-on-surface-variant">
              <Building size={14} className="text-sky-500" />
              <span>부동산 자산</span>
            </div>
            <div className="font-mono font-bold tabular-nums text-sm text-on-surface mt-1">
              ₩{totalRealEstate.toLocaleString()}
            </div>
          </div>

          <div className="pr-3 sm:px-4 py-2 sm:py-0">
            <div className="flex items-center gap-1.5 text-on-surface-variant">
              <ShieldCheck size={14} className="text-primary" />
              <span>보험 보장자산</span>
            </div>
            <div className="font-mono font-bold tabular-nums text-sm text-on-surface mt-1">
              ₩{totalInsurance.toLocaleString()}
            </div>
          </div>

          <div className="px-0 sm:pl-4 py-2 sm:py-0">
            <div className="flex items-center gap-1.5 text-on-surface-variant">
              <CreditCard size={14} className="text-rose-500" />
              <span>대출 / 총부채</span>
            </div>
            <div className="font-mono font-bold tabular-nums text-sm text-rose-500 mt-1">
              -₩{totalLoans.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      <LoanSimulator />

      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-outline-variant">
          <h3 className="ui-section-title text-on-surface">
            보유 자산 및 부채 목록 ({assets.length}개)
          </h3>
          <button
            type="button"
            onClick={() => handleOpenAdd("savings")}
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Plus size={13} />
            <span>자산 추가</span>
          </button>
        </div>

        {assets.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Wallet className="w-10 h-10 text-on-surface-variant/40 mx-auto" />
            <p className="ui-card-title text-sm text-on-surface-variant">
              등록된 자산이 없습니다.
            </p>
            <p className="ui-caption text-on-surface-variant/70">
              저축, 예적금, 보험, 대출 등을 등록해 순자산 흐름을 관리해보세요.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {assets.map((a) => {
              const isLoan = a.type === "loan";
              const isSavings = a.type === "savings";
              const isInsurance = a.type === "insurance";

              return (
                <div
                  key={a._id}
                  className="p-3.5 rounded-lg bg-surface-container-low border border-outline-variant/60 hover:border-primary/40 transition-colors flex items-start justify-between gap-3 group"
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isLoan
                          ? "bg-rose-500/10 text-rose-500"
                          : isSavings
                          ? "bg-emerald-500/10 text-emerald-500"
                          : isInsurance
                          ? "bg-primary/10 text-primary"
                          : "bg-sky-500/10 text-sky-500"
                      }`}
                    >
                      {isLoan ? (
                        <CreditCard size={16} />
                      ) : isSavings ? (
                        <PiggyBank size={16} />
                      ) : isInsurance ? (
                        <ShieldCheck size={16} />
                      ) : (
                        <Building size={16} />
                      )}
                    </div>

                    <div className="space-y-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-sm text-on-surface truncate">
                          {a.name}
                        </span>
                        {a.institution && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant font-medium">
                            {a.institution}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                        {a.interestRate !== undefined && <span>금리: {a.interestRate}%</span>}
                        {a.monthlyPayment !== undefined && (
                          <span>월납: ₩{a.monthlyPayment.toLocaleString()}</span>
                        )}
                      </div>

                      {a.memo && (
                        <p className="text-[11px] text-on-surface-variant/80 truncate">{a.memo}</p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`font-mono font-bold tabular-nums text-sm sm:text-base ${
                        isLoan ? "text-rose-500" : "text-on-surface"
                      }`}
                    >
                      {isLoan ? "-" : ""}₩{a.currentBalance.toLocaleString()}
                    </div>

                    <div className="flex items-center justify-end gap-1 mt-1 opacity-70 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(a)}
                        className="p-1 rounded text-on-surface-variant hover:text-primary transition-colors cursor-pointer"
                        title="수정"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await alertModal.confirm({
                            title: "자산 / 부채 삭제",
                            message: `"${a.name}" 항목을 삭제하시겠습니까?`,
                            confirmText: "삭제",
                            cancelText: "취소",
                            isDestructive: true,
                          });
                          if (ok) onDeleteAsset(a._id);
                        }}
                        className="p-1 rounded text-on-surface-variant hover:text-rose-500 transition-colors cursor-pointer"
                        title="삭제"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <FinanceAssetFormModal
        isOpen={isModalOpen}
        editingAsset={editingAsset}
        form={form}
        onClose={() => setIsModalOpen(false)}
        onChange={patchForm}
        onSubmit={handleSubmitForm}
      />
    </div>
  );
}
