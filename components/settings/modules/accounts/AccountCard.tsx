"use client";

import { GoogleIcon, KakaoIcon } from "../../common/AuthIcons";
import { getAuthProvider } from "./accountUtils";
import type { UserAccountType } from "./types";

interface AccountCardProps {
  user: UserAccountType;
  onSelect: (user: UserAccountType) => void;
}

export function AccountCard({ user, onSelect }: AccountCardProps) {
  const provider = getAuthProvider(user);

  return (
    <div
      onClick={() => onSelect(user)}
      className="p-3.5 rounded-lg bg-surface-container-low/60 hover:bg-surface-container-low border border-outline-variant hover:border-primary/50 transition-all cursor-pointer flex flex-col justify-between gap-3 group shadow-xs"
    >
      <div className="flex items-start gap-3">
        {user.image ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={user.image}
            alt={user.name || user.email}
            className="w-10 h-10 rounded-full object-cover border border-outline-variant shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 border border-primary/20 text-sm">
            {user.name ? user.name[0].toUpperCase() : user.email[0].toUpperCase()}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-1">
            <span className="font-semibold text-on-surface truncate ui-card-title group-hover:text-primary transition-colors">
              {user.name || "학습자"}
            </span>

            <div className="flex items-center gap-1 shrink-0">
              {provider === "kakao" ? (
                <span
                  className="ui-badge px-1.5 py-0.5 rounded text-[10px] font-bold bg-[#FEE500]/25 text-[#855900] dark:text-[#FEE500] border border-[#FEE500]/40 flex items-center gap-1 shadow-2xs"
                  title="Kakao 계정 인증"
                >
                  <KakaoIcon className="w-2.5 h-2.5 text-[#3C1E1E] dark:text-[#FEE500]" />
                  <span>카카오</span>
                </span>
              ) : (
                <span
                  className="ui-badge px-1.5 py-0.5 rounded text-[10px] font-bold bg-surface-container text-on-surface-variant border border-outline-variant flex items-center gap-1 shadow-2xs"
                  title="Google 계정 인증"
                >
                  <GoogleIcon className="w-2.5 h-2.5" />
                  <span>Google</span>
                </span>
              )}

              <span
                className={`ui-badge px-1.5 py-0.5 rounded text-[10px] shrink-0 font-bold ${
                  user.role === "admin"
                    ? "bg-primary/15 text-primary border border-primary/30"
                    : "bg-surface-container text-on-surface-variant border border-outline-variant/60"
                }`}
              >
                {user.role === "admin" ? "관리자" : "일반"}
              </span>
            </div>
          </div>

          <p className="ui-caption text-on-surface-variant truncate font-mono text-[11px] mt-0.5">
            {user.email}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-outline-variant/50 ui-caption text-on-surface-variant">
        <span>
          최근:{" "}
          {user.lastLoginAt
            ? new Date(user.lastLoginAt).toLocaleDateString("ko-KR", {
                month: "numeric",
                day: "numeric",
              })
            : "-"}
        </span>
        <span className="text-primary text-[11px] font-medium group-hover:underline flex items-center gap-0.5">
          상세보기 &gt;
        </span>
      </div>
    </div>
  );
}
