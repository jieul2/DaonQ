export interface BlogPostItem {
  _id: string;
  authorEmail: string;
  authorName: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  readTime: number;
  views: number;
  likes: string[];
  createdAt: string;
  updatedAt?: string;
}

export const BLOG_DEFAULT_CATEGORIES = [
  "전체",
  "기술/개발",
  "생산성/라이프",
  "트렌드/이슈",
  "기획/디자인",
  "회고",
];
