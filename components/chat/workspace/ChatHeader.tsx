"use client";

import Link from "next/link";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";

export function ChatHeader() {
  return (
    <PageHeader
      title="채팅"
      actions={
        <Link
          href="/groups"
          className="ui-button inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface shrink-0 whitespace-nowrap"
        >
          <Users size={13} />
          <span>스터디 그룹</span>
        </Link>
      }
    />
  );
}
