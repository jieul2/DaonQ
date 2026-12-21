import {
  Activity,
  BookA,
  BookHeart,
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  Database,
  FileCode2,
  Flame,
  Folder,
  FolderGit2,
  GraduationCap,
  Home,
  Lightbulb,
  MessageSquare,
  MessageSquareText,
  Network,
  PenTool,
  StickyNote,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const SIDEBAR_NAV_SECTIONS: NavSection[] = [
  {
    title: "자주 사용하는 도구",
    items: [
      { label: "대시보드", href: "/", icon: Home },
      { label: "캘린더", href: "/calendar", icon: Calendar },
      { label: "할일", href: "/tasks", icon: Check },
      { label: "일기", href: "/diary", icon: BookHeart },
    ],
  },
  {
    title: "커뮤니티 & 소통",
    items: [
      { label: "커뮤니티 광장", href: "/board", icon: MessageSquareText },
      { label: "인사이트 블로그", href: "/blog", icon: BookOpen },
      { label: "라운지 실시간 채팅", href: "/chat", icon: MessageSquare },
    ],
  },
  {
    title: "워크스페이스 & 프로젝트",
    items: [
      { label: "아이디어 캔버스", href: "/canvas", icon: StickyNote },
      { label: "2D 마인드맵", href: "/mindmap", icon: Network },
      { label: "스케치 그림판", href: "/drawing", icon: PenTool },
      { label: "ERD & 설계 명세서", href: "/erd", icon: Database },
      { label: "마크다운 스튜디오", href: "/markdown", icon: FileCode2 },
      { label: "프로젝트 로드맵", href: "/projects", icon: FolderGit2 },
      { label: "기능 백로그", href: "/ideas", icon: Lightbulb },
    ],
  },
  {
    title: "일상 & 라이프",
    items: [
      { label: "스마트 가계부", href: "/finance", icon: Wallet },
      { label: "러닝(달리기) 기록", href: "/running", icon: Activity },
      { label: "클라우드 드라이브", href: "/drive", icon: Folder },
      { label: "웹 북마크", href: "/bookmarks", icon: Bookmark },
    ],
  },
  {
    title: "학습 & 자격증",
    items: [
      { label: "기출문제 학습", href: "/exam/subject", icon: GraduationCap },
      { label: "암기장", href: "/vocab", icon: BookA },
      { label: "학습 성장 리포트", href: "/learning", icon: Flame },
      { label: "스터디 그룹", href: "/groups", icon: UsersRound },
    ],
  },
];
