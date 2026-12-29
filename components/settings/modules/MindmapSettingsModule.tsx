"use client";

import React from "react";

export function MindmapSettingsModule() {
  return (
    <div className="w-full space-y-3">
      <div className="pb-3 border-b border-outline-variant space-y-0.5">
        <h2 className="ui-section-title text-on-surface">마인드맵</h2>
        <p className="ui-caption text-on-surface-variant">
          개념 정리 마인드맵 노드의 자동 정렬 및 배경 격자를 설정합니다.
        </p>
      </div>
      <p className="ui-caption text-on-surface-variant">
        추가 설정 옵션이 준비되면 이곳에 표시됩니다.
      </p>
    </div>
  );
}
