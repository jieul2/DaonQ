"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useTheme } from "next-themes";
import { ContextMenu } from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { useMounted } from "@/lib/hooks/useMounted";
import {
  CalendarEvent,
  CalendarViewMode,
  DayCellData,
  formatDateKey,
  getICloudCategories,
  getLocalDateKey,
  matchesCategoryFilter,
} from "./calendarTypes";
import { CalendarDayModal } from "./CalendarDayModal";
import { EventFormModal } from "./EventFormModal";
import { CalendarHeader } from "./CalendarHeader";
import { CalendarAgendaViews } from "./CalendarAgendaViews";
import { GoogleCalendarModal } from "./modals/GoogleCalendarModal";
import { ICloudCalendarModal } from "./modals/ICloudCalendarModal";
import type { CalendarContextTarget } from "./workspace/types";
import { buildEventsByDateMap, buildMonthWeeks, buildUpdatedDateRangeIso } from "./workspace/calendarLayout";
import { useCalendarData } from "./workspace/useCalendarData";
import { useCalendarInteractions } from "./workspace/useCalendarInteractions";
import { buildCalendarContextMenu } from "./workspace/calendarContextMenu";
import { CalendarResizeTooltip } from "./workspace/CalendarResizeTooltip";
import { CalendarMonthGrid } from "./workspace/CalendarMonthGrid";

