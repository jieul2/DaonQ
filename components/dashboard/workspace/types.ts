export interface WidgetItem {
  id: string;
  title: string;
  visible: boolean;
}

export const DEFAULT_WIDGETS: WidgetItem[] = [
  { id: "weather", title: "날씨", visible: true },
  { id: "chat", title: "채팅", visible: true },
  { id: "projects", title: "프로젝트", visible: true },
  { id: "favorite_notes", title: "즐겨찾기 노트", visible: true },
  { id: "recent_files", title: "최근 파일", visible: true },
  { id: "bookmarks", title: "북마크", visible: true },
  { id: "dday", title: "D-day", visible: true },
  { id: "today_schedule", title: "오늘 일정", visible: true },
  { id: "today_tasks", title: "오늘 할일", visible: false },
  { id: "mini_calendar", title: "미니 캘린더", visible: false },
  { id: "upcoming_schedule", title: "다가오는 일정", visible: false },
  { id: "quick_exam", title: "기출문제 풀이", visible: false },
];

export interface StoredTaskItem {
  id: string;
  categoryId?: string;
  dueDate?: string | null;
  completed?: boolean;
  completedAt?: string | null;
  updatedAt?: string | null;
  title?: string;
  text?: string;
  memo?: string;
  createdAt?: string;
}

export interface DashboardTaskItem {
  id: string;
  text: string;
  done: boolean;
  completedAt?: string | null;
}

export interface WeatherData {
  success: boolean;
  source: string;
  location: string;
  temperature: number;
  status: string;
  pty: number;
  humidity: number;
  windSpeed: number;
  rain: number;
  updatedAt: string;
  hourly: Array<{
    time: string;
    temp: number;
    sky: string;
    pty: number;
  }>;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  category?: string;
  starred?: boolean;
}

export interface DiaryItem {
  _id: string;
  title?: string;
  content?: string;
  date?: string;
  createdAt?: string;
  items?: Array<{ title?: string; content?: string } | string>;
}

export interface DriveFileItem {
  id: string;
  name?: string;
  title?: string;
  folder?: string;
  updatedAt?: string;
}

export interface ProjectIdeaItem {
  id?: string;
  _id?: string;
  title: string;
  status: string;
  priority?: string;
}

export interface ChatMessageItem {
  _id: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export type DashboardContextMenuData =
  | { kind: "widget"; widget: WidgetItem; index: number }
  | { kind: "task"; task: DashboardTaskItem };
