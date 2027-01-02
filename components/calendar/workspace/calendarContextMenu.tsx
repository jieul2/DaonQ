import React from "react";
import {
  Edit3,
  Copy,
  Trash2,
  CalendarPlus,
  Clock,
  CalendarDays,
  CalendarRange,
  List,
  ExternalLink,
  CloudUpload,
} from "lucide-react";
import type {
  ContextMenuHeader,
  ContextMenuSection,
} from "@/components/common/ContextMenu";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import {
  CalendarCategory,
  CalendarEvent,
  DEFAULT_CATEGORIES,
  findEventCategory,
  getEventColorStyles,
  formatDateKey,
  getLocalDateKey,
  parseDateOnly,
  getDaysDiff,
  getEventTimeDisplay,
} from "../calendarTypes";
import type { CalendarContextTarget } from "./types";
import { buildUpdatedDateRangeIso } from "./calendarLayout";

interface BuildCalendarContextMenuParams {
  target: CalendarContextTarget | null;
  isDark: boolean;
  icloudCategories?: CalendarCategory[];
  defaultCategories?: CalendarCategory[];
  eventsByDate: Map<string, CalendarEvent[]>;
  onSaveEvent: (eventData: Partial<CalendarEvent>) => Promise<void>;
  onDeleteEvent: (id: string) => Promise<void>;
  onOpenCreateModal: (date?: Date) => void;
  onOpenEditModal: (event: CalendarEvent) => void;
  onOpenDayList: (date: Date, dateKey: string) => void;
  onGoToday: () => void;
}

