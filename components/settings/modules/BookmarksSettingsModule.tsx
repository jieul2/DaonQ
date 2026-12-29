"use client";

import React from "react";

export function BookmarksSettingsModule() {
  return (
    <div className="w-full space-y-3">
      <div className="pb-3 border-b border-outline-variant space-y-0.5">
        <h2 className="ui-section-title text-on-surface">북마크</h2>
        <p className="ui-caption text-on-surface-variant">
          자주 방문하는 학습 링크 및 즐겨찾기 폴더를 관리합니다.
        </p>
      </div>
      <p className="ui-caption text-on-surface-variant">
        추가 설정 옵션이 준비되면 이곳에 표시됩니다.
      </p>
    </div>
  );
}
