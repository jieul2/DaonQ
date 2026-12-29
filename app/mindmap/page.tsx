"use client";

import React, { Suspense } from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

const MindmapView = dynamic(
  () => import("@/components/mindmap/MindmapView").then((m) => m.MindmapView),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-on-surface-variant">
        <Loader2 size={24} className="animate-spin text-primary" />
        <span className="ui-caption">마인드맵 로딩 중...</span>
      </div>
    ),
  }
);

export default function MindmapPage() {
  return (
    <AppShell>
      <Suspense fallback={null}>
        <MindmapView />
      </Suspense>
    </AppShell>
  );
}
