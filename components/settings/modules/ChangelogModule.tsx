"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Loader2, RefreshCw, Search } from "lucide-react";
import { toast } from "@/lib/toast";
import {
  CHANGELOG_CATEGORIES,
  type ChangelogCategory,
  type ChangelogRelease,
} from "@/lib/changelog";
import { ChangelogReleaseCard } from "./changelog/ChangelogReleaseCard";

export function ChangelogModule() {
  const [releases, setReleases] = useState<ChangelogRelease[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ChangelogCategory>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedVersions, setExpandedVersions] = useState<Record<string, boolean>>({});

  const fetchChangelog = async (showToast = false) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/changelog", { cache: "no-store" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "fetch failed");
      }
      const data = await res.json();
      setReleases(Array.isArray(data.releases) ? data.releases : []);
      setUpdatedAt(typeof data.updatedAt === "string" ? data.updatedAt : null);
      if (showToast) toast.success("업데이트 노트를 새로고침했습니다.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "업데이트 노트를 불러오지 못했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/changelog", { cache: "no-store" });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "fetch failed");
        }
        const data = await res.json();
        if (!ignore) {
          setReleases(Array.isArray(data.releases) ? data.releases : []);
          setUpdatedAt(typeof data.updatedAt === "string" ? data.updatedAt : null);
        }
      } catch (err) {
        if (!ignore) {
          toast.error(err instanceof Error ? err.message : "업데이트 노트를 불러오지 못했습니다.");
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const availableCategories = useMemo(() => {
    const present = new Set<ChangelogCategory>();
    releases.forEach((r) => r.sections.forEach((s) => present.add(s.category)));
    return CHANGELOG_CATEGORIES.filter((c) => present.has(c));
  }, [releases]);

  const filteredReleases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return releases
      .map((release) => {
        const releaseMatches =
          !q ||
          release.version.toLowerCase().includes(q) ||
          release.title.toLowerCase().includes(q);
        const sections = release.sections
          .filter((sec) => categoryFilter === "ALL" || sec.category === categoryFilter)
          .map((sec) => ({
            ...sec,
            items:
              !q || releaseMatches
                ? sec.items
                : sec.items.filter((item) => item.toLowerCase().includes(q)),
          }))
          .filter((sec) => sec.items.length > 0);
        return { ...release, sections };
      })
      .filter((release) => release.sections.length > 0);
  }, [releases, categoryFilter, searchQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant">
        <div className="space-y-0.5 min-w-0">
          <h2 className="ui-section-title text-on-surface">업데이트 노트</h2>
          <p className="ui-caption text-on-surface-variant tabular-nums">
            {releases.length}개 버전
            {updatedAt
              ? ` · 최근 갱신 ${new Date(updatedAt).toLocaleString("ko-KR", {
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                })}`
              : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchChangelog(true)}
          disabled={isLoading}
          className="ui-caption inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer disabled:opacity-50 self-start sm:self-auto shrink-0"
        >
          <RefreshCw size={13} className={isLoading ? "animate-spin text-primary" : ""} />
          <span>새로고침</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-outline-variant">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar scrollbar-none">
          {(["ALL", ...availableCategories] as const).map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`relative pb-2.5 text-xs font-medium cursor-pointer shrink-0 transition-colors ${
                  active
                    ? "text-primary font-semibold"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {cat === "ALL" ? "전체" : cat}
                {active && (
                  <span className="absolute left-0 right-0 bottom-0 h-0.5 bg-primary rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        <div className="relative min-w-[200px] sm:w-56 pb-2">
          <Search
            size={14}
            className="absolute left-2.5 top-[11px] text-on-surface-variant pointer-events-none"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="내용 검색..."
            className="w-full pl-8 pr-3 py-1.5 rounded-md bg-surface-container-lowest border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="py-12 text-center">
          <Loader2 size={20} className="animate-spin text-primary mx-auto mb-2" />
          <p className="ui-caption text-on-surface-variant">불러오는 중입니다...</p>
        </div>
      ) : filteredReleases.length === 0 ? (
        <div className="py-12 text-center border-b border-outline-variant space-y-1">
          <p className="ui-card-title text-on-surface">조건에 맞는 내역이 없습니다.</p>
          <p className="ui-caption text-on-surface-variant">검색어나 분류 필터를 변경해 보세요.</p>
        </div>
      ) : (
        <div className="divide-y divide-outline-variant border-b border-outline-variant">
          {filteredReleases.map((release) => (
            <ChangelogReleaseCard
              key={release.version}
              release={release}
              isExpanded={Boolean(expandedVersions[release.version])}
              onToggle={() =>
                setExpandedVersions((prev) => ({
                  ...prev,
                  [release.version]: !prev[release.version],
                }))
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
