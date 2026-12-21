"use client";

import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { ExamWorkspace } from "@/components/exam/ExamWorkspace";

export default function ExamPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="min-h-[60vh] flex items-center justify-center text-on-surface-variant text-sm">
            시험 문제를 불러오는 중...
          </div>
        }
      >
        <ExamWorkspace />
      </Suspense>
    </AppShell>
  );
}
