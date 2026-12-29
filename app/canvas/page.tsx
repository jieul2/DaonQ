"use client";

import React, { Suspense } from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

const CanvasView = dynamic(
  () => import("@/components/canvas/CanvasView").then((m) => m.CanvasView),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-on-surface-variant">
        <Loader2 size={26} className="animate-spin text-primary" />
        <span className="ui-caption">캔버스 로딩 중...</span>
      </div>
    ),
  }
);

export default function CanvasPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-on-surface">
          <Loader2 size={28} className="animate-spin text-primary" />
          <span className="ui-caption">캔버스 로딩 중...</span>
        </div>
      }
    >
      <AppShell>
        <CanvasView />
      </AppShell>
    </Suspense>
  );
}
