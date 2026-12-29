"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { RefreshCw, Search, X, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "@/lib/toast";

export interface AuditLogType {
  _id: string;
  userId?: string;
  email: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  endpoint: string;
  statusCode: number;
  level: "INFO" | "WARN" | "ERROR" | "SECURITY";
  ip: string;
  userAgent: string;
  responseTime: number;
  message: string;
  timestamp: string;
}

const METHOD_COLORS: Record<string, string> = {
  GET: "text-primary bg-primary/10",
  POST: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10",
  PUT: "text-amber-600 dark:text-amber-400 bg-amber-500/10",
  DELETE: "text-error bg-error/10",
};

export function AdminLogsModule() {
  const [adminLogs, setAdminLogs] = useState<AuditLogType[]>([]);
  const [logSearchQuery, setLogSearchQuery] = useState("");
  const [logMethodFilter, setLogMethodFilter] = useState<string>("ALL");
  const [logLevelFilter, setLogLevelFilter] = useState<string>("ALL");
  const [logPage, setLogPage] = useState<number>(1);
  const [logTotalPages, setLogTotalPages] = useState<number>(1);
  const [logTotalCount, setLogTotalCount] = useState<number>(0);
  const [isLoadingLogs, setIsLoadingLogs] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLogType | null>(null);

  useEffect(() => {
    if (!selectedLog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedLog(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedLog]);

  const fetchAdminLogs = useCallback(async () => {
    setIsLoadingLogs(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(logPage));
      params.set("limit", "25");
      if (logMethodFilter !== "ALL") params.set("method", logMethodFilter);
      if (logLevelFilter !== "ALL") params.set("level", logLevelFilter);

      const res = await fetch(`/api/logs?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAdminLogs(data.logs || []);
        setLogTotalPages(data.totalPages || 1);
        setLogTotalCount(data.total || 0);
      }
    } catch {
      toast.error("감사 로그를 불러오지 못했습니다.");
    } finally {
      setIsLoadingLogs(false);
    }
  }, [logPage, logMethodFilter, logLevelFilter]);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const params = new URLSearchParams();
        params.set("page", String(logPage));
        params.set("limit", "25");
        if (logMethodFilter !== "ALL") params.set("method", logMethodFilter);
        if (logLevelFilter !== "ALL") params.set("level", logLevelFilter);

        const res = await fetch(`/api/logs?${params.toString()}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          setAdminLogs(data.logs || []);
          setLogTotalPages(data.totalPages || 1);
          setLogTotalCount(data.total || 0);
        }
      } catch {
        if (!ignore) toast.error("감사 로그를 불러오지 못했습니다.");
      } finally {
        if (!ignore) setIsLoadingLogs(false);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [logPage, logMethodFilter, logLevelFilter]);

  const filteredAdminLogs = useMemo(() => {
    const q = logSearchQuery.toLowerCase().trim();
    if (!q) return adminLogs;
    return adminLogs.filter(
      (log) =>
        log.endpoint.toLowerCase().includes(q) ||
        (log.email && log.email.toLowerCase().includes(q)) ||
        (log.message && log.message.toLowerCase().includes(q)) ||
        (log.ip && log.ip.includes(q)) ||
        String(log.statusCode).includes(q)
    );
  }, [adminLogs, logSearchQuery]);

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-variant">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="ui-section-title text-on-surface">감사 로그</h2>
          <span className="text-xs text-on-surface-variant tabular-nums">
            {logTotalCount.toLocaleString()}건
          </span>
        </div>

        <button
          type="button"
          onClick={fetchAdminLogs}
          disabled={isLoadingLogs}
          className="ui-button inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low text-on-surface cursor-pointer shrink-0"
        >
          <RefreshCw size={13} className={isLoadingLogs ? "animate-spin text-primary" : ""} />
          <span>새로고침</span>
        </button>
      </div>

      {/* 필터 바 */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none"
          />
          <input
            type="text"
            placeholder="경로, 이메일, 메시지, IP 검색"
            value={logSearchQuery}
            onChange={(e) => setLogSearchQuery(e.target.value)}
            aria-label="로그 검색"
            className="w-full bg-surface-container-lowest pl-8 pr-7 py-1.5 rounded-md border border-outline-variant text-xs text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
          />
          {logSearchQuery && (
            <button
              type="button"
              onClick={() => setLogSearchQuery("")}
              aria-label="검색어 지우기"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <select
          value={logMethodFilter}
          onChange={(e) => {
            setLogMethodFilter(e.target.value);
            setLogPage(1);
          }}
          aria-label="메서드 필터"
          className="px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
        >
          <option value="ALL">메서드 전체</option>
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="DELETE">DELETE</option>
        </select>

        <select
          value={logLevelFilter}
          onChange={(e) => {
            setLogLevelFilter(e.target.value);
            setLogPage(1);
          }}
          aria-label="레벨 필터"
          className="px-2.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-lowest text-xs text-on-surface focus:outline-none focus:border-primary cursor-pointer"
        >
          <option value="ALL">레벨 전체</option>
          <option value="INFO">INFO</option>
          <option value="WARN">WARN</option>
          <option value="ERROR">ERROR</option>
        </select>
      </div>

      {/* 테이블 */}
      {isLoadingLogs ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-on-surface-variant">
          <Loader2 size={16} className="animate-spin text-primary" />
          <span>불러오는 중...</span>
        </div>
      ) : filteredAdminLogs.length === 0 ? (
        <div className="py-12 text-center rounded-lg border border-dashed border-outline-variant text-xs text-on-surface-variant">
          기록된 감사 로그가 없습니다.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface-container-lowest">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="bg-surface-container-low text-on-surface-variant border-b border-outline-variant">
              <tr>
                <th className="py-2 px-3 font-medium">시각</th>
                <th className="py-2 px-3 font-medium">메서드</th>
                <th className="py-2 px-3 font-medium">경로</th>
                <th className="py-2 px-3 font-medium">상태</th>
                <th className="py-2 px-3 font-medium">사용자</th>
                <th className="py-2 px-3 font-medium text-right">응답</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredAdminLogs.map((log) => (
                <tr
                  key={log._id}
                  onClick={() => setSelectedLog(log)}
                  className="hover:bg-surface-container-low/70 transition-colors cursor-pointer"
                >
                  <td className="py-2 px-3 text-on-surface-variant tabular-nums whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleTimeString("ko-KR")}
                  </td>
                  <td className="py-2 px-3">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${
                        METHOD_COLORS[log.method] || "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {log.method}
                    </span>
                  </td>
                  <td
                    className="py-2 px-3 text-on-surface font-mono truncate max-w-[240px]"
                    title={log.endpoint}
                  >
                    {log.endpoint}
                  </td>
                  <td className="py-2 px-3 tabular-nums">
                    <span className={log.statusCode >= 400 ? "text-error font-medium" : "text-on-surface"}>
                      {log.statusCode}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-on-surface-variant truncate max-w-[180px]">
                    {log.email || "-"}
                  </td>
                  <td className="py-2 px-3 text-right text-on-surface-variant tabular-nums">
                    {log.responseTime ? `${log.responseTime}ms` : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {logTotalPages > 1 && (
        <div className="flex items-center justify-between pt-1 text-xs text-on-surface-variant">
          <span className="tabular-nums">
            {logPage} / {logTotalPages} 페이지
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setLogPage((p) => Math.max(1, p - 1))}
              disabled={logPage <= 1}
              aria-label="이전 페이지"
              className="p-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => setLogPage((p) => Math.min(logTotalPages, p + 1))}
              disabled={logPage >= logTotalPages}
              aria-label="다음 페이지"
              className="p-1.5 rounded-md border border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="bg-surface-container-lowest border border-outline-variant rounded-lg p-5 w-full max-w-lg space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-3">
              <h3 className="text-base font-semibold text-on-surface">감사 로그 상세</h3>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="닫기"
                className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <dl className="divide-y divide-outline-variant text-xs">
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-on-surface-variant shrink-0">요청</dt>
                <dd className="text-on-surface font-mono text-right break-all">
                  {selectedLog.method} {selectedLog.endpoint}
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-on-surface-variant shrink-0">상태 / 응답</dt>
                <dd className="text-on-surface tabular-nums">
                  {selectedLog.statusCode} · {selectedLog.responseTime}ms
                </dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-on-surface-variant shrink-0">사용자 / IP</dt>
                <dd className="text-on-surface text-right break-all">
                  {selectedLog.email || "익명"} ({selectedLog.ip || "-"})
                </dd>
              </div>
              <div className="py-2 space-y-1">
                <dt className="text-on-surface-variant">메시지</dt>
                <dd className="text-on-surface">{selectedLog.message}</dd>
              </div>
              <div className="py-2 space-y-1">
                <dt className="text-on-surface-variant">User Agent</dt>
                <dd className="text-on-surface-variant break-all">{selectedLog.userAgent}</dd>
              </div>
            </dl>

            <div className="flex justify-end pt-2 border-t border-outline-variant">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="ui-button px-3.5 py-1.5 rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
