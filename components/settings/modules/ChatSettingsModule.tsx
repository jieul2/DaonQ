"use client";

import React from "react";

export function ChatSettingsModule() {
  return (
    <div className="w-full space-y-3">
      <div className="pb-3 border-b border-outline-variant space-y-0.5">
        <h2 className="ui-section-title text-on-surface">채팅</h2>
        <p className="ui-caption text-on-surface-variant">
          메시지 전송 단축키 및 알림음을 설정합니다.
        </p>
      </div>
      <p className="ui-caption text-on-surface-variant">
        추가 설정 옵션이 준비되면 이곳에 표시됩니다.
      </p>
    </div>
  );
}
