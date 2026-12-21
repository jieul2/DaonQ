"use client";

import { useSession } from "next-auth/react";
import { Users, RefreshCw, Loader2 } from "lucide-react";
import { useAdminAccounts } from "./accounts/useAdminAccounts";
import { AccountsToolbar } from "./accounts/AccountsToolbar";
import { AccountCard } from "./accounts/AccountCard";
import { UserDetailModal } from "./accounts/modals/UserDetailModal";

export type { UserAccountType } from "./accounts/types";
export { getAuthProvider } from "./accounts/accountUtils";

export function AdminAccountsModule() {
  const { data: session } = useSession();
  const {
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
  } = useAdminAccounts();

  return (
    <div className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant pb-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
            <Users size={18} />
          </div>
          <div>
            <h2 className="ui-section-title text-on-surface">사용자 계정 및 권한 관리</h2>
            <p className="ui-caption text-on-surface-variant font-light">
              전체 가입자 {stats.total}명 (Google {stats.google}명 · Kakao {stats.kakao}명 · 일반{" "}
              {stats.regular}명 · 관리자 {stats.admin}명)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={fetchAdminUsers}
          disabled={isLoadingUsers}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-container-low hover:bg-surface-container border border-outline-variant text-on-surface ui-caption font-medium transition-colors cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw size={12} className={isLoadingUsers ? "animate-spin text-primary" : ""} />
          <span>새로고침</span>
        </button>
      </div>

      <AccountsToolbar
        searchQuery={searchUserQuery}
        onSearchChange={setSearchUserQuery}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        stats={stats}
      />

      {isLoadingUsers ? (
        <div className="py-12 flex flex-col items-center justify-center gap-2 text-center">
          <Loader2 size={24} className="animate-spin text-primary" />
          <span className="ui-caption text-on-surface-variant">사용자 목록 불러오는 중...</span>
        </div>
      ) : filteredAdminUsers.length === 0 ? (
        <div className="py-12 text-center text-on-surface-variant text-xs bg-surface-container-low/30 rounded-lg border border-dashed border-outline-variant">
          일치하는 사용자가 없습니다.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredAdminUsers.map((user) => (
            <AccountCard key={user._id} user={user} onSelect={setSelectedUser} />
          ))}
        </div>
      )}

      <UserDetailModal
        user={selectedUser}
        currentUserEmail={session?.user?.email}
        onClose={() => setSelectedUser(null)}
        onToggleRole={handleToggleUserRole}
      />
    </div>
  );
}
