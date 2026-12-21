"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useSettings } from "../../SettingsContext";
import { alertModal } from "@/lib/alert";
import { toast } from "@/lib/toast";
import { getAuthProvider } from "./accountUtils";
import type { AccountFilter, AccountStats, UserAccountType } from "./types";

export function useAdminAccounts() {
  const { markSaved, setSaveStatus } = useSettings();

  const [adminUsers, setAdminUsers] = useState<UserAccountType[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserAccountType | null>(null);
  const [searchUserQuery, setSearchUserQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<AccountFilter>("all");
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);

  const fetchAdminUsers = useCallback(async () => {
    setIsLoadingUsers(true);
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setAdminUsers(data);
        }
      }
    } catch {
      toast.error("사용자 목록을 불러오지 못했습니다.");
    } finally {
      setIsLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/users");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (Array.isArray(data)) {
            setAdminUsers(data);
          }
        }
      } catch {
        if (!ignore) toast.error("사용자 목록을 불러오지 못했습니다.");
      } finally {
        if (!ignore) setIsLoadingUsers(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const handleToggleUserRole = useCallback(
    async (userId: string, currentRole: "admin" | "user") => {
      const targetRole = currentRole === "admin" ? "user" : "admin";
      const confirmMsg =
        targetRole === "admin"
          ? "해당 사용자를 관리자로 승격하시겠습니까?"
          : "해당 사용자의 관리자 권한을 회수하시겠습니까?";

      const confirmed = await alertModal.confirm({
        title: targetRole === "admin" ? "관리자 승격" : "관리자 권한 회수",
        message: confirmMsg,
        confirmText: targetRole === "admin" ? "승격" : "회수",
        cancelText: "취소",
        isDestructive: targetRole === "user",
      });
      if (!confirmed) return false;

      setSaveStatus("saving");
      try {
        const res = await fetch("/api/users", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ _id: userId, role: targetRole }),
        });

        if (res.ok) {
          setAdminUsers((prev) =>
            prev.map((u) => (u._id === userId ? { ...u, role: targetRole } : u))
          );
          setSelectedUser((prev) =>
            prev && prev._id === userId ? { ...prev, role: targetRole } : prev
          );
          markSaved();
          toast.success(
            `권한이 '${targetRole === "admin" ? "관리자" : "일반 유저"}'(으)로 변경되었습니다.`
          );
          return true;
        } else {
          setSaveStatus("error");
          toast.error("권한 변경 실패");
          return false;
        }
      } catch {
        setSaveStatus("error");
        toast.error("서버 통신 실패");
        return false;
      }
    },
    [markSaved, setSaveStatus]
  );

  const stats = useMemo<AccountStats>(() => {
    let admin = 0;
    let regular = 0;
    let google = 0;
    let kakao = 0;

    for (const u of adminUsers) {
      if (u.role === "admin") admin += 1;
      else regular += 1;

      if (getAuthProvider(u) === "kakao") kakao += 1;
      else google += 1;
    }

    return {
      total: adminUsers.length,
      admin,
      regular,
      google,
      kakao,
    };
  }, [adminUsers]);

  const filteredAdminUsers = useMemo(() => {
    let list = adminUsers;

    if (activeFilter === "google") {
      list = list.filter((u) => getAuthProvider(u) === "google");
    } else if (activeFilter === "kakao") {
      list = list.filter((u) => getAuthProvider(u) === "kakao");
    } else if (activeFilter === "admin") {
      list = list.filter((u) => u.role === "admin");
    }

    if (!searchUserQuery.trim()) return list;
    const q = searchUserQuery.toLowerCase().trim();
    return list.filter((u) => {
      const provider = getAuthProvider(u);
      return (
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        provider.includes(q) ||
        (q === "카카오" && provider === "kakao") ||
        (q === "구글" && provider === "google")
      );
    });
  }, [adminUsers, activeFilter, searchUserQuery]);

  return {
    adminUsers,
    filteredAdminUsers,
    selectedUser,
    setSelectedUser,
    searchUserQuery,
    setSearchUserQuery,
    activeFilter,
    setActiveFilter,
    isLoadingUsers,
    stats,
    fetchAdminUsers,
    handleToggleUserRole,
  };
}
