"use client";

import React, { useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { RefreshCw, Loader2 } from "lucide-react";
import { Pagination } from "@/components/common/Pagination";
import { GoogleIcon, KakaoIcon } from "../common/AuthIcons";
import { useAdminAccounts } from "./accounts/useAdminAccounts";
import { AccountsToolbar } from "./accounts/AccountsToolbar";
import { getAuthProvider } from "./accounts/accountUtils";
import { UserDetailModal } from "./accounts/modals/UserDetailModal";

export type { UserAccountType } from "./accounts/types";
export { getAuthProvider } from "./accounts/accountUtils";

const PAGE_SIZE = 15;

export function AdminAccountsModule() {
  const { data: session } = useSession();
  const [page, setPage] = useState(1);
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

  const totalPages = Math.max(1, Math.ceil(filteredAdminUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedUsers = useMemo(
    () => filteredAdminUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredAdminUsers, safePage]
  );

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="ui-section-title text-on-surface">계정 관리</h2>
          <span className="text-xs text-on-surface-variant tabular-nums">{stats.total}명</span>
        </div>

        <button
          type="button"
          onClick={fetchAdminUsers}
          disabled={isLoadingUsers}
          className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer shrink-0"
        >
          <RefreshCw size={13} className={isLoadingUsers ? "animate-spin text-primary" : ""} />
          <span>새로고침</span>
        </button>
      </div>

      <AccountsToolbar
        searchQuery={searchUserQuery}
        onSearchChange={(q) => {
          setSearchUserQuery(q);
          setPage(1);
        }}
        activeFilter={activeFilter}
        onFilterChange={(f) => {
          setActiveFilter(f);
          setPage(1);
        }}
        stats={stats}
      />

      {isLoadingUsers ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-on-surface-variant">
          <Loader2 size={16} className="animate-spin text-primary" />
          <span>불러오는 중...</span>
        </div>
      ) : filteredAdminUsers.length === 0 ? (
        <div className="py-12 text-center text-on-surface-variant text-xs rounded-lg border border-dashed border-outline-variant">
          일치하는 계정이 없습니다.
        </div>
      ) : (
        <>
          <div className="rounded-lg border border-outline-variant bg-surface-container-lowest overflow-hidden">
            <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2 bg-surface-container-low border-b border-outline-variant text-xs font-medium text-on-surface-variant">
              <div className="col-span-3">이름</div>
              <div className="col-span-4">이메일</div>
              <div className="col-span-2">인증</div>
              <div className="col-span-1">권한</div>
              <div className="col-span-2 text-right">최근 로그인</div>
            </div>

            <ul className="divide-y divide-outline-variant">
              {pagedUsers.map((user) => {
                const provider = getAuthProvider(user);
                return (
                  <li
                    key={user._id}
                    onClick={() => setSelectedUser(user)}
                    className="grid grid-cols-1 md:grid-cols-12 gap-1.5 md:gap-3 px-4 py-2.5 items-center hover:bg-surface-container-low transition-colors cursor-pointer"
                  >
                    <div className="md:col-span-3 flex items-center gap-2.5 min-w-0">
                      {user.image ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={user.image}
                          alt={user.name || user.email}
                          className="w-7 h-7 rounded-full object-cover border border-outline-variant shrink-0"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-surface-container text-on-surface-variant text-xs font-medium flex items-center justify-center shrink-0">
                          {(user.name || user.email)[0]?.toUpperCase()}
                        </div>
                      )}
                      <span className="text-sm font-medium text-on-surface truncate">
                        {user.name || "학습자"}
                      </span>
                    </div>

                    <div className="md:col-span-4 text-xs text-on-surface-variant truncate pl-9 md:pl-0">
                      {user.email}
                    </div>

                    <div className="md:col-span-2 pl-9 md:pl-0">
                      {provider === "kakao" ? (
                        <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant">
                          <KakaoIcon className="w-3 h-3 text-[#3C1E1E] dark:text-[#FEE500]" />
                          카카오
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-on-surface-variant">
                          <GoogleIcon className="w-3 h-3" />
                          Google
                        </span>
                      )}
                    </div>

                    <div className="md:col-span-1 pl-9 md:pl-0">
                      <span
                        className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${
                          user.role === "admin"
                            ? "bg-primary/10 text-primary"
                            : "bg-surface-container text-on-surface-variant"
                        }`}
                      >
                        {user.role === "admin" ? "관리자" : "일반"}
                      </span>
                    </div>

                    <div className="md:col-span-2 md:text-right text-xs text-on-surface-variant tabular-nums pl-9 md:pl-0">
                      {user.lastLoginAt
                        ? new Date(user.lastLoginAt).toLocaleDateString("ko-KR")
                        : "-"}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <Pagination
            currentPage={safePage}
            totalItems={filteredAdminUsers.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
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
