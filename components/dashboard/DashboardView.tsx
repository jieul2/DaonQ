"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  CheckSquare,
  Square,
  ChevronUp,
  ChevronDown,
  ExternalLink,
  EyeOff,
} from "lucide-react";
import { useMounted } from "@/lib/hooks/useMounted";
import {
  ContextMenu,
  type ContextMenuHeader,
  type ContextMenuSection,
} from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { CalendarEvent, compareEventsAllDayFirst, getLocalDateKey } from "@/components/calendar/calendarTypes";
import type { DashboardContextMenuData } from "./workspace/types";
import { getWidgetLink } from "./workspace/widgetMeta";
import { useDashboardWidgets } from "./workspace/useDashboardWidgets";
import { useDashboardTasks } from "./workspace/useDashboardTasks";
import { DashboardHeader } from "./workspace/DashboardHeader";
import { DashboardWidgetCard } from "./workspace/DashboardWidgetCard";
import {
  TodayScheduleWidget,
  UpcomingScheduleWidget,
  DdayWidget,
} from "./workspace/ScheduleWidgets";
import { MiniCalendarWidget } from "./workspace/MiniCalendarWidget";
import { TodayTasksWidget } from "./workspace/TodayTasksWidget";
import { WeatherWidget } from "./workspace/WeatherWidget";
import {
  BookmarksWidget,
  FavoriteNotesWidget,
  ProjectsWidget,
} from "./workspace/DataWidgets";
import { ChatWidget } from "./workspace/ChatWidget";
import { NotificationsWidget } from "./workspace/NotificationsWidget";

export type { WidgetItem } from "./workspace/types";