export function buildCalendarContextMenu({
  target,
  isDark,
  icloudCategories = [],
  defaultCategories = DEFAULT_CATEGORIES,
  eventsByDate,
  onSaveEvent,
  onDeleteEvent,
  onOpenCreateModal,
  onOpenEditModal,
  onOpenDayList,
  onGoToday,
}: BuildCalendarContextMenuParams): {
  header?: ContextMenuHeader;
  sections: ContextMenuSection[];
} {
  if (!target) return { sections: [] };

  if (target.kind === "event") {
    const evt = target.event;
    const startKey = getLocalDateKey(evt.startDate);
    const endKey = getLocalDateKey(evt.endDate);
    const durationDays = Math.max(1, getDaysDiff(startKey, endKey) + 1);
    const timeLabel = evt.allDay
      ? "종일"
      : getEventTimeDisplay(evt, true).timeText;
    const catInfo = findEventCategory(evt, icloudCategories);
    const styles = getEventColorStyles(evt.color, isDark);

    return {
      header: {
        title: evt.title || "제목 없는 일정",
        subtitle: evt.description?.trim() || undefined,
        badge: `${durationDays}일`,
        dotColor: styles.accentColor,
        metaChips: [
          {
            label: "기간",
            value:
              startKey === endKey
                ? startKey
                : `${startKey.slice(5)} ~ ${endKey.slice(5)}`,
          },
          { label: "구분", value: timeLabel },
          { label: "카테고리", value: catInfo?.label || "사용자 지정" },
          ...(evt.googleEventId
            ? [
                {
                  label: "연동",
                  value:
                    evt.googleEventType && evt.googleEventType !== "default"
                      ? "Google (읽기 전용)"
                      : "Google",
                },
              ]
            : []),
          ...(evt.source === "icloud" || evt.icloudUid
            ? [
                {
                  label: "연동",
                  value: evt.icloudCalendarName
                    ? `iCloud · ${evt.icloudCalendarName}`
                    : "iCloud",
                },
              ]
            : []),
        ],
      },
      sections: [
        {
          id: "event-color",
          items: [
            {
              type: "swatches",
              id: "bar-color-swatch",
              label: "띠 색상 / 카테고리 즉시 변경",
              activeId: catInfo?.id,
              options: (defaultCategories.length > 0 ? defaultCategories : icloudCategories).map((c) => ({
                id: c.id,
                label: c.label,
                color: c.color,
                onSelect: () => {
                  if (!evt._id) return;
                  onSaveEvent({
                    _id: evt._id,
                    color: c.color,
                    category: c.id,
                    ...(c.icloudCalendarUrl
                      ? {
                          icloudCalendarUrl: c.icloudCalendarUrl,
                          icloudCalendarName: c.icloudCalendarName,
                        }
                      : {}),
                  });
                  toast.success(`일정 색상을 '${c.label}'(으)로 변경했습니다.`);
                },
              })),
            },
          ],
        },
        {
          id: "event-quick-actions",
          title: "빠른 속성 조정",
          items: [
            {
              id: "toggle-all-day",
              label: evt.allDay
                ? "시간 지정 일정으로 전환"
                : "종일 일정으로 전환",
              icon: <Clock size={14} className="text-sky-500" />,
              onClick: () => {
                if (!evt._id) return;
                const nextAllDay = !evt.allDay;
                onSaveEvent({
                  _id: evt._id,
                  allDay: nextAllDay,
                  startDate: new Date(
                    nextAllDay ? `${startKey}T00:00:00` : `${startKey}T09:00:00`
                  ).toISOString(),
                  endDate: new Date(
                    nextAllDay ? `${endKey}T23:59:59` : `${endKey}T10:00:00`
                  ).toISOString(),
                });
                toast.success(
                  nextAllDay
                    ? "종일 일정으로 전환했습니다."
                    : "시간 지정(09:00~10:00)으로 전환했습니다."
                );
              },
            },
            {
              id: "extend-one-day",
              label: "종료일 +1일 연장",
              icon: <CalendarRange size={14} className="text-emerald-500" />,
              onClick: () => {
                if (!evt._id) return;
                const nextEnd = parseDateOnly(endKey);
                nextEnd.setDate(nextEnd.getDate() + 1);
                const nextEndKey = formatDateKey(nextEnd);
                const { startDate: nextStartIso, endDate: nextEndIso } =
                  buildUpdatedDateRangeIso(evt, startKey, nextEndKey);
                onSaveEvent({
                  _id: evt._id,
                  startDate: nextStartIso,
                  endDate: nextEndIso,
                });
                toast.success(`종료일을 ${nextEndKey}로 1일 연장했습니다.`);
              },
            },
            {
              id: "duplicate-event",
              label: "일정 복제",
              icon: <Copy size={14} className="text-primary" />,
              onClick: () => {
                onSaveEvent({
                  title: `${evt.title} (복사본)`,
                  description: evt.description || "",
                  location: evt.location || "",
                  recurrence: evt.recurrence || "none",
                  startDate: evt.startDate,
                  endDate: evt.endDate,
                  allDay: evt.allDay,
                  category: evt.category || "work",
                  color: evt.color || "#d97706",
                  ...(evt.icloudCalendarUrl
                    ? {
                        icloudCalendarUrl: evt.icloudCalendarUrl,
                        icloudCalendarName: evt.icloudCalendarName,
                      }
                    : {}),
                });
                toast.success("일정을 복제했습니다.");
              },
            },
          ],
        },
        {
          id: "event-edit-delete",
          items: [
            ...(evt.googleHtmlLink
              ? [
                  {
                    id: "open-google-calendar",
                    label: "Google 캘린더에서 열기",
                    icon: <ExternalLink size={14} className="text-sky-500" />,
                    onClick: () => {
                      if (evt.googleHtmlLink) {
                        window.open(
                          evt.googleHtmlLink,
                          "_blank",
                          "noopener,noreferrer"
                        );
                      }
                    },
                  },
                ]
              : []),
            ...(!evt.icloudUid && icloudCategories.some((c) => !c.readOnly)
              ? [
                  {
                    id: "send-to-icloud",
                    label: "iCloud로 전송",
                    icon: <CloudUpload size={14} className="text-primary" />,
                    onClick: async () => {
                      if (!evt._id) return;
                      const target = icloudCategories.find((c) => !c.readOnly);
                      if (!target?.icloudCalendarUrl) return;
                      await onSaveEvent({
                        _id: evt._id,
                        icloudCalendarUrl: target.icloudCalendarUrl,
                        icloudCalendarName: target.icloudCalendarName,
                        syncToICloud: true,
                      });
                      toast.success(`'${target.label}' 캘린더로 전송했습니다.`);
                    },
                  },
                ]
              : []),
            {
              id: "edit-event",
              label: "상세 수정 열기",
              icon: <Edit3 size={14} className="text-primary" />,
              variant: "primary",
              onClick: () => onOpenEditModal(evt),
            },
            {
              id: "delete-event",
              label: "일정 삭제",
              icon: <Trash2 size={14} />,
              variant: "danger",
              onClick: async () => {
                if (!evt._id) return;
                const ok = await alertModal.confirm(
                  `'${evt.title}' 일정을 삭제하시겠습니까?`,
                  "일정 삭제"
                );
                if (ok) {
                  await onDeleteEvent(evt._id);
                  toast.success("일정이 삭제되었습니다.");
                }
              },
            },
          ],
        },
      ],
    };
  }

  // 날짜 셀 우클릭 메뉴
  const dayEvents = eventsByDate.get(target.dateKey) || [];
  return {
    header: {
      title: target.dateKey,
      badge: `${dayEvents.length}개 일정`,
      subtitle:
        dayEvents.length > 0
          ? `대표: ${dayEvents[0].title}`
          : "등록된 일정이 없습니다",
    },
    sections: [
      {
        id: "day-actions",
        items: [
          {
            id: "create-on-day",
            label: "이 날짜에 새 일정 만들기",
            icon: <CalendarPlus size={14} className="text-primary" />,
            variant: "primary",
            onClick: () => onOpenCreateModal(target.date),
          },
          {
            id: "open-day-list",
            label: "이 날짜 상세 목록 보기",
            icon: <List size={14} />,
            onClick: () => onOpenDayList(target.date, target.dateKey),
          },
          {
            id: "jump-today",
            label: "오늘 날짜로 이동",
            icon: <CalendarDays size={14} />,
            onClick: onGoToday,
          },
        ],
      },
    ],
  };
}
