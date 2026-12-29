"use client";

import React, { Suspense } from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

const DrawingView = dynamic(
  () => import("@/components/drawing/DrawingView").then((m) => m.DrawingView),
  {
    ssr: false,
    loading: () => (
      <div className="w-full min-h-[600px] flex flex-col items-center justify-center gap-3">
        <Loader2 size={28} className="animate-spin text-primary" />
        <span className="ui-caption text-on-surface-variant">그림판 로딩 중...</span>
      </div>
    ),
  }
);

export default function DrawingPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="w-full min-h-[600px] flex flex-col items-center justify-center gap-3">
            <Loader2 size={28} className="animate-spin text-primary" />
            <span className="ui-caption text-on-surface-variant">그림판 로딩 중...</span>
          </div>
        }
      >
        <DrawingView />
      </Suspense>
    </AppShell>
  );
}
