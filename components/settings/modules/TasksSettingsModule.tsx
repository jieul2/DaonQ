"use client";

import React, { useState } from "react";
import { SwitchToggle } from "../common/SwitchToggle";
import { useSettings } from "../SettingsContext";
import { toast } from "@/lib/toast";

export function TasksSettingsModule() {
  const { markSaved } = useSettings();
  const [hideDone, setHideDone] = useState(true);

  return (
    <div className="w-full divide-y divide-outline-variant">
      <section className="pb-5 space-y-0.5">
        <h2 className="ui-section-title text-on-surface">할일</h2>
        <p className="ui-caption text-on-surface-variant">
          할일 목록 및 칸반 보드 기본 표시 옵션을 설정합니다.
        </p>
      </section>

      <section className="py-5 flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="ui-card-title text-on-surface">완료 보드 기본 숨김</p>
          <p className="ui-caption text-on-surface-variant">
            할일 페이지 접속 시 완료된 항목 칸을 기본으로 숨깁니다.
          </p>
        </div>
        <SwitchToggle
          ariaLabel="완료 보드 기본 숨김"
          checked={hideDone}
          onChange={(val) => {
            setHideDone(val);
            markSaved();
            toast.success("완료 보드 기본 표시 설정이 저장되었습니다.");
          }}
        />
      </section>
    </div>
  );
}
