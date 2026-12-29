"use client";

import React, { Suspense } from "react";
import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";

const MarkdownStudioView = dynamic(
  () =>
    import("@/components/markdown/MarkdownStudioView").then(
      (m) => m.MarkdownStudioView
    ),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-on-surface-variant">
        <Loader2 size={26} className="animate-spin text-primary" />
        <span className="ui-caption">마크다운 스튜디오 로딩 중...</span>
      </div>
    ),
  }
);

export default function MarkdownStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-background text-on-surface">
          <Loader2 size={28} className="animate-spin text-primary" />
          <span className="ui-caption">마크다운 스튜디오 로딩 중...</span>
        </div>
      }
    >
      <AppShell>
        <MarkdownStudioView />
      </AppShell>
    </Suspense>
  );
}