export function DashboardView() {
  const router = useRouter();
  const { data: session } = useSession();
  const mounted = useMounted();
  const userName = mounted
    ? session?.user?.name ||
      (session?.user?.email ? session.user.email.split("@")[0] : "게스트")
    : "게스트";

  const {
    widgets,
    visibleWidgets,
    isWidgetMenuOpen,
    setIsWidgetMenuOpen,
    widgetMenuRef,
    draggingWidgetId,
    dragOverWidgetId,
    handleDragStart,
    handleDragOver,
    handleDragEnd,
    handleDrop,
    handleToggleWidget,
    handleHideWidget,
    handleMoveWidgetInAll,
    handleMoveVisibleWidget,
  } = useDashboardWidgets();

  // 캘린더 일정 실데이터 로드
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>([]);
  useEffect(() => {
    let ignore = false;
    async function loadEvents() {
      try {
        const res = await fetch("/api/calendar");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data)) setCalendarEvents(data);
        }
      } catch (e) {
        console.error("Dashboard calendar fetch error:", e);
      }
    }
    loadEvents();
    return () => {
      ignore = true;
    };
  }, []);

  // 날짜 계산 (마운트 후 계산)
  const now = mounted ? new Date() : null;
  const hours = now ? now.getHours() : 19;
  const greeting =
    hours < 11 ? "좋은 아침이에요" : hours < 18 ? "즐거운 오후 보내세요" : "좋은 저녁이에요";
  const days = ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"];
  const currentDateStr = now
    ? `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 ${days[now.getDay()]}`
    : "2026년 11월 4일 수요일";
  const todayKey = now
    ? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
    : "2026-11-04";

  const {
    visibleDashboardTasks,
    taskCount,
    completionRate,
    newTaskInput,
    setNewTaskInput,
    handleAddTask,
    handleToggleTask,
  } = useDashboardTasks(session?.user?.email, todayKey);

  // 오늘 일정 필터링
  const todayEvents = useMemo(() => {
    return calendarEvents
      .filter((evt) => {
        const s = getLocalDateKey(evt.startDate);
        const e = getLocalDateKey(evt.endDate);
        return s <= todayKey && e >= todayKey;
      })
      .sort(compareEventsAllDayFirst);
  }, [calendarEvents, todayKey]);

  // 다가오는 일정 필터링
  const upcomingEvents = useMemo(() => {
    return calendarEvents
      .filter((evt) => getLocalDateKey(evt.startDate) > todayKey)
      .sort((a, b) => {
        const keyDiff = getLocalDateKey(a.startDate).localeCompare(getLocalDateKey(b.startDate));
        if (keyDiff !== 0) return keyDiff;
        return compareEventsAllDayFirst(a, b);
      });
  }, [calendarEvents, todayKey]);

  const {
    menuState: dashMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<DashboardContextMenuData>();

  const getDashContextMenuView = (): {
    header?: ContextMenuHeader;
    sections: ContextMenuSection[];
  } => {
    if (!dashMenuState) return { sections: [] };
    const target = dashMenuState.data;

    if (target.kind === "task") {
      const t = target.task;
      return {
        header: {
          title: t.text,
          badge: t.done ? "오늘 완료됨" : "할일 진행중",
        },
        sections: [
          {
            id: "dash-task-actions",
            items: [
              {
                id: "toggle-dash-task",
                label: t.done ? "미완료로 복원" : "완료 처리하기",
                icon: t.done ? (
                  <Square size={14} className="text-on-surface-variant" />
                ) : (
                  <CheckSquare size={14} className="text-primary" />
                ),
                variant: "primary",
                onClick: () => handleToggleTask(t.id),
              },
              {
                id: "open-tasks-planner",
                label: "할일 플래너 전체 보기",
                icon: <ExternalLink size={14} />,
                onClick: () => router.push("/tasks"),
              },
            ],
          },
        ],
      };
    }

    const { widget, index } = target;
    const link = getWidgetLink(widget.id);
    return {
      header: {
        title: widget.title,
        badge: `#${index + 1} / ${visibleWidgets.length}`,
        subtitle: "드래그하거나 우클릭 메뉴로 위젯을 관리하세요",
      },
      sections: [
        {
          id: "dash-widget-actions",
          items: [
            {
              id: "open-widget-page",
              label: "전체 페이지로 열기",
              icon: <ExternalLink size={14} className="text-primary" />,
              variant: "primary",
              onClick: () => router.push(link),
            },
            {
              id: "move-widget-up",
              label: "이전 위치로 이동",
              icon: <ChevronUp size={14} />,
              disabled: index === 0,
              onClick: () => handleMoveVisibleWidget(widget.id, "up"),
            },
            {
              id: "move-widget-down",
              label: "다음 위치로 이동",
              icon: <ChevronDown size={14} />,
              disabled: index === visibleWidgets.length - 1,
              onClick: () => handleMoveVisibleWidget(widget.id, "down"),
            },
            {
              id: "hide-widget",
              label: "대시보드에서 위젯 숨기기",
              icon: <EyeOff size={14} />,
              variant: "danger",
              onClick: () => handleHideWidget(widget.id),
            },
          ],
        },
      ],
    };
  };
  const dashContextMenuView = getDashContextMenuView();

  const renderWidgetContent = (widgetId: string) => {
    switch (widgetId) {
      case "today_schedule":
        return <TodayScheduleWidget events={todayEvents} />;
      case "mini_calendar":
        return <MiniCalendarWidget events={calendarEvents} />;
      case "upcoming_schedule":
        return <UpcomingScheduleWidget events={upcomingEvents} />;
      case "today_tasks":
        return (
          <TodayTasksWidget
            tasks={visibleDashboardTasks}
            newTaskInput={newTaskInput}
            setNewTaskInput={setNewTaskInput}
            onAddTask={handleAddTask}
            onToggleTask={handleToggleTask}
            onContextMenuTask={(e, task) => openContextMenu(e, { kind: "task", task })}
          />
        );
      case "dday":
        return <DdayWidget events={calendarEvents} />;
      case "bookmarks":
        return <BookmarksWidget />;
      case "weather":
        return <WeatherWidget />;
      case "favorite_notes":
        return <FavoriteNotesWidget />;
      case "projects":
        return <ProjectsWidget />;
      case "chat":
        return <ChatWidget />;
      case "notifications":
        return <NotificationsWidget />;
      default:
        return null;
    }
  };

  return (
    <div className="w-full space-y-5 text-on-surface select-none">
      {/* 최상단 대시보드 헤더 */}
      <DashboardHeader
        currentDateStr={currentDateStr}
        greeting={greeting}
        userName={userName}
        mounted={mounted}
        todayEventCount={todayEvents.length}
        taskCount={taskCount}
        completionRate={completionRate}
        widgets={widgets}
        visibleWidgetCount={visibleWidgets.length}
        isWidgetMenuOpen={isWidgetMenuOpen}
        setIsWidgetMenuOpen={setIsWidgetMenuOpen}
        widgetMenuRef={widgetMenuRef}
        onToggleWidget={handleToggleWidget}
        onMoveWidgetInAll={handleMoveWidgetInAll}
      />

      {/* 정렬이 깨지지 않는 균형 3열 그리드 (사용자 커스텀 위젯 순서와 호환) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
        {visibleWidgets.map((widget, widgetIdx) => {
          const isDragging = draggingWidgetId === widget.id;
          const isOver = dragOverWidgetId === widget.id && draggingWidgetId !== widget.id;
          const draggedWidget = draggingWidgetId
            ? widgets.find((w) => w.id === draggingWidgetId) ?? null
            : null;

          return (
            <DashboardWidgetCard
              key={widget.id}
              widget={widget}
              widgetIdx={widgetIdx}
              totalVisible={visibleWidgets.length}
              isDragging={isDragging}
              isOver={isOver}
              draggedWidget={draggedWidget}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDragEnd={handleDragEnd}
              onDrop={handleDrop}
              onMove={handleMoveVisibleWidget}
              onHide={handleHideWidget}
              onContextMenu={(e) =>
                openContextMenu(e, { kind: "widget", widget, index: widgetIdx })
              }
            >
              {renderWidgetContent(widget.id)}
            </DashboardWidgetCard>
          );
        })}
      </div>

      {/* 하단 간결 안내 */}
      <p className="text-[11px] text-on-surface-variant pt-1">
        위젯 제목 영역을 드래그하거나 우클릭 메뉴로 순서를 바꿀 수 있습니다.
      </p>

      {/* 대시보드 위젯 & 항목 우클릭 컨텍스트 메뉴 */}
      <ContextMenu
        isOpen={Boolean(dashMenuState)}
        x={dashMenuState?.x ?? 0}
        y={dashMenuState?.y ?? 0}
        onClose={closeContextMenu}
        header={dashContextMenuView.header}
        sections={dashContextMenuView.sections}
      />
    </div>
  );
}
