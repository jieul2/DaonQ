import { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { MyQuestionsView } from "@/components/exam/my/MyQuestionsView";

export default function MyQuestionsPage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="min-h-[60vh] flex items-center justify-center text-on-surface-variant text-sm">
            내 문제 관리 화면 로딩 중...
          </div>
        }
      >
        <MyQuestionsView />
      </Suspense>
    </AppShell>
  );
}
