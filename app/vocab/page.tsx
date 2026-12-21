"use client";

import React, { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { VocabView } from "@/components/vocab/VocabView";

export default function VocabPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-on-surface">
          <Loader2 size={28} className="animate-spin text-primary" />
          <span className="ui-caption">영단어 암기장 로딩 중...</span>
        </div>
      }
    >
      <AppShell>
        <VocabView />
      </AppShell>
    </Suspense>
  );
}
