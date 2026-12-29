"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import {
  FileText,
  Table,
  PenTool,
  Plus,
  ChevronDown,
  Trash2,
  Copy,
  X,
} from "lucide-react";
import { SaveStatusIndicator, SaveStatus } from "@/components/common/SaveStatusIndicator";
import { ContextMenu } from "@/components/common/ContextMenu";
import { Pagination } from "@/components/common/Pagination";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { getDaonqStorage } from "@/lib/storage";

interface DriveDoc {
  id: string;
  name: string;
  type: "text" | "sheet" | "draw";
  updatedAt: string;
  size: string;
}

type DriveContextTarget =
  | { kind: "doc"; doc: DriveDoc }
  | { kind: "board" };

const TYPE_META = {
  text: { label: "텍스트 문서", ext: "docx", Icon: FileText, color: "text-primary" },
  sheet: { label: "스프레드시트", ext: "xlsx", Icon: Table, color: "text-emerald-600 dark:text-emerald-400" },
  draw: { label: "캔버스", ext: "draw", Icon: PenTool, color: "text-rose-600 dark:text-rose-400" },
} as const;

export function DriveView() {
  const { data: session } = useSession();
  const [docs, setDocs] = useState<DriveDoc[]>([]);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [createType, setCreateType] = useState<"text" | "sheet" | "draw" | null>(null);
  const [newDocName, setNewDocName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 15;

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [savedTimeStr, setSavedTimeStr] = useState<string>("");

  const markSaved = useCallback(() => {
    const now = new Date();
    setSavedTimeStr(
      `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
    );
    setSaveStatus("saved");
  }, []);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      if (session?.user?.email) {
        try {
          const res = await fetch("/api/drive");
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && isMounted) {
              setDocs(
                data.map((d: { id?: string; _id?: string; name: string; type?: "text" | "sheet" | "draw"; updatedAt?: string; size?: string }) => ({
                  id: d.id || d._id || String(Date.now()),
                  name: d.name,
                  type: d.type || "text",
                  updatedAt: d.updatedAt ? String(d.updatedAt).slice(0, 10) : new Date().toISOString().slice(0, 10),
                  size: d.size || "12 KB",
                }))
              );
              markSaved();
              return;
            }
          }
        } catch (e) {
          console.warn("Drive DB fetch failed, falling back to localStorage", e);
        }
      }

      if (typeof window !== "undefined") {
        const saved = getDaonqStorage("daonq_drive_docs");
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && isMounted) {
              setDocs(parsed);
              markSaved();
              return;
            }
          } catch {}
        }
      }

      if (isMounted) {
        setDocs([]);
        markSaved();
      }
    }

    loadData();
    return () => {
      isMounted = false;
    };
  }, [session, markSaved]);

  const persistDocs = useCallback(
    async (items: DriveDoc[]) => {
      setSaveStatus("saving");
      setDocs(items);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem("daonq_drive_docs", JSON.stringify(items));
        } catch {}
      }

      if (session?.user?.email) {
        try {
          const res = await fetch("/api/drive", {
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

  const openCreateDialog = (type: "text" | "sheet" | "draw") => {
    setCreateType(type);
    setNewDocName(`새 문서 ${docs.length + 1}`);
    setShowCreateMenu(false);
  };

  const handleConfirmCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createType || !newDocName.trim()) return;
    const meta = TYPE_META[createType];
    const trimmed = newDocName.trim();
    const newDoc: DriveDoc = {
      id: Date.now().toString(),
      name: trimmed.includes(".") ? trimmed : `${trimmed}.${meta.ext}`,
      type: createType,
      updatedAt: new Date().toISOString().slice(0, 10),
      size: "12 KB",
    };

    await persistDocs([newDoc, ...docs]);
    setCreateType(null);
    setNewDocName("");
    toast.success("문서를 생성했습니다.");
  };

  const handleDelete = async (id: string) => {
    const ok = await alertModal.confirm("이 문서를 삭제하시겠습니까?", "문서 삭제");
    if (!ok) return;
    await persistDocs(docs.filter((d) => d.id !== id));
    toast.info("문서를 삭제했습니다.");
  };

  const {
    menuState: driveMenuState,
    openContextMenu,
    closeContextMenu,
  } = useContextMenu<DriveContextTarget>();

  const filteredDocs = docs.filter((d) =>
    !searchQuery.trim() || d.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );
  const safePage = Math.min(page, Math.max(1, Math.ceil(filteredDocs.length / PAGE_SIZE)));
  const pagedDocs = filteredDocs.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div className="flex flex-col w-full gap-5 text-on-surface pb-10">
      {/* 상단 헤더 */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h1 className="ui-page-title break-keep">드라이브</h1>
          <span className="text-xs text-on-surface-variant tabular-nums">{docs.length}개</span>
        </div>

        <div className="flex items-center gap-2 relative">
          {session?.user ? (
            <SaveStatusIndicator status={saveStatus} savedAt={savedTimeStr} />
          ) : (
            <span className="px-2.5 py-1 rounded-md bg-surface-container-low text-on-surface-variant text-xs border border-outline-variant">
              게스트 모드
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowCreateMenu((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs sm:text-sm font-semibold hover:opacity-90 cursor-pointer transition-opacity shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>새 문서</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {showCreateMenu && (
            <div className="absolute right-0 top-full mt-1.5 w-44 bg-surface-container-lowest border border-outline-variant rounded-lg shadow-md z-20 p-1 flex flex-col gap-0.5">
              {(["text", "sheet", "draw"] as const).map((type) => {
                const { label, Icon, color } = TYPE_META[type];
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => openCreateDialog(type)}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-md hover:bg-surface-container-low text-xs text-on-surface text-left cursor-pointer transition-colors"
                  >
                    <Icon className={`w-4 h-4 ${color}`} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 검색 바 */}
      <div className="flex items-center justify-between gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
          placeholder="문서 이름 검색"
          className="w-full max-w-xs px-3 py-1.5 bg-surface-container-lowest border border-outline-variant rounded-md text-xs sm:text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        />
      </div>

      {/* 탐색기형 디렉터리 테이블 */}
      <div
        onContextMenu={(e) => openContextMenu(e, { kind: "board" })}
        className="w-full overflow-x-auto border border-outline-variant rounded-lg bg-surface-container-lowest"
      >
        {filteredDocs.length === 0 ? (
          <div className="py-16 px-4 text-center space-y-2">
            <FileText className="w-7 h-7 text-on-surface-variant/40 mx-auto" />
            <p className="text-sm font-medium text-on-surface">
              {docs.length === 0 ? "보관된 문서가 없습니다" : "검색 결과가 없습니다"}
            </p>
            <p className="text-xs text-on-surface-variant">
              새 문서 버튼으로 텍스트 문서, 스프레드시트, 캔버스를 추가하세요.
            </p>
            {docs.length === 0 && (
              <button
                type="button"
                onClick={() => openCreateDialog("text")}
                className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>첫 문서 만들기</span>
              </button>
            )}
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-container-low/50 text-xs text-on-surface-variant font-medium">
                <th className="py-2.5 px-4">이름</th>
                <th className="py-2.5 px-3 w-32 hidden sm:table-cell">종류</th>
                <th className="py-2.5 px-3 w-28 hidden md:table-cell">수정일</th>
                <th className="py-2.5 px-3 w-24 text-right hidden sm:table-cell">크기</th>
                <th className="py-2.5 px-3 w-14 text-right">작업</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/60">
              {pagedDocs.map((doc) => {
                const meta = TYPE_META[doc.type] || TYPE_META.text;
                const Icon = meta.Icon;
                return (
                  <tr
                    key={doc.id}
                    onContextMenu={(e) => openContextMenu(e, { kind: "doc", doc })}
                    className="hover:bg-surface-container-low/60 transition-colors group"
                  >
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${meta.color}`} />
                        <span className="font-medium text-on-surface truncate">{doc.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-xs text-on-surface-variant hidden sm:table-cell">
                      {meta.label}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-on-surface-variant tabular-nums hidden md:table-cell">
                      {doc.updatedAt}
                    </td>
                    <td className="py-2.5 px-3 text-xs text-on-surface-variant tabular-nums text-right hidden sm:table-cell">
                      {doc.size}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(doc.id)}
                        className="p-1.5 text-on-surface-variant hover:text-error rounded-md transition-colors cursor-pointer"
                        title="삭제"
                        aria-label={`${doc.name} 삭제`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <Pagination
        currentPage={safePage}
        totalItems={filteredDocs.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />

      {/* 문서 생성 모달 (브라우저 prompt() 대체) */}
      {createType && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setCreateType(null)}
        >
          <form
            onSubmit={handleConfirmCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-surface-container-lowest border border-outline-variant rounded-xl shadow-md p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-outline-variant">
              <h2 className="ui-card-title">{TYPE_META[createType].label} 만들기</h2>
              <button
                type="button"
                onClick={() => setCreateType(null)}
                className="p-1 rounded text-on-surface-variant hover:text-on-surface cursor-pointer"
                aria-label="닫기"
              >
                <X size={15} />
              </button>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="drive-new-name" className="block text-xs font-medium text-on-surface">
                문서 이름
              </label>
              <input
                id="drive-new-name"
                type="text"
                autoFocus
                required
                value={newDocName}
                onChange={(e) => setNewDocName(e.target.value)}
                className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-sm text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setCreateType(null)}
                className="px-3 py-1.5 rounded-md border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                생성
              </button>
            </div>
          </form>
        </div>
      )}

      {driveMenuState && driveMenuState.data.kind === "doc" && (
        <ContextMenu
          isOpen
          x={driveMenuState.x}
          y={driveMenuState.y}
          onClose={closeContextMenu}
          header={{
            title: driveMenuState.data.doc.name,
            badge: (TYPE_META[driveMenuState.data.doc.type] || TYPE_META.text).label,
            metaChips: [
              { label: "수정일", value: driveMenuState.data.doc.updatedAt },
              { label: "크기", value: driveMenuState.data.doc.size },
            ],
          }}
          sections={[
            {
              id: "doc-actions",
              items: [
                {
                  id: "duplicate-doc",
                  label: "문서 복제",
                  icon: <Copy size={14} className="text-primary" />,
                  onClick: async () => {
                    if (driveMenuState.data.kind !== "doc") return;
                    const d = driveMenuState.data.doc;
                    const cloned: DriveDoc = {
                      ...d,
                      id: Date.now().toString(),
                      name: `${d.name} (복사본)`,
                      updatedAt: new Date().toISOString().slice(0, 10),
                    };
                    await persistDocs([cloned, ...docs]);
                    toast.success("문서를 복제했습니다.");
                  },
                },
                {
                  id: "delete-doc",
                  label: "문서 삭제",
                  icon: <Trash2 size={14} />,
                  variant: "danger",
                  onClick: () => {
                    if (driveMenuState.data.kind !== "doc") return;
                    handleDelete(driveMenuState.data.doc.id);
                  },
                },
              ],
            },
          ]}
        />
      )}
      {driveMenuState && driveMenuState.data.kind === "board" && (
        <ContextMenu
          isOpen
          x={driveMenuState.x}
          y={driveMenuState.y}
          onClose={closeContextMenu}
          header={{
            title: "드라이브",
            badge: `${docs.length}개`,
          }}
          sections={[
            {
              id: "doc-create",
              title: "새 문서",
              items: (["text", "sheet", "draw"] as const).map((type) => {
                const { label, Icon, color } = TYPE_META[type];
                return {
                  id: `new-${type}-doc`,
                  label,
                  icon: <Icon size={14} className={color} />,
                  variant: type === "text" ? "primary" : undefined,
                  onClick: () => openCreateDialog(type),
                };
              }),
            },
          ]}
        />
      )}
    </div>
  );
}
