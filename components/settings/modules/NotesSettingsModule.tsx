"use client";

import React, { useState } from "react";
import { SwitchToggle } from "../common/SwitchToggle";
import { useSettings } from "../SettingsContext";
import { toast } from "@/lib/toast";

export function NotesSettingsModule() {
  const { markSaved } = useSettings();
  const [reminderEnabled, setReminderEnabled] = useState(true);

  return (
    <div className="w-full divide-y divide-outline-variant">
      <section className="pb-5 space-y-0.5">
        <h2 className="ui-section-title text-on-surface">노트 & 일기</h2>
        <p className="ui-caption text-on-surface-variant">
          학습 기록 및 일기 알림을 관리합니다.
        </p>
      </section>

      <section className="py-5 flex items-center justify-between gap-4">
        <div className="space-y-0.5">
          <p className="ui-card-title text-on-surface">학습 일기 하루 1회 알림</p>
          <p className="ui-caption text-on-surface-variant">
            매일 저녁 9시에 오늘의 회고 작성을 알려드립니다.
          </p>
        </div>
        <SwitchToggle
          ariaLabel="학습 일기 하루 1회 알림"
          checked={reminderEnabled}
          onChange={(val) => {
            setReminderEnabled(val);
            markSaved();
            toast.success("일기 알림 설정이 변경되었습니다.");
          }}
        />
      </section>
    </div>
  );
}
