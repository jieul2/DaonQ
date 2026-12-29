"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

const FinanceView = dynamic(
  () => import("@/components/finance/FinanceView").then((m) => m.FinanceView),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-on-surface-variant text-sm">
        <Loader2 size={24} className="animate-spin text-primary" />
        <span>스마트 가계부 로딩 중...</span>
      </div>
    ),
  }
);

export default function FinancePage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="min-h-[60vh] flex items-center justify-center text-on-surface-variant text-sm">
            스마트 가계부 로딩 중...
          </div>
        }
      >
        <FinanceView />
      </Suspense>
    </AppShell>
  );
}
