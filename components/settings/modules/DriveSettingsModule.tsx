"use client";

import React from "react";

export function DriveSettingsModule() {
  return (
    <div className="w-full space-y-3">
      <div className="pb-3 border-b border-outline-variant space-y-0.5">
        <h2 className="ui-section-title text-on-surface">드라이브</h2>
        <p className="ui-caption text-on-surface-variant">
          다온큐 전용 폴더에 기출 모의고사 PDF 및 학습 자료를 보관합니다.
        </p>
      </div>
      <p className="ui-caption text-on-surface-variant">
        추가 설정 옵션이 준비되면 이곳에 표시됩니다.
      </p>
    </div>
  );
}
