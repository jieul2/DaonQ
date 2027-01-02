"use client";

import React, { useEffect, useState } from "react";
import { X, Trash2, ExternalLink } from "lucide-react";
import {
  CalendarCategory,
  CalendarCategoryPreferences,
  CalendarEvent,
  DEFAULT_CATEGORIES,
  getLocalDateKey,
  formatDateKey,
  getLocalTimeStr,
} from "./calendarTypes";
import { alertModal } from "@/lib/alert";
import { toast } from "@/lib/toast";

interface EventFormModalProps {
  initialDate?: Date;
  event?: CalendarEvent | null;
  icloudCategories?: CalendarCategory[];
  defaultCategories?: CalendarCategory[];
  categoryPrefs?: CalendarCategoryPreferences;
  defaultICloudCalendarUrl?: string;
  onClose: () => void;
  onSave: (eventData: Partial<CalendarEvent>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function EventFormModal({
  initialDate,
  event,
  icloudCategories = [],
  defaultCategories = DEFAULT_CATEGORIES,
  categoryPrefs,
  defaultICloudCalendarUrl,
  onClose,
  onSave,
  onDelete,
}: EventFormModalProps) {
  const defaultDateStr = initialDate ? formatDateKey(initialDate) : formatDateKey(new Date());
  const writableICloudCats = icloudCategories.filter((c) => !c.readOnly);
  const defaultICloudCat =
    !event && writableICloudCats.length > 0
      ? writableICloudCats.find((c) => c.icloudCalendarUrl === defaultICloudCalendarUrl) ||
        writableICloudCats[0]
      : undefined;

  const [title, setTitle] = useState(event?.title || "");
  const [description, setDescription] = useState(event?.description || "");
  const [location, setLocation] = useState(event?.location || "");
  const [recurrence, setRecurrence] = useState(event?.recurrence || "none");
  const [startDate, setStartDate] = useState(
    event?.startDate ? getLocalDateKey(event.startDate) : defaultDateStr
  );
  const [startTime, setStartTime] = useState(
    event && !event.allDay ? getLocalTimeStr(event.startDate) || "09:00" : "09:00"
  );
  const [endDate, setEndDate] = useState(
    event?.endDate ? getLocalDateKey(event.endDate) : defaultDateStr
  );
  const [endTime, setEndTime] = useState(
    event && !event.allDay ? getLocalTimeStr(event.endDate) || "10:00" : "10:00"
  );
  const [allDay, setAllDay] = useState(event?.allDay ?? true);
  const [isDday, setIsDday] = useState(Boolean(event?.isDday));
  const [category, setCategory] = useState(
    event?.category || defaultICloudCat?.id || "work"
  );
  const [color, setColor] = useState(
    event?.color || defaultICloudCat?.color || "#d97706"
  );
  const [icloudCalendarUrl, setICloudCalendarUrl] = useState(
    event?.icloudCalendarUrl || defaultICloudCat?.icloudCalendarUrl || ""
  );
  const [icloudCalendarName, setICloudCalendarName] = useState(
    event?.icloudCalendarName || defaultICloudCat?.icloudCalendarName || ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (new Date(endDate).getTime() < new Date(startDate).getTime()) {
      toast.warning("종료일은 시작일 이후여야 합니다.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payloadStartDate = allDay
        ? new Date(`${startDate}T00:00:00`).toISOString()
        : new Date(`${startDate}T${startTime}:00`).toISOString();
      const payloadEndDate = allDay
        ? new Date(`${endDate}T23:59:59`).toISOString()
        : new Date(`${endDate}T${endTime}:00`).toISOString();

      await onSave({
        ...(event?._id ? { _id: event._id } : {}),
        title: title.trim(),
        description: description.trim(),
        location: location.trim(),
        recurrence,
        startDate: payloadStartDate,
        endDate: payloadEndDate,
        allDay,
        isDday,
        category,
        color,
        ...(icloudCalendarUrl
          ? { icloudCalendarUrl, icloudCalendarName }
          : !event?.icloudUid
          ? { icloudCalendarUrl: undefined, icloudCalendarName: undefined }
          : {}),
      });
      toast.success(event?._id ? "일정을 수정했습니다." : "일정을 등록했습니다.");
      onClose();
    } catch {
      toast.error("저장 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!event?._id || !onDelete) return;
    const ok = await alertModal.confirm("이 일정을 삭제하시겠습니까?", "일정 삭제");
    if (!ok) return;
    setIsSubmitting(true);
    try {
      await onDelete(event._id);
      toast.success("일정을 삭제했습니다.");
      onClose();
    } catch {
      toast.error("삭제 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-outline-variant bg-surface-container-lowest p-5 shadow-md space-y-4 text-on-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-3">
          <h3 className="text-base font-semibold text-on-surface">
            {event ? "일정 수정" : "새 일정"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div>
            <label
              htmlFor="event-title"
              className="block text-xs font-medium text-on-surface-variant mb-1"
            >
              제목
            </label>
            <input
              id="event-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="일정 제목"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-on-surface-variant">일시</span>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs text-on-surface-variant">
                  <input
                    type="checkbox"
                    checked={isDday}
                    onChange={(e) => setIsDday(e.target.checked)}
                    className="w-3.5 h-3.5 accent-primary cursor-pointer"
                  />
                  <span>D-Day 표시</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs text-on-surface-variant">
                  <input
                    type="checkbox"
                    checked={allDay}
                    onChange={(e) => setAllDay(e.target.checked)}
                    className="w-3.5 h-3.5 accent-primary cursor-pointer"
                  />
                  <span>종일</span>
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1.5">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  aria-label="시작일"
                  className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface tabular-nums focus:outline-none focus:border-primary"
                  required
                />
                {!allDay && (
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    aria-label="시작 시간"
                    className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface tabular-nums focus:outline-none focus:border-primary"
                    required
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  aria-label="종료일"
                  className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface tabular-nums focus:outline-none focus:border-primary"
                  required
                />
                {!allDay && (
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    aria-label="종료 시간"
                    className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface tabular-nums focus:outline-none focus:border-primary"
                    required
                  />
                )}
              </div>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-on-surface-variant mb-1.5">분류</span>
            {icloudCategories.length > 0 && (
              <div className="mb-2 space-y-1.5">
                <span className="block text-[11px] text-on-surface-variant">
                  iCloud 캘린더 (선택한 캘린더·색상으로 저장 및 이동)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {icloudCategories.map((cat) => {
                    const isSelected =
                      category === cat.id ||
                      (event?.source === "icloud" &&
                        category === "personal" &&
                        icloudCalendarUrl === cat.icloudCalendarUrl);
                    const isDisabled = Boolean(cat.readOnly && !isSelected);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => {
                          if (isDisabled) return;
                          setCategory(cat.id);
                          setColor(cat.color);
                          setICloudCalendarUrl(cat.icloudCalendarUrl || "");
                          setICloudCalendarName(cat.icloudCalendarName || "");
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors ${
                          isSelected
                            ? "border-primary bg-primary/10 text-primary font-medium"
                            : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
                        } ${isDisabled ? "opacity-45 cursor-not-allowed" : "cursor-pointer"}`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span>{cat.label}</span>
                        {cat.readOnly && <span className="text-[11px] opacity-75">읽기 전용</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {defaultCategories.length > 0 && (
              <div className={icloudCategories.length > 0 ? "pt-2 border-t border-outline-variant/60 space-y-1.5" : ""}>
                {icloudCategories.length > 0 && (
                  <span className="block text-[11px] text-on-surface-variant">
                    {categoryPrefs?.syncBuiltinCategoriesToICloud
                      ? `다온큐 기본 분류 → '${categoryPrefs.builtinICloudCalendarName || "기본"}' iCloud 캘린더로 전송${categoryPrefs.prefixBuiltinCategoryTag ? " ([분류:이름] 표시)" : ""}`
                      : "다온큐 기본 분류 (다온큐에만 저장 · iCloud 전송 안 함)"}
                  </span>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {defaultCategories.map((cat) => {
                    const isSelected =
                      category === cat.id &&
                      !(event?.source === "icloud" && cat.id === "personal" && icloudCalendarUrl);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setCategory(cat.id);
                          setColor(cat.color);
                          if (!event?.icloudUid) {
                            setICloudCalendarUrl("");
                            setICloudCalendarName("");
                          }
                        }}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                          isSelected
                            ? "border-primary bg-primary/10 text-primary font-medium"
                            : "border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:text-on-surface"
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="event-location"
                className="block text-xs font-medium text-on-surface-variant mb-1"
              >
                장소 (선택)
              </label>
              <input
                id="event-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="장소"
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"
              />
            </div>

            <div>
              <label
                htmlFor="event-recurrence"
                className="block text-xs font-medium text-on-surface-variant mb-1"
              >
                반복
              </label>
              <select
                id="event-recurrence"
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value)}
                className="w-full px-2.5 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="none">반복 안 함</option>
                <option value="daily">매일</option>
                <option value="weekly">매주</option>
                <option value="monthly">매월</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="event-desc"
              className="block text-xs font-medium text-on-surface-variant mb-1"
            >
              메모 (선택)
            </label>
            <textarea
              id="event-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="일정 메모"
              rows={2}
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 resize-none"
            />
          </div>

          {event?.googleEventType && event.googleEventType !== "default" && (
            <p className="text-xs px-3 py-2 rounded-md bg-surface-container-low border border-outline-variant text-on-surface-variant">
              Google 특수 일정은 다온큐에만 저장됩니다.
            </p>
          )}

          {event?.source === "icloud" && (
            <p className="text-[11px] text-on-surface-variant">
              iCloud 캘린더 연동 일정{event.icloudCalendarName ? ` · ${event.icloudCalendarName}` : ""}
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-3 border-t border-outline-variant">
            <div className="flex items-center gap-1">
              {event?.googleHtmlLink && (
                <a
                  href={event.googleHtmlLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 text-on-surface-variant hover:text-primary hover:bg-surface-container-low rounded-md transition-colors"
                  title="Google 캘린더에서 보기"
                  aria-label="Google 캘린더에서 보기"
                >
                  <ExternalLink size={14} />
                </a>
              )}
              {event?._id && onDelete && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={isSubmitting}
                  className="p-1.5 text-on-surface-variant hover:text-error hover:bg-error/10 rounded-md transition-colors cursor-pointer"
                  title="삭제"
                  aria-label="일정 삭제"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="ui-button px-3.5 py-2 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="ui-button px-4 py-2 rounded-md bg-primary hover:opacity-90 text-on-primary cursor-pointer"
              >
                {isSubmitting ? "저장 중..." : event ? "저장" : "등록"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
