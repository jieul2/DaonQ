"use client";

import { useMemo, useState } from "react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type {
  ApiSpecItem,
  ErdRelation,
  ErdTable,
  ExportFormat,
  FunctionalSpecItem,
  RevisionSnapshot,
} from "./types";
import {
  generateMermaidErd,
  generateSqlDdl,
  generateTypeScriptTypes,
} from "./erdPresets";

interface UseErdExportAndRevisionsParams {
  specId: string | null;
  projectTitle: string;
  projectVersion: string;
  tables: ErdTable[];
  relations: ErdRelation[];
  architectureMd: string;
  functionalSpecs: FunctionalSpecItem[];
  apiSpecs: ApiSpecItem[];
  revisions: RevisionSnapshot[];
  setProjectVersion: React.Dispatch<React.SetStateAction<string>>;
  setTables: React.Dispatch<React.SetStateAction<ErdTable[]>>;
  setRelations: React.Dispatch<React.SetStateAction<ErdRelation[]>>;
  setArchitectureMd: React.Dispatch<React.SetStateAction<string>>;
  setFunctionalSpecs: React.Dispatch<React.SetStateAction<FunctionalSpecItem[]>>;
  setApiSpecs: React.Dispatch<React.SetStateAction<ApiSpecItem[]>>;
  setRevisions: React.Dispatch<React.SetStateAction<RevisionSnapshot[]>>;
  triggerAutoSave: (
    tables: ErdTable[],
    relations: ErdRelation[],
    arch: string,
    func: FunctionalSpecItem[],
    api: ApiSpecItem[]
  ) => void;
}

export function useErdExportAndRevisions({
  specId,
  projectTitle,
  projectVersion,
  tables,
  relations,
  architectureMd,
  functionalSpecs,
  apiSpecs,
  revisions,
  setProjectVersion,
  setTables,
  setRelations,
  setArchitectureMd,
  setFunctionalSpecs,
  setApiSpecs,
  setRevisions,
  triggerAutoSave,
}: UseErdExportAndRevisionsParams) {
  const [isCommitModalOpen, setIsCommitModalOpen] = useState(false);
  const [commitVersionInput, setCommitVersionInput] = useState("");
  const [commitMessageInput, setCommitMessageInput] = useState("");
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("mermaid");
  const [selectedRevisionForDiff, setSelectedRevisionForDiff] = useState<RevisionSnapshot | null>(
    null
  );

  const handleCommitRevision = async () => {
    if (!commitMessageInput.trim()) {
      toast.warning("커밋 메시지(변경 내역 설명)를 입력해주세요.");
      return;
    }
    const versionTag = commitVersionInput.trim() || projectVersion;
    try {
      const res = await fetch("/api/erd/revisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ specId, version: versionTag, message: commitMessageInput.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setProjectVersion(versionTag);
        setRevisions(data.revisions || []);
        setIsCommitModalOpen(false);
        setCommitMessageInput("");
        toast.success(`버전 v${versionTag} 스냅샷이 커밋되었습니다.`);
      } else {
        toast.error("리비전 커밋에 실패했습니다.");
      }
    } catch {
      toast.error("서버 통신 중 오류가 발생했습니다.");
    }
  };

  const handleRollback = async (rev: RevisionSnapshot) => {
    const confirmed = await alertModal.confirm({
      title: "버전 롤백 확인",
      message: `v${rev.version} ('${rev.message}') 시점의 스냅샷으로 현재 설계를 복원하시겠습니까? (현재 변경 내용은 덮어씌워집니다)`,
      confirmText: "복원하기",
      cancelText: "취소",
    });
    if (!confirmed || !rev.snapshot) return;

    setTables(rev.snapshot.tables || []);
    setRelations(rev.snapshot.relations || []);
    setArchitectureMd(rev.snapshot.architectureMd || "");
    setFunctionalSpecs(rev.snapshot.functionalSpecs || []);
    setApiSpecs(rev.snapshot.apiSpecs || []);
    setProjectVersion(rev.version);
    triggerAutoSave(
      rev.snapshot.tables || [],
      rev.snapshot.relations || [],
      rev.snapshot.architectureMd || "",
      rev.snapshot.functionalSpecs || [],
      rev.snapshot.apiSpecs || []
    );
    toast.success(`v${rev.version} 시점으로 복원되었습니다.`);
  };

  const exportCode = useMemo(() => {
    if (exportFormat === "mermaid") return generateMermaidErd(tables, relations);
    if (exportFormat === "sql") return generateSqlDdl(tables, relations);
    if (exportFormat === "ts") return generateTypeScriptTypes(tables);
    return JSON.stringify(
      {
        projectTitle,
        version: projectVersion,
        exportedAt: new Date().toISOString(),
        tables,
        relations,
        architectureMd,
        functionalSpecs,
        apiSpecs,
        revisions,
      },
      null,
      2
    );
  }, [
    exportFormat,
    tables,
    relations,
    projectTitle,
    projectVersion,
    architectureMd,
    functionalSpecs,
    apiSpecs,
    revisions,
  ]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(exportCode);
      toast.success("클립보드에 코드가 복사되었습니다.");
    } catch {
      toast.error("클립보드 복사 실패");
    }
  };

  const handleDownloadFile = () => {
    const extensions = { mermaid: "mmd", sql: "sql", ts: "ts", json: "json" };
    const blob = new Blob([exportCode], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectTitle.replace(/\s+/g, "_")}_${projectVersion}.${extensions[exportFormat]}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("파일 다운로드가 완료되었습니다.");
  };

  return {
    isCommitModalOpen,
    setIsCommitModalOpen,
    commitVersionInput,
    setCommitVersionInput,
    commitMessageInput,
    setCommitMessageInput,
    isExportModalOpen,
    setIsExportModalOpen,
    exportFormat,
    setExportFormat,
    selectedRevisionForDiff,
    setSelectedRevisionForDiff,
    exportCode,
    handleCommitRevision,
    handleRollback,
    handleCopyCode,
    handleDownloadFile,
  };
}
