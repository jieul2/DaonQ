export interface SavedMarkdownDoc {
  _id: string;
  userEmail?: string;
  title: string;
  content: string;
  tags?: string[];
  accessRole?: "owner" | "editor" | "viewer";
  isSharedWithMe?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
