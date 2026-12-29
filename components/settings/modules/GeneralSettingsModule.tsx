"use client";

import React, { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useTheme } from "next-themes";
import { LogOut, Moon, Sun } from "lucide-react";
import { SwitchToggle } from "../common/SwitchToggle";
import { useSettings } from "../SettingsContext";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { getDaonqStorage } from "@/lib/storage";

export function GeneralSettingsModule() {
  const { data: session } = useSession();
  const { markSaved } = useSettings();

  const userEmail = session?.user?.email || "로그인되지 않음";
  const userName =
    session?.user?.name || (session?.user?.email ? session.user.email.split("@")[0] : "사용자");

  const [discoverable, setDiscoverable] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const saved = getDaonqStorage("daonq_settings_discoverable");
      if (saved !== null) return saved === "true";
    }
    return true;
  });

  const [emailUpdates, setEmailUpdates] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const saved = getDaonqStorage("daonq_settings_email_updates");
      if (saved !== null) return saved === "true";
    }
    return false;
  });

  const [language, setLanguage] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return getDaonqStorage("daonq_settings_language") || "ko";
    }
    return "ko";
  });

  const [defaultQuestionCount, setDefaultQuestionCount] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return getDaonqStorage("daonq_default_question_count") || "20";
    }
    return "20";
  });

  const [defaultUnsolvedOnly, setDefaultUnsolvedOnly] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return getDaonqStorage("daonq_default_unsolved_only") === "true";
    }
    return false;
  });

  const [defaultSequential, setDefaultSequential] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return getDaonqStorage("daonq_default_sequential") === "true";
    }
    return false;
  });

  const { theme, setTheme, resolvedTheme } = useTheme();
  const isDark = (resolvedTheme || theme) === "dark";

  const handleToggleDiscoverable = (val: boolean) => {
    setDiscoverable(val);
    if (typeof window !== "undefined") {
      localStorage.setItem("daonq_settings_discoverable", String(val));
    }
    markSaved();
    toast.success(val ? "검색 허용을 켰습니다." : "검색에서 숨김 처리했습니다.");
  };

  const handleToggleEmailUpdates = (val: boolean) => {
    setEmailUpdates(val);
    if (typeof window !== "undefined") {
      localStorage.setItem("daonq_settings_email_updates", String(val));
    }
    markSaved();
    toast.success(val ? "업데이트 메일 수신을 켰습니다." : "업데이트 메일 수신을 껐습니다.");
  };

  const handleChangeLanguage = (lang: string) => {
    setLanguage(lang);
    if (typeof window !== "undefined") {
      localStorage.setItem("daonq_settings_language", lang);
    }
    markSaved();
    toast.success(
      `언어를 '${lang === "ko" ? "한국어" : lang === "en" ? "English" : "日本語"}'로 바꿨습니다.`
    );
  };

  const handleChangeQuestionCount = (count: string) => {
    setDefaultQuestionCount(count);
    if (typeof window !== "undefined") {
      localStorage.setItem("daonq_default_question_count", count);
    }
    markSaved();
    toast.success(`기본 문항 수를 ${count === "all" ? "전체" : `${count}문제`}로 저장했습니다.`);
  };

  const handleToggleDefaultUnsolved = (val: boolean) => {
    setDefaultUnsolvedOnly(val);
    if (typeof window !== "undefined") {
      localStorage.setItem("daonq_default_unsolved_only", String(val));
    }
    markSaved();
    toast.success(val ? "안 푼 문제만 보기 기본 적용을 켰습니다." : "안 푼 문제만 보기 기본 적용을 껐습니다.");
  };

  const handleToggleDefaultSequential = (val: boolean) => {
    setDefaultSequential(val);
    if (typeof window !== "undefined") {
      localStorage.setItem("daonq_default_sequential", String(val));
    }
    markSaved();
    toast.success(val ? "번호순 출제 기본 적용을 켰습니다." : "번호순 출제 기본 적용을 껐습니다.");
  };

  const handleDisconnectGoogle = async () => {
    const ok = await alertModal.confirm({
      title: "Google 연동 해제",
      message: "Google 계정 연동을 해제하시겠습니까?",
      confirmText: "해제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!ok) return;
    markSaved();
    toast.success("Google 계정 연동을 해제했습니다.");
  };

  return (
    <div className="w-full divide-y divide-outline-variant">
      {/* 1. Google 계정 연동 */}
      <section className="pb-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="ui-card-title text-on-surface">Google 계정</h2>
              <span className="text-[11px] px-1.5 py-0.5 rounded-sm bg-surface-container-low text-on-surface-variant border border-outline-variant">
                연결됨
              </span>
            </div>
            <p className="text-xs text-on-surface-variant truncate">{userEmail}</p>
          </div>

          <button
            type="button"
            onClick={handleDisconnectGoogle}
            className="px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-xs font-medium text-on-surface transition-colors cursor-pointer shrink-0"
          >
            연동 해제
          </button>
        </div>

        <ul className="divide-y divide-outline-variant/50 text-xs">
          {[
            "캘린더 읽기",
            "캘린더 일정 만들기·수정",
            "드라이브(다온큐가 만든 파일만)",
            "연락처 읽기",
            "연락처 수정",
          ].map((perm) => (
            <li key={perm} className="py-1.5 flex items-center justify-between">
              <span className="text-on-surface">{perm}</span>
              <span className="text-primary font-medium">허용</span>
            </li>
          ))}
        </ul>

        <p className="ui-caption text-on-surface-variant leading-relaxed">
          캘린더·드라이브·연락처는 필요할 때 Google에서 직접 읽고 데이터베이스에 복사해 두지 않습니다.
        </p>
      </section>

      {/* 2. 검색 허용 */}
      <section className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0 flex-1">
          <h2 className="ui-card-title text-on-surface">다른 이용자에게 프로필 표시</h2>
          <p className="ui-caption text-on-surface-variant leading-relaxed">
            켜면 다른 이용자가 검색으로 {userName}님의 이름과 사진을 찾아 프로젝트에 초대할 수 있습니다.
          </p>
        </div>
        <SwitchToggle
          ariaLabel="다른 이용자에게 프로필 표시"
          checked={discoverable}
          onChange={handleToggleDiscoverable}
          activeLabel="표시"
          inactiveLabel="숨김"
        />
      </section>

      {/* 3. 업데이트 메일 */}
      <section className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0 flex-1">
          <h2 className="ui-card-title text-on-surface">업데이트 안내 메일</h2>
          <p className="ui-caption text-on-surface-variant leading-relaxed">
            새 기능과 변경 사항을 이메일로 받습니다. 광고 메일은 보내지 않습니다.
          </p>
        </div>
        <SwitchToggle
          ariaLabel="업데이트 안내 메일 수신"
          checked={emailUpdates}
          onChange={handleToggleEmailUpdates}
          activeLabel="수신"
          inactiveLabel="거부"
        />
      </section>

      {/* 4. 기출문제 기본값 */}
      <section className="py-6 space-y-4">
        <div className="space-y-0.5">
          <h2 className="ui-card-title text-on-surface">기출문제 풀이 기본값</h2>
          <p className="ui-caption text-on-surface-variant">
            한 번에 출제할 문항 수와 기본 필터를 정합니다.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "10", label: "10문제" },
            { id: "20", label: "20문제" },
            { id: "30", label: "30문제" },
            { id: "all", label: "전체" },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleChangeQuestionCount(opt.id)}
              className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer tabular-nums ${
                defaultQuestionCount === opt.id
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-on-surface">안 푼 문제만 보기</p>
              <p className="ui-caption text-on-surface-variant">풀이 기록이 없는 문제만 먼저 출제합니다.</p>
            </div>
            <SwitchToggle
              ariaLabel="안 푼 문제만 보기"
              checked={defaultUnsolvedOnly}
              onChange={handleToggleDefaultUnsolved}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-on-surface">번호순 출제</p>
              <p className="ui-caption text-on-surface-variant">섞지 않고 원래 번호 순서대로 표시합니다.</p>
            </div>
            <SwitchToggle
              ariaLabel="번호순 출제"
              checked={defaultSequential}
              onChange={handleToggleDefaultSequential}
            />
          </div>
        </div>
      </section>

      {/* 5. 화면 언어 */}
      <section className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="ui-card-title text-on-surface">화면 언어</h2>
          <p className="ui-caption text-on-surface-variant">앱 인터페이스에 표시할 언어입니다.</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {[
            { id: "ko", label: "한국어" },
            { id: "en", label: "English" },
            { id: "ja", label: "日本語" },
          ].map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => handleChangeLanguage(l.id)}
              className={`px-3 py-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer ${
                language === l.id
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-container-low"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </section>

      {/* 6. 테마 및 세션 */}
      <section className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="ui-card-title text-on-surface">화면 테마 및 계정</h2>
          <p className="ui-caption text-on-surface-variant">라이트·다크 모드를 전환하거나 로그아웃합니다.</p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              const nextTheme = isDark ? "light" : "dark";
              setTheme(nextTheme);
              toast.success(nextTheme === "dark" ? "다크 모드로 전환했습니다." : "라이트 모드로 전환했습니다.");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest hover:bg-surface-container-low text-on-surface border border-outline-variant text-xs font-medium transition-colors cursor-pointer"
          >
            {isDark ? (
              <>
                <Sun size={13} className="text-amber-500" />
                <span>라이트 모드</span>
              </>
            ) : (
              <>
                <Moon size={13} className="text-primary" />
                <span>다크 모드</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => signOut()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-lowest hover:bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface text-xs font-medium transition-colors cursor-pointer"
          >
            <LogOut size={13} />
            <span>로그아웃</span>
          </button>
        </div>
      </section>
    </div>
  );
}
