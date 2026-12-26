"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Mail, Share2, Trash2, Users, X } from "lucide-react";
import { toast } from "@/lib/toast";
import type { SharedResourceType } from "@/models/SharedResource";

interface ShareRow {
  _id: string;
  targetType: "user" | "group";
  targetEmail?: string;
  targetGroupId?: string;
  targetGroupName?: string;
  permission: "viewer" | "editor";
}

interface MyGroupOption {
  _id: string;
  name: string;
  category?: string;
}

interface ShareResourceModalProps {
  isOpen: boolean;
  resourceType: SharedResourceType;
  resourceKey: string;
  resourceTitle: string;
  meta?: {
    subject?: string;
    examType?: string;
    ownerEmail?: string;
    link?: string;
  };
  onClose: () => void;
}

export function ShareResourceModal({
  isOpen,
  resourceType,
  resourceKey,
  resourceTitle,
  meta,
  onClose,
}: ShareResourceModalProps) {
  if (!isOpen) return null;
  return (
    <ShareResourceModalContent
      key={`${resourceType}-${resourceKey}`}
      resourceType={resourceType}
      resourceKey={resourceKey}
      resourceTitle={resourceTitle}
      meta={meta}
      onClose={onClose}
    />
  );
}

function ShareResourceModalContent({
  resourceType,
  resourceKey,
  resourceTitle,
  meta,
  onClose,
}: Omit<ShareResourceModalProps, "isOpen">) {
  const [targetType, setTargetType] = useState<"user" | "group">("user");
  const [targetEmail, setTargetEmail] = useState("");
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [permission, setPermission] = useState<"viewer" | "editor">("viewer");
  const [shares, setShares] = useState<ShareRow[]>([]);
  const [groups, setGroups] = useState<MyGroupOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadShares = async () => {
    try {
      const [sharesRes, groupsRes] = await Promise.all([
        fetch(
          `/api/shares?resourceType=${encodeURIComponent(resourceType)}&resourceKey=${encodeURIComponent(resourceKey)}`,
          { cache: "no-store" }
        ),
        fetch("/api/groups", { cache: "no-store" }),
      ]);
      if (sharesRes.ok) {
        const sData = await sharesRes.json();
        setShares(Array.isArray(sData.shares) ? sData.shares : []);
      }
      if (groupsRes.ok) {
        const gData = await groupsRes.json();
        const list = Array.isArray(gData.groups) ? gData.groups : Array.isArray(gData) ? gData : [];
        setGroups(list);
      }
    } catch {
      toast.error("공유 정보를 불러오지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    async function init() {
      try {
        const [sharesRes, groupsRes] = await Promise.all([
          fetch(
            `/api/shares?resourceType=${encodeURIComponent(resourceType)}&resourceKey=${encodeURIComponent(resourceKey)}`,
            { cache: "no-store" }
          ),
          fetch("/api/groups", { cache: "no-store" }),
        ]);
        if (!ignore && sharesRes.ok) {
          const sData = await sharesRes.json();
          setShares(Array.isArray(sData.shares) ? sData.shares : []);
        }
        if (!ignore && groupsRes.ok) {
          const gData = await groupsRes.json();
          const list = Array.isArray(gData.groups) ? gData.groups : Array.isArray(gData) ? gData : [];
          setGroups(list);
        }
      } catch {
        if (!ignore) toast.error("공유 정보를 불러오지 못했습니다.");
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    void init();
    return () => {
      ignore = true;
    };
  }, [resourceKey, resourceType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (targetType === "user" && !targetEmail.trim()) {
      toast.warning("공유할 사용자 이메일을 입력해 주세요.");
      return;
    }
    if (targetType === "group" && !selectedGroupId) {
      toast.warning("공유할 스터디 그룹을 선택해 주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/shares", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceType,
          resourceKey,
          resourceTitle,
          targetType,
          targetEmail: targetType === "user" ? targetEmail.trim().toLowerCase() : undefined,
          targetGroupId: targetType === "group" ? selectedGroupId : undefined,
          permission,
          meta,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "공유에 실패했습니다.");
        return;
      }
      toast.success(
        targetType === "user"
          ? "사용자에게 공유하고 알림을 전송했습니다."
          : "스터디 그룹에 공유하고 그룹원에게 알림을 전송했습니다."
      );
      setTargetEmail("");
      setSelectedGroupId("");
      await loadShares();
    } catch {
      toast.error("네트워크 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      const res = await fetch(`/api/shares?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("공유 해제 실패");
        return;
      }
      setShares((prev) => prev.filter((s) => s._id !== id));
      toast.success("공유를 해제했습니다.");
    } catch {
      toast.error("네트워크 오류");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[86vh] flex flex-col bg-surface-container-lowest border border-outline-variant rounded-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-outline-variant flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="ui-section-title text-on-surface flex items-center gap-1.5">
              <Share2 size={15} className="text-primary" />
              <span>공유하기</span>
            </h3>
            <p className="ui-caption text-on-surface-variant truncate mt-0.5">{resourceTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container cursor-pointer shrink-0"
            aria-label="닫기"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-surface-container-low border border-outline-variant">
            <button
              type="button"
              onClick={() => setTargetType("user")}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                targetType === "user"
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Mail size={13} />
              <span>이메일로 공유</span>
            </button>
            <button
              type="button"
              onClick={() => setTargetType("group")}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                targetType === "group"
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Users size={13} />
              <span>스터디 그룹 공유</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {targetType === "user" ? (
              <input
                type="email"
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                placeholder="받는 사람 이메일 입력 (예: friend@example.com)"
                className="w-full px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-hidden focus:border-primary"
              />
            ) : groups.length === 0 ? (
              <div className="p-3 rounded-lg bg-surface-container-low border border-outline-variant ui-caption text-on-surface-variant">
                가입된 스터디 그룹이 없습니다. 스터디 그룹 메뉴에서 먼저 그룹을 만들거나 가입해 주세요.
              </div>
            ) : (
              <select
                value={selectedGroupId}
                onChange={(e) => setSelectedGroupId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface focus:outline-hidden focus:border-primary cursor-pointer"
              >
                <option value="">스터디 그룹 선택...</option>
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>
                    {g.name}
                    {g.category ? ` (${g.category})` : ""}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center justify-between gap-2">
              <select
                value={permission}
                onChange={(e) => setPermission(e.target.value as "viewer" | "editor")}
                className="px-3 py-1.5 rounded-lg bg-surface-container-low border border-outline-variant text-xs text-on-surface focus:outline-hidden focus:border-primary cursor-pointer"
              >
                <option value="viewer">열람 · 풀기 · 복사 가능</option>
                <option value="editor">함께 편집 가능</option>
              </select>

              <button
                type="submit"
                disabled={isSubmitting || (targetType === "group" && groups.length === 0)}
                className="ui-button px-4 py-2 rounded-lg bg-primary text-on-primary text-xs hover:opacity-90 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "공유 중..." : "공유 추가"}
              </button>
            </div>
          </form>

          <div className="pt-3 border-t border-outline-variant space-y-2">
            <h4 className="ui-card-title text-on-surface">현재 공유 중인 대상 ({shares.length})</h4>
            {isLoading ? (
              <div className="py-6 text-center">
                <Loader2 size={18} className="animate-spin text-primary mx-auto" />
              </div>
            ) : shares.length === 0 ? (
              <p className="py-4 text-center ui-caption text-on-surface-variant">
                아직 공유된 사용자나 스터디 그룹이 없습니다.
              </p>
            ) : (
              <div className="space-y-1.5">
                {shares.map((s) => (
                  <div
                    key={s._id}
                    className="px-3 py-2 rounded-lg bg-surface-container-low border border-outline-variant flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {s.targetType === "group" ? (
                        <Users size={13} className="text-primary shrink-0" />
                      ) : (
                        <Mail size={13} className="text-primary shrink-0" />
                      )}
                      <span className="text-xs font-medium text-on-surface truncate">
                        {s.targetType === "group" ? s.targetGroupName || "스터디 그룹" : s.targetEmail}
                      </span>
                      <span className="ui-badge px-1.5 py-0.5 rounded bg-surface-container text-on-surface-variant shrink-0">
                        {s.permission === "editor" ? "편집" : "열람"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(s._id)}
                      className="p-1 rounded text-on-surface-variant hover:text-error hover:bg-error/10 cursor-pointer shrink-0"
                      title="공유 해제"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
