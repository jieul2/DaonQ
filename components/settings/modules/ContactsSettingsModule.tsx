"use client";

import React from "react";

export function ContactsSettingsModule() {
  return (
    <div className="w-full space-y-3">
      <div className="pb-3 border-b border-outline-variant space-y-0.5">
        <h2 className="ui-section-title text-on-surface">연락처</h2>
        <p className="ui-caption text-on-surface-variant">
          스터디 팀원들을 로드맵에 초대하기 위한 주소록을 연동합니다.
        </p>
      </div>
      <p className="ui-caption text-on-surface-variant">
        추가 설정 옵션이 준비되면 이곳에 표시됩니다.
      </p>
    </div>
  );
}
