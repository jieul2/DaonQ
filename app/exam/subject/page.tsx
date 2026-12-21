"use client";

import { Suspense } from "react";
import { usePathname } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { SubjectSelectionWorkspace } from "@/components/exam/subject/SubjectSelectionWorkspace";

function SubjectSelectionWrapper() {
  const pathname = usePathname();
  return <SubjectSelectionWorkspace key={pathname} />;
}

export default function SubjectSelectionPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="min-h-[50vh] flex items-center justify-center text-on-surface-variant">
            로딩 중...
          </div>
        }
      >
        <SubjectSelectionWrapper />
      </Suspense>
    </AppShell>
  );
}
