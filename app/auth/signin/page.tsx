"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMounted } from "@/lib/hooks/useMounted";
import { Loader2 } from "lucide-react";

function SignInContent() {
  const mounted = useMounted();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();

  const rawCallbackUrl = searchParams.get("callbackUrl");
  const callbackUrl =
    !rawCallbackUrl || rawCallbackUrl.startsWith("/auth")
      ? "/"
      : rawCallbackUrl;

  useEffect(() => {
    if (status === "authenticated") {
      router.replace(callbackUrl);
    }
  }, [status, callbackUrl, router]);

  if (!mounted) return null;

  if (status === "authenticated") {
    return (
      <main className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <Loader2 className="w-6 h-6 animate-spin text-primary mb-3" />
        <p className="text-sm font-medium text-on-surface">로그인이 확인되었습니다</p>
        <p className="ui-caption mt-1">잠시 후 작업 공간으로 이동합니다.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background flex flex-col justify-between p-6 sm:p-10">
      <div className="flex items-center justify-between max-w-5xl w-full mx-auto">
        <Link href="/" className="inline-flex items-center gap-2 text-on-surface hover:opacity-80 transition-opacity">
          <Image src="/icon-192x192.png" alt="다온큐" width={26} height={26} unoptimized className="logo-light" />
          <Image src="/icon-192x192-dark.png" alt="다온큐" width={26} height={26} unoptimized className="logo-dark" />
          <span className="text-sm font-bold tracking-tight">다온큐</span>
        </Link>
      </div>

      <section className="w-full max-w-sm mx-auto py-12 space-y-8">
        <div className="space-y-2.5 text-center sm:text-left">
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">
            다온큐에 로그인
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            기출문제, 암기장, 일정, 기록을 하나의 작업 공간에서 이어서 관리하세요.
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl })}
            className="w-full flex items-center justify-center gap-2.5 bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant text-on-surface font-semibold py-3 px-4 rounded-md transition-colors cursor-pointer text-sm"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Google 계정으로 계속하기</span>
          </button>

          <button
            type="button"
            onClick={() => signIn("kakao", { callbackUrl })}
            className="w-full flex items-center justify-center gap-2.5 bg-[#FEE500] hover:bg-[#FDD835] text-[#191919] font-semibold py-3 px-4 rounded-md transition-colors cursor-pointer text-sm"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 3C6.48 3 2 6.58 2 11c0 2.84 1.84 5.32 4.62 6.74-.15.54-.56 1.96-.64 2.27-.1.38.14.38.3.26.12-.09 1.95-1.33 2.74-1.87.65.1 1.32.15 1.98.15 5.52 0 10-3.58 10-8s-4.48-8-10-8z" />
            </svg>
            <span>카카오 계정으로 계속하기</span>
          </button>
        </div>

        <p className="text-xs text-on-surface-variant leading-relaxed text-center sm:text-left">
          계속 진행하면{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-on-surface transition-colors">
            이용약관
          </Link>{" "}
          및{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-on-surface transition-colors">
            개인정보처리방침
          </Link>
          에 동의하게 됩니다.
        </p>
      </section>

      <footer className="max-w-5xl w-full mx-auto flex items-center justify-between text-xs text-on-surface-variant pt-4 border-t border-outline-variant/60">
        <span>다온큐 (DaonQ)</span>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="hover:text-on-surface transition-colors">이용약관</Link>
          <Link href="/privacy" className="hover:text-on-surface transition-colors">개인정보처리방침</Link>
        </div>
      </footer>
    </main>
  );
}

export default function CustomSignInPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-on-surface-variant text-sm">
          로딩 중...
        </div>
      }
    >
      <SignInContent />
    </Suspense>
  );
}
