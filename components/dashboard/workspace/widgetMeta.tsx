"use client";

import React from "react";
import {
  Calendar,
  CalendarDays,
  Clock,
  CheckSquare,
  Flag,
  Bookmark,
  CloudSun,
  FileText,
  Folder,
  Kanban,
  MessageSquare,
  GraduationCap,
  LayoutGrid,
} from "lucide-react";

export function WidgetIcon({ id }: { id: string }) {
  const iconClass = "text-primary shrink-0";
  switch (id) {
    case "today_schedule":
      return <Calendar size={17} className={iconClass} />;
    case "mini_calendar":
      return <CalendarDays size={17} className={iconClass} />;
    case "upcoming_schedule":
      return <Clock size={17} className={iconClass} />;
    case "today_tasks":
      return <CheckSquare size={17} className={iconClass} />;
    case "dday":
      return <Flag size={17} className={iconClass} />;
    case "bookmarks":
      return <Bookmark size={17} className={iconClass} />;
    case "weather":
      return <CloudSun size={17} className={iconClass} />;
    case "favorite_notes":
      return <FileText size={17} className={iconClass} />;
    case "recent_files":
      return <Folder size={17} className={iconClass} />;
    case "projects":
      return <Kanban size={17} className={iconClass} />;
    case "chat":
      return <MessageSquare size={17} className={iconClass} />;
    case "quick_exam":
      return <GraduationCap size={17} className={iconClass} />;
    default:
      return <LayoutGrid size={17} className={iconClass} />;
  }
}

export function getWidgetLink(id: string): string {
  switch (id) {
    case "today_schedule":
    case "mini_calendar":
    case "upcoming_schedule":
    case "dday":
      return "/calendar";
    case "today_tasks":
      return "/tasks";
    case "favorite_notes":
      return "/diary";
    case "recent_files":
      return "/drive";
    case "projects":
      return "/projects";
    case "chat":
      return "/chat";
    case "quick_exam":
      return "/exam/subject";
    default:
      return "#";
  }
}
