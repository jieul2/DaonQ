"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function InputEmailPage() {
  const { data: session, update } = useSession();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [isCodeSent, setIsCodeSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setErrorMsg("올바른 이메일 형식으로 입력해 주세요.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();

      if (res.ok) {
        setIsCodeSent(true);
        setSuccessMsg("인증 번호를 보냈습니다. 메일함을 확인해 주세요.");
      } else {
        setErrorMsg(data.error || "인증 번호를 보내지 못했습니다.");
      }
    } catch {
      setErrorMsg("서버와 통신하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || code.length !== 6) {
      setErrorMsg("6자리 인증 번호를 입력해 주세요.");
      return;
    }

    setIsLoading(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/auth/verify-email", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), code: code.trim() }),
      });

      const data = await res.json();

      if (res.ok) {
        await update({
          ...session,
          user: {
            ...session?.user,
            email: email.trim(),
          },
        });
        router.push("/");
        router.refresh();
      } else {
        setErrorMsg(data.error || "인증 번호가 일치하지 않습니다.");
      }
    } catch {
      setErrorMsg("서버와 통신하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex flex-col justify-between p-6 sm:p-10">
      <div className="flex items-center justify-between max-w-5xl w-full mx-auto">
        <Link href="/" className="inline-flex items-center gap-2 text-on-surface hover:opacity-80 transition-opacity">
          <Image src="/icon-192x192.png" alt="다온큐" width={26} height={26} unoptimized className="logo-light" />
          <Image src="/icon-192x192-dark.png" alt="다온큐" width={26} height={26} unoptimized className="logo-dark" />
          <span className="text-sm font-bold tracking-tight">다온큐</span>
        </Link>
      </div>

      <section className="w-full max-w-sm mx-auto py-12 space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-on-surface tracking-tight">
            이메일 인증
          </h1>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            계정 알림과 자료 공유를 위해 실제 사용하는 이메일 주소를 등록해 주세요.
          </p>
        </div>

        {!isCodeSent ? (
          <form onSubmit={handleSendCode} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="verify-email-input" className="block text-xs font-semibold text-on-surface">
                이메일 주소
              </label>
              <div className="flex gap-2">
                <input
                  id="verify-email-input"
                  type="email"
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="flex-1 min-w-0 px-3 py-2.5 bg-surface-container-lowest border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                  required
                />
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-3.5 py-2.5 bg-primary hover:opacity-90 disabled:opacity-50 text-on-primary font-semibold rounded-md transition-opacity text-xs cursor-pointer inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap"
                >
                  {isLoading && <Loader2 size={13} className="animate-spin" />}
                  <span>번호 받기</span>
                </button>
              </div>
            </div>

            {errorMsg && <p className="text-xs text-error font-medium">{errorMsg}</p>}
            {successMsg && <p className="text-xs text-primary font-medium">{successMsg}</p>}
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="space-y-4">
            <p className="text-xs text-on-surface-variant leading-relaxed px-3 py-2.5 rounded-md bg-surface-container-low border border-outline-variant">
              <span className="font-semibold text-on-surface">{email}</span>로 보낸 6자리 번호를 입력해 주세요.
            </p>

            <div className="space-y-1.5">
              <label htmlFor="verify-code-input" className="block text-xs font-semibold text-on-surface">
                인증 번호 6자리
              </label>
              <input
                id="verify-code-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full px-3 py-2.5 text-center tabular-nums text-lg font-semibold bg-surface-container-lowest border border-outline-variant rounded-md text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                required
              />
            </div>

            {errorMsg && <p className="text-xs text-error font-medium">{errorMsg}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsCodeSent(false);
                  setErrorMsg("");
                }}
                className="py-2.5 px-3.5 bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low text-on-surface font-medium rounded-md text-xs cursor-pointer transition-colors"
              >
                다시 입력
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-primary hover:opacity-90 disabled:opacity-50 text-on-primary font-semibold py-2.5 px-4 rounded-md transition-opacity text-sm cursor-pointer inline-flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> 확인 중
                  </>
                ) : (
                  <span>인증하고 시작</span>
                )}
              </button>
            </div>
          </form>
        )}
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
