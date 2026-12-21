import type { CalendarEvent } from "../calendarTypes";

export type CalendarContextTarget =
  | { kind: "event"; event: CalendarEvent }
  | { kind: "day"; date: Date; dateKey: string };

export interface SpanningTrackSegment {
  evt: CalendarEvent;
  startCol: number; // 1 to 7
  endCol: number; // 1 to 7
  colSpan: number;
  isContinuationFromPrev: boolean;
  isContinuationToNext: boolean;
  trackIndex: number;
}

export interface DragPreviewState {
  startKey: string;
  endKey: string;
  dayDiff: number;
  title: string;
  color?: string;
}

export interface SkeletonSegment {
  startCol: number;
  endCol: number;
  isContinuationFromPrev: boolean;
  isContinuationToNext: boolean;
}
