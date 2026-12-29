"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { Bookmark, Star, Plus, Trash2, ExternalLink, Copy } from "lucide-react";
import { SaveStatusIndicator, SaveStatus } from "@/components/common/SaveStatusIndicator";
import { Pagination } from "@/components/common/Pagination";
import { ContextMenu, type ContextMenuHeader, type ContextMenuSection } from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { getDaonqStorage } from "@/lib/storage";

interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  category: string;
  starred: boolean;
}

type BookmarkContextTarget =
  | { kind: "card"; bookmark: BookmarkItem }
  | { kind: "board" };

const DEFAULT_BOOKMARKS: BookmarkItem[] = [];

export function BookmarksView() {
  const { data: session } = useSession();
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(DEFAULT_BOOKMARKS);
  const [selectedCat, setSelectedCat] = useState("전체");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newCat, setNewCat] = useState("자격시험");

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState<string>("");

  const categories = ["전체", "자격시험", "공식문서", "개발도구", "기타"];

  const markSaved = useCallback(() => {
    const now = new Date();
    setSavedTimeStr(
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    );
    setSaveStatus("saved");
  }, []);

  // 1. DB 또는 localStorage 로드
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (session?.user?.email) {
        try {
          const res = await fetch("/api/bookmarks");
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && isMounted) {
              setBookmarks(
                data.map((b: { id?: string; _id?: string; title: string; url: string; category?: string; starred?: boolean }) => ({
                  id: b.id || b._id || String(Date.now()),
                  title: b.title,
                  url: b.url,
                  category: b.category || "자격시험",
                  starred: Boolean(b.starred),
                }))
              );
              markSaved();
              return;
            }
          }
        } catch (e) {
          console.warn("DB load failed, falling back to localStorage", e);
        }
      }

      if (typeof window !== "undefined") {
        const saved = getDaonqStorage("daonq_bookmarks_data");
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && isMounted) {
              setBookmarks(parsed);
              markSaved();
              return;
            }
          } catch {}
        }
      }

      if (isMounted) {
        setBookmarks([]);
        markSaved();
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [session, markSaved]);

  const persistBookmarks = useCallback(
    async (items: BookmarkItem[]) => {
      setSaveStatus("saving");
      setBookmarks(items);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("daonq_bookmarks_data", JSON.stringify(items));
        } catch {}
      }

      if (session?.user?.email) {
        try {
          const res = await fetch("/api/bookmarks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(items),
          });
          if (!res.ok) throw new Error("DB 저장 실패");
          markSaved();
        } catch {
          setSaveStatus("error");
        }
      } else {
        markSaved();
      }
    },
    [session, markSaved]
  );

  const filtered = bookmarks.filter((b) => {
    if (selectedCat === "전체") return true;
    return b.category === selectedCat;
  });
  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)));
  const pagedBookmarks = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const toggleStar = async (id: string) => {
    const updated = bookmarks.map((b) => (b.id === id ? { ...b, starred: !b.starred } : b));
    await persistBookmarks(updated);
  };

  const handleDelete = async (id: string) => {
    const ok = await alertModal.confirm("이 북마크를 삭제하시겠습니까?", "북마크 삭제");
    if (!ok) return;
    const updated = bookmarks.filter((b) => b.id !== id);
    await persistBookmarks(updated);
    toast.info("북마크가 삭제되었습니다.");
  };

  const {
    menuState: bookmarkMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<BookmarkContextTarget>();

  const getBookmarkContextMenuView = (): {
    header?: ContextMenuHeader;
    sections: ContextMenuSection[];
  } => {
    if (!bookmarkMenuState) return { sections: [] };
    const target = bookmarkMenuState.data;
    if (target.kind === "card") {
      const bm = target.bookmark;
      return {
        header: {
          title: bm.title,
          subtitle: bm.url,
          badge: bm.category,
        },
        sections: [
          {
            id: "bm-actions",
            items: [
              {
                id: "open-bm-tab",
                label: "새 탭에서 열기",
                icon: <ExternalLink size={14} className="text-primary" />,
                variant: "primary",
                onClick: () => window.open(bm.url, "_blank", "noopener,noreferrer"),
              },
              {
                id: "copy-bm-url",
                label: "URL 링크 복사",
                icon: <Copy size={14} />,
                onClick: async () => {
                  try {
                    await navigator.clipboard.writeText(bm.url);
                    toast.success("URL이 클립보드에 복사되었습니다.");
                  } catch {
                    toast.error("URL 복사 실패");
                  }
                },
              },
              {
                id: "star-bm",
                label: bm.starred ? "즐겨찾기 해제" : "즐겨찾기 등록",
                icon: <Star size={14} className="text-amber-500" />,
                onClick: () => toggleStar(bm.id),
              },
              {
                id: "delete-bm",
                label: "북마크 삭제",
                icon: <Trash2 size={14} />,
                variant: "danger",
                onClick: () => handleDelete(bm.id),
              },
            ],
          },
        ],
      };
    }

    return {
      header: {
        title: "웹 북마크",
        badge: `${filtered.length}개`,
      },
      sections: [
        {
          id: "bm-board-actions",
          items: [
            {
              id: "add-bm",
              label: "새 북마크 카드 추가",
              icon: <Plus size={14} className="text-primary" />,
              variant: "primary",
              onClick: () => setShowAddModal(true),
            },
          ],
        },
      ],
    };
  };
  const bookmarkContextMenuView = getBookmarkContextMenuView();

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) return;
    const newItem: BookmarkItem = {
      id: Date.now().toString(),
      title: newTitle.trim(),
      url: newUrl.startsWith("http") ? newUrl.trim() : `https://${newUrl.trim()}`,
      category: newCat,
      starred: false,
    };
    const updated = [newItem, ...bookmarks];
    await persistBookmarks(updated);
    setNewTitle("");
    setNewUrl("");
    setShowAddModal(false);
    toast.success("새 북마크가 추가되었습니다.");
  };

  return (
    <div className="flex flex-col w-full gap-5 text-on-surface pb-10">
      {/* 상단 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h1 className="ui-page-title break-keep">북마크</h1>
          <span className="text-xs text-on-surface-variant tabular-nums">{bookmarks.length}개</span>
          {!session?.user && (
            <span className="text-[11px] px-2 py-0.5 rounded-sm bg-surface-container-low text-on-surface-variant border border-outline-variant">
              브라우저 임시 저장
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {session?.user && <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />}
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:opacity-90 cursor-pointer transition-opacity"
          >
            <Plus className="w-4 h-4" />
            <span>북마크 추가</span>
          </button>
        </div>
      </div>

      {/* 언더라인 카테고리 탭 */}
      <div className="flex items-center gap-1 border-b border-outline-variant overflow-x-auto no-scrollbar">
        {categories.map((cat) => (
          <button
            type="button"
            key={cat}
            onClick={() => {
              setSelectedCat(cat);
              setPage(1);
            }}
            className={`px-3 py-2 border-b-2 -mb-px text-xs sm:text-sm transition-colors shrink-0 cursor-pointer ${
              selectedCat === cat
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-on-surface-variant hover:text-on-surface"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* 디렉터리형 북마크 리스트 */}
      {filtered.length === 0 ? (
        <div className="py-16 px-4 text-center space-y-2 border border-dashed border-outline-variant rounded-lg">
          <Bookmark className="w-7 h-7 text-on-surface-variant/40 mx-auto" />
          <p className="text-sm font-medium text-on-surface">등록된 북마크가 없습니다</p>
          <p className="text-xs text-on-surface-variant">
            {selectedCat === "전체"
              ? "자주 찾는 학습 사이트나 공식 문서를 추가하세요."
              : `'${selectedCat}' 분류에 등록된 북마크가 없습니다.`}
          </p>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>북마크 추가</span>
          </button>
        </div>
      ) : (
        <div
          onContextMenu={(e) => openContextMenu(e, { kind: "board" })}
          className="border border-outline-variant rounded-lg bg-surface-container-lowest overflow-x-auto"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/50 text-xs text-on-surface-variant font-medium">
                <th className="py-2.5 px-3 w-10 text-center">별표</th>
                <th className="py-2.5 px-3">이름</th>
                <th className="py-2.5 px-3 hidden md:table-cell">주소</th>
                <th className="py-2.5 px-3 w-28 hidden sm:table-cell">분류</th>
                <th className="py-2.5 px-3 w-14 text-right">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60">
              {pagedBookmarks.map((b) => (
                <tr
                  key={b.id}
                  onContextMenu={(e) => openContextMenu(e, { kind: "card", bookmark: b })}
                  className="hover:bg-surface-container-low/60 transition-colors group"
                >
                  <td className="py-2.5 px-3 text-center">
                    <button
                      type="button"
                      onClick={() => toggleStar(b.id)}
                      className={`p-1 rounded-md cursor-pointer ${
                        b.starred ? "text-amber-500" : "text-on-surface-variant/50 hover:text-amber-500"
                      }`}
                      title="즐겨찾기"
                      aria-label={`${b.title} 즐겨찾기`}
                    >
                      <Star className={`w-4 h-4 ${b.starred ? "fill-amber-500 text-amber-500" : ""}`} />
                    </button>
                  </td>
                  <td className="py-2.5 px-3 min-w-0">
                    <a
                      href={b.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-on-surface hover:text-primary transition-colors max-w-full"
                    >
                      <span className="truncate">{b.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-on-surface-variant shrink-0" />
                    </a>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-on-surface-variant hidden md:table-cell max-w-xs truncate">
                    {b.url}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-on-surface-variant hidden sm:table-cell whitespace-nowrap">
                    {b.category}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleDelete(b.id)}
                      className="p-1.5 rounded-md text-on-surface-variant hover:text-error hover:bg-error-container/60 transition-colors cursor-pointer"
                      title="삭제"
                      aria-label={`${b.title} 삭제`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination
        currentPage={safePage}
        totalItems={filtered.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-xl shadow-md p-5 flex flex-col gap-4">
            <span className="ui-card-title text-on-surface">새 북마크 추가</span>
            <form onSubmit={handleAdd} className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-on-surface">이름</label>
                <input
                  type="text"
                  required
                  placeholder="예: 큐넷 국가자격시험"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="bg-surface-container-low px-3 py-2 rounded-md border border-outline-variant text-sm text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-on-surface">주소 (URL)</label>
                <input
                  type="text"
                  required
                  placeholder="https://example.com"
                  value={newUrl}
                  onChange={(e) => setNewUrl(e.target.value)}
                  className="bg-surface-container-low px-3 py-2 rounded-md border border-outline-variant text-sm text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-on-surface">분류</label>
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  className="bg-surface-container-low px-3 py-2 rounded-md border border-outline-variant text-sm text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <option value="자격시험">자격시험</option>
                  <option value="공식문서">공식문서</option>
                  <option value="개발도구">개발도구</option>
                  <option value="기타">기타</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-1.5 rounded-md border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container-low cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary font-semibold text-xs cursor-pointer hover:opacity-90"
                >
                  추가
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ContextMenu
        isOpen={Boolean(bookmarkMenuState)}
        x={bookmarkMenuState?.x ?? 0}
        y={bookmarkMenuState?.y ?? 0}
        onClose={closeContextMenu}
        header={bookmarkContextMenuView.header}
        sections={bookmarkContextMenuView.sections}
      />
    </div>
  );
}
