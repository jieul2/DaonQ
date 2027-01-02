"use client";

import React, { useState } from "react";
import { Info } from "lucide-react";

interface ICloudConnectFormProps {
  appleId: string;
  appPassword: string;
  connectError: string;
  isConnecting: boolean;
  isReconnectingMode: boolean;
  onAppleIdChange: (value: string) => void;
  onAppPasswordChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancelReconnect: () => void;
}

export function ICloudConnectForm({
  appleId,
  appPassword,
  connectError,
  isConnecting,
  isReconnectingMode,
  onAppleIdChange,
  onAppPasswordChange,
  onSubmit,
  onCancelReconnect,
}: ICloudConnectFormProps) {
  const [showSetupGuide, setShowSetupGuide] = useState(false);

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div>
        <label
          htmlFor="icloud-apple-id"
          className="block text-xs font-medium text-on-surface mb-1"
        >
          Apple ID (이메일)
        </label>
        <input
          id="icloud-apple-id"
          type="email"
          value={appleId}
          onChange={(e) => onAppleIdChange(e.target.value)}
          placeholder="example@icloud.com"
          autoComplete="username"
          className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
          required
        />
      </div>

      <div>
        <label
          htmlFor="icloud-app-password"
          className="block text-xs font-medium text-on-surface mb-1"
        >
          앱 전용 암호
        </label>
        <input
          id="icloud-app-password"
          type="password"
          value={appPassword}
          onChange={(e) => onAppPasswordChange(e.target.value)}
          placeholder="xxxx-xxxx-xxxx-xxxx"
          autoComplete="off"
          className="w-full px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-sm text-on-surface focus:outline-none focus:border-primary"
          required
        />
        <p className="ui-caption mt-1">
          암호는 서버에 AES-256-GCM으로 암호화되어 저장됩니다.
        </p>
      </div>

      {connectError && (
        <p className="text-xs text-error bg-error-container/50 border border-error/25 rounded-md px-3 py-2">
          {connectError}
        </p>
      )}

      <div className="flex items-center gap-2 pt-1">
        {isReconnectingMode && (
          <button
            type="button"
            onClick={onCancelReconnect}
            className="ui-button px-3.5 py-2 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer"
          >
            취소
          </button>
        )}
        <button
          type="submit"
          disabled={isConnecting}
          className="flex-1 ui-button py-2 px-4 rounded-md bg-primary hover:opacity-90 text-on-primary cursor-pointer disabled:opacity-60"
        >
          {isConnecting ? "연결 확인 중..." : "iCloud 캘린더 연결"}
        </button>
      </div>

      <button
        type="button"
        onClick={() => setShowSetupGuide((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2 rounded-md border border-outline-variant text-xs text-on-surface-variant hover:text-on-surface cursor-pointer"
      >
        <span className="flex items-center gap-1.5 font-medium">
          <Info size={13} className="text-primary" />
          <span>앱 전용 암호 발급 방법</span>
        </span>
        <span>{showSetupGuide ? "접기" : "보기"}</span>
      </button>

      {showSetupGuide && (
        <ol className="p-3 rounded-md bg-surface-container-low border border-outline-variant text-xs text-on-surface-variant space-y-1 list-decimal list-inside leading-relaxed">
          <li>
            <a
              href="https://account.apple.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              account.apple.com
            </a>
            에 Apple ID로 로그인 (2단계 인증 필수)
          </li>
          <li>로그인 및 보안 → 앱 전용 암호</li>
          <li>이름(예: DaonQ) 입력 후 암호 생성</li>
          <li>발급된 16자리 암호를 위 칸에 입력</li>
        </ol>
      )}
    </form>
  );
}