export function CalendarView() {
  const mounted = useMounted();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentDate(new Date());
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const { menuState, openContextMenu, closeContextMenu } =
    useContextMenu<CalendarContextTarget>();

  const [selectedDayForModal, setSelectedDayForModal] = useState<Date | null>(null);
  const [selectedDayAnchorRect, setSelectedDayAnchorRect] = useState<DOMRect | null>(null);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const [isEventFormOpen, setIsEventFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [formInitialDate, setFormInitialDate] = useState<Date | undefined>(undefined);

  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [isICloudModalOpen, setIsICloudModalOpen] = useState(false);
  const [isCategoryFilterOpen, setIsCategoryFilterOpen] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");

  const monthGridRef = useRef<HTMLDivElement>(null);
  const lastWheelAtRef = useRef(0);
  const hasOverlayOpen = Boolean(
    isEventFormOpen ||
      isGoogleModalOpen ||
      isICloudModalOpen ||
      isCategoryFilterOpen ||
      selectedDayForModal ||
      menuState
  );

  useEffect(() => {
    if (viewMode !== "month") return;
    const node = monthGridRef.current;
    if (!node) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || hasOverlayOpen) return;
      if (Math.abs(e.deltaY) < 20 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const target = e.target as HTMLElement | null;
      const innerScrollable = target?.closest(".overflow-y-auto, [data-calendar-popover]");
      if (innerScrollable && node.contains(innerScrollable)) return;

      e.preventDefault();
      const now = Date.now();
      if (now - lastWheelAtRef.current < 280) return;
      lastWheelAtRef.current = now;

      const delta = e.deltaY > 0 ? 1 : -1;
      setCurrentDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
    };

    node.addEventListener("wheel", handleWheel, { passive: false });
    return () => node.removeEventListener("wheel", handleWheel);
  }, [viewMode, hasOverlayOpen]);

  const {
    events,
    setEvents,
    isLoading,
    saveStatus,
    savedTimeStr,
    googleStatus,
    setGoogleStatus,
    isSyncingGoogle,
    icloudStatus,
    setICloudStatus,
    isSyncingICloud,
    categoryPrefs,
    fetchEvents,
    handleSaveEvent,
    handleDeleteEvent,
  } = useCalendarData();

  const {
    draggingEvent,
    dragOverDate,
    dragPreview,
    resizingEvent,
    resizingEdge,
    resizePreviewStartDate,
    resizePreviewEndDate,
    handleResizeStart,
    handleDragStart,
    handleDragEnd,
    handleCellDragOver,
    handleCellDrop,
  } = useCalendarInteractions({
    setEvents,
    onSaveEvent: handleSaveEvent,
  });

  // 보기 모드에 맞춘 이전 / 다음 이동
  const goPrev = () => {
    setCurrentDate((prev) => {
      if (viewMode === "week") {
        const d = new Date(prev);
        d.setDate(d.getDate() - 7);
        return d;
      }
      if (viewMode === "day") {
        const d = new Date(prev);
        d.setDate(d.getDate() - 1);
        return d;
      }
      return new Date(prev.getFullYear(), prev.getMonth() - 1, 1);
    });
  };

  const goNext = () => {
    setCurrentDate((prev) => {
      if (viewMode === "week") {
        const d = new Date(prev);
        d.setDate(d.getDate() + 7);
        return d;
      }
      if (viewMode === "day") {
        const d = new Date(prev);
        d.setDate(d.getDate() + 1);
        return d;
      }
      return new Date(prev.getFullYear(), prev.getMonth() + 1, 1);
    });
  };

  const goToday = () => setCurrentDate(new Date());
  const goToYearMonth = (targetYear: number, targetMonthIndex: number) => {
    setCurrentDate(new Date(targetYear, targetMonthIndex, 1));
  };

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const todayKey = mounted ? formatDateKey(new Date()) : "";
  const activeKey = formatDateKey(currentDate);

  const weeks = useMemo(() => buildMonthWeeks(year, month), [year, month]);

  // 주간 보기에 실제 currentDate가 포함된 주를 전달
  const activeWeekDays = useMemo(() => {
    const found = weeks.find((w) => w.some((d) => d.dateKey === activeKey));
    return found || weeks[0] || [];
  }, [weeks, activeKey]);

  const icloudCategories = useMemo(
    () => getICloudCategories(icloudStatus, events),
    [icloudStatus, events]
  );

  const activeDefaultCategories = useMemo(
    () =>
      categoryPrefs.showDefaultCategories
        ? categoryPrefs.defaultCategories.filter((c) => c.enabled !== false)
        : [],
    [categoryPrefs]
  );

  const localOnlyCount = useMemo(
    () => events.filter((e) => !e.icloudUid && e.source !== "icloud").length,
    [events]
  );

  const filteredEvents = useMemo(() => {
    return events.filter((e) => matchesCategoryFilter(e, selectedCategoryFilter));
  }, [events, selectedCategoryFilter]);

  const effectiveEvents = useMemo(() => {
    if (!resizingEvent || (!resizePreviewStartDate && !resizePreviewEndDate)) {
      return filteredEvents;
    }
    const currentStart = resizePreviewStartDate || getLocalDateKey(resizingEvent.startDate);
    const currentEnd = resizePreviewEndDate || getLocalDateKey(resizingEvent.endDate);

    return filteredEvents.map((e) =>
      e._id === resizingEvent._id
        ? {
            ...e,
            ...buildUpdatedDateRangeIso(e, currentStart, currentEnd),
          }
        : e
    );
  }, [filteredEvents, resizingEvent, resizePreviewStartDate, resizePreviewEndDate]);

  const eventsByDate = useMemo(() => buildEventsByDateMap(effectiveEvents), [effectiveEvents]);

  const handleSelectDayCell = (day: DayCellData, elem: HTMLElement) => {
    setSelectedDateKey(day.dateKey);
    setSelectedDayForModal(day.date);
    setSelectedDayAnchorRect(elem.getBoundingClientRect());
  };

  const handleCloseDayModal = () => {
    setSelectedDayForModal(null);
    setSelectedDayAnchorRect(null);
    setSelectedDateKey(null);
  };

  const handleOpenCreateModal = (date?: Date) => {
    setEditingEvent(null);
    setFormInitialDate(date || new Date());
    setIsEventFormOpen(true);
  };

  const handleOpenEditModal = (event: CalendarEvent) => {
    setEditingEvent(event);
    setFormInitialDate(undefined);
    setIsEventFormOpen(true);
  };

  const contextMenuView = buildCalendarContextMenu({
    target: menuState?.data ?? null,
    isDark,
    icloudCategories,
    defaultCategories: activeDefaultCategories,
    eventsByDate,
    onSaveEvent: handleSaveEvent,
    onDeleteEvent: handleDeleteEvent,
    onOpenCreateModal: handleOpenCreateModal,
    onOpenEditModal: handleOpenEditModal,
    onOpenDayList: (date, dateKey) => {
      setSelectedDateKey(dateKey);
      setSelectedDayForModal(date);
      setSelectedDayAnchorRect(null);
    },
    onGoToday: goToday,
  });

  return (
    <div className="w-full space-y-3 pb-10 text-on-surface">
      <CalendarHeader
        year={year}
        month={month}
        viewMode={viewMode}
        setViewMode={setViewMode}
        saveStatus={saveStatus}
        savedTimeStr={savedTimeStr}
        isLoading={isLoading}
        onRefresh={fetchEvents}
        onCreateEvent={() => handleOpenCreateModal()}
        googleStatus={googleStatus}
        isSyncingGoogle={isSyncingGoogle}
        onOpenGoogleModal={() => setIsGoogleModalOpen(true)}
        icloudStatus={icloudStatus}
        isSyncingICloud={isSyncingICloud}
        onOpenICloudModal={() => setIsICloudModalOpen(true)}
        icloudCategories={icloudCategories}
        defaultCategories={activeDefaultCategories}
        localOnlyCount={localOnlyCount}
        isCategoryFilterOpen={isCategoryFilterOpen}
        setIsCategoryFilterOpen={setIsCategoryFilterOpen}
        selectedCategoryFilter={selectedCategoryFilter}
        setSelectedCategoryFilter={setSelectedCategoryFilter}
        onPrevMonth={goPrev}
        onNextMonth={goNext}
        onToday={goToday}
        onJumpToYearMonth={goToYearMonth}
      />

      <CalendarResizeTooltip
        resizingEvent={resizingEvent}
        resizingEdge={resizingEdge}
        resizePreviewStartDate={resizePreviewStartDate}
        resizePreviewEndDate={resizePreviewEndDate}
      />

      {viewMode === "month" ? (
        <div ref={monthGridRef}>
          <CalendarMonthGrid
          weeks={weeks}
          effectiveEvents={effectiveEvents}
          todayKey={todayKey}
          selectedDateKey={selectedDateKey}
          isDark={isDark}
          draggingEvent={draggingEvent}
          dragOverDate={dragOverDate}
          dragPreview={dragPreview}
          resizingEvent={resizingEvent}
          resizingEdge={resizingEdge}
          resizePreviewStartDate={resizePreviewStartDate}
          resizePreviewEndDate={resizePreviewEndDate}
          onCellDragOver={handleCellDragOver}
          onCellDrop={handleCellDrop}
          onSelectDayCell={handleSelectDayCell}
          onOpenCreateModal={handleOpenCreateModal}
          onOpenEditModal={handleOpenEditModal}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onResizeStart={handleResizeStart}
          onOpenContextMenu={openContextMenu}
        />
        </div>
      ) : (
        <CalendarAgendaViews
          viewMode={viewMode}
          currentDate={currentDate}
          weekDays={activeWeekDays}
          eventsByDate={eventsByDate}
          filteredEvents={filteredEvents}
          todayKey={todayKey}
          isDark={isDark}
          onSelectDayCell={handleSelectDayCell}
          onOpenCreateModal={handleOpenCreateModal}
          onOpenEditModal={handleOpenEditModal}
          onContextMenuEvent={(e, evt) =>
            openContextMenu(e, { kind: "event", event: evt })
          }
          onContextMenuDay={(e, date, dateKey) =>
            openContextMenu(e, { kind: "day", date, dateKey })
          }
        />
      )}

      {selectedDayForModal && (
        <CalendarDayModal
          date={selectedDayForModal}
          events={eventsByDate.get(formatDateKey(selectedDayForModal)) || []}
          anchorRect={selectedDayAnchorRect}
          isDark={isDark}
          onClose={handleCloseDayModal}
          onSelectEvent={(evt) => {
            handleCloseDayModal();
            handleOpenEditModal(evt);
          }}
          onAddNewEvent={(date) => {
            handleCloseDayModal();
            handleOpenCreateModal(date);
          }}
        />
      )}

      {isEventFormOpen && (
        <EventFormModal
          initialDate={formInitialDate}
          event={editingEvent}
          icloudCategories={icloudCategories}
          defaultCategories={activeDefaultCategories}
          categoryPrefs={categoryPrefs}
          defaultICloudCalendarUrl={icloudStatus?.calendarUrl}
          onClose={() => setIsEventFormOpen(false)}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
        />
      )}

      <GoogleCalendarModal
        isOpen={isGoogleModalOpen}
        onClose={() => setIsGoogleModalOpen(false)}
        status={googleStatus}
        onStatusChange={setGoogleStatus}
        onSyncComplete={fetchEvents}
      />

      <ICloudCalendarModal
        isOpen={isICloudModalOpen}
        onClose={() => setIsICloudModalOpen(false)}
        status={icloudStatus}
        onStatusChange={setICloudStatus}
        onSyncComplete={fetchEvents}
      />

      <ContextMenu
        isOpen={Boolean(menuState)}
        x={menuState?.x ?? 0}
        y={menuState?.y ?? 0}
        onClose={closeContextMenu}
        header={contextMenuView.header}
        sections={contextMenuView.sections}
      />
    </div>
  );
}
