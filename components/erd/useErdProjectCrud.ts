"use client";

import { useState } from "react";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type {
  ApiSpecItem,
  ErdRelation,
  ErdTable,
  FunctionalSpecItem,
} from "./types";
import {
  BLANK_API_SPECS,
  BLANK_ARCHITECTURE_MD,
  BLANK_FUNCTIONAL_SPECS,
  BLANK_RELATIONS,
  BLANK_TABLES,
  SAMPLE_API_SPECS,
  SAMPLE_ARCHITECTURE_MD,
  SAMPLE_FUNCTIONAL_SPECS,
  SAMPLE_STARTER_RELATIONS,
  SAMPLE_STARTER_TABLES,
} from "./erdPresets";

interface UseErdProjectCrudParams {
  router: AppRouterInstance;
  specId: string | null;
  queryId: string | null;
  fetchProjectsList: () => Promise<unknown[]>;
  setTables: React.Dispatch<React.SetStateAction<ErdTable[]>>;
  setRelations: React.Dispatch<React.SetStateAction<ErdRelation[]>>;
  setArchitectureMd: React.Dispatch<React.SetStateAction<string>>;
  setFunctionalSpecs: React.Dispatch<React.SetStateAction<FunctionalSpecItem[]>>;
  setApiSpecs: React.Dispatch<React.SetStateAction<ApiSpecItem[]>>;
  triggerAutoSave: (
    tables: ErdTable[],
    relations: ErdRelation[],
    arch: string,
    func: FunctionalSpecItem[],
    api: ApiSpecItem[]
  ) => void;
}

export function useErdProjectCrud({
  router,
  specId,
  queryId,
  fetchProjectsList,
  setTables,
  setRelations,
  setArchitectureMd,
  setFunctionalSpecs,
  setApiSpecs,
  triggerAutoSave,
}: UseErdProjectCrudParams) {
  const [isProjectListModalOpen, setIsProjectListModalOpen] = useState(false);
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [newProjectTitle, setNewProjectTitle] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [newProjectTemplate, setNewProjectTemplate] = useState<"blank" | "sample">("blank");

  const handleCreateNewProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectTitle.trim()) {
      toast.warning("프로젝트 이름을 입력해주세요.");
      return;
    }

    const isSample = newProjectTemplate === "sample";
    try {
      const res = await fetch("/api/erd", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newProjectTitle.trim(),
          description: newProjectDesc.trim(),
          version: "1.0.0",
          status: "in_progress",
          tables: isSample ? SAMPLE_STARTER_TABLES : BLANK_TABLES,
          relations: isSample ? SAMPLE_STARTER_RELATIONS : BLANK_RELATIONS,
          architectureMd: isSample ? SAMPLE_ARCHITECTURE_MD : BLANK_ARCHITECTURE_MD,
          functionalSpecs: isSample ? SAMPLE_FUNCTIONAL_SPECS : BLANK_FUNCTIONAL_SPECS,
          apiSpecs: isSample ? SAMPLE_API_SPECS : BLANK_API_SPECS,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setIsNewProjectModalOpen(false);
        setNewProjectTitle("");
        setNewProjectDesc("");
        toast.success(`'${newProjectTitle.trim()}' 프로젝트가 생성되었습니다.`);
        if (data.spec?._id) {
          await fetchProjectsList();
          router.push(`/erd?id=${data.spec._id}`);
        }
      }
    } catch {
      toast.error("프로젝트 생성에 실패했습니다.");
    }
  };

  const handleDeleteProject = async (id: string, title: string) => {
    const confirmed = await alertModal.confirm({
      title: "프로젝트 삭제 확인",
      message: `'${title}' 프로젝트와 모든 ERD, 명세서 데이터를 삭제하시겠습니까?`,
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/erd?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("프로젝트가 삭제되었습니다.");
        await fetchProjectsList();
        if (id === specId || id === queryId) router.push("/erd");
      }
    } catch {
      toast.error("프로젝트 삭제에 실패했습니다.");
    }
  };

  const handleLoadSampleTemplate = async () => {
    const confirmed = await alertModal.confirm({
      title: "기본 스타터 샘플 로드",
      message:
        "표준 User, Post, Comment 3개 엔티티 샘플을 현재 워크스페이스에 불러오시겠습니까? (기존 편집 내용은 덮어씌워집니다)",
      confirmText: "불러오기",
      cancelText: "취소",
    });
    if (!confirmed) return;

    setTables(SAMPLE_STARTER_TABLES);
    setRelations(SAMPLE_STARTER_RELATIONS);
    setArchitectureMd(SAMPLE_ARCHITECTURE_MD);
    setFunctionalSpecs(SAMPLE_FUNCTIONAL_SPECS);
    setApiSpecs(SAMPLE_API_SPECS);
    triggerAutoSave(
      SAMPLE_STARTER_TABLES,
      SAMPLE_STARTER_RELATIONS,
      SAMPLE_ARCHITECTURE_MD,
      SAMPLE_FUNCTIONAL_SPECS,
      SAMPLE_API_SPECS
    );
    toast.success("기본 스타터 스키마가 로드되었습니다.");
  };

  return {
    isProjectListModalOpen,
    setIsProjectListModalOpen,
    isNewProjectModalOpen,
    setIsNewProjectModalOpen,
    newProjectTitle,
    setNewProjectTitle,
    newProjectDesc,
    setNewProjectDesc,
    newProjectTemplate,
    setNewProjectTemplate,
    handleCreateNewProject,
    handleDeleteProject,
    handleLoadSampleTemplate,
  };
}
