"use client";

import React from "react";
import type { ApiSpecItem, ErdRelation, ErdTable, FunctionalSpecItem } from "./types";
import { ErdSpecsTab } from "./ErdSpecsTab";

interface ErdSpecsSectionProps {
  tables: ErdTable[];
  relations: ErdRelation[];
  architectureMd: string;
  functionalSpecs: FunctionalSpecItem[];
  apiSpecs: ApiSpecItem[];
  onArchitectureMdChange: (val: string) => void;
  onFunctionalSpecsChange: (next: FunctionalSpecItem[]) => void;
  onApiSpecsChange: (next: ApiSpecItem[]) => void;
  onAutoSave: (
    tables: ErdTable[],
    relations: ErdRelation[],
    arch: string,
    func: FunctionalSpecItem[],
    api: ApiSpecItem[]
  ) => void;
}

export function ErdSpecsSection({
  tables,
  relations,
  architectureMd,
  functionalSpecs,
  apiSpecs,
  onArchitectureMdChange,
  onFunctionalSpecsChange,
  onApiSpecsChange,
  onAutoSave,
}: ErdSpecsSectionProps) {
  return (
    <ErdSpecsTab
      architectureMd={architectureMd}
      functionalSpecs={functionalSpecs}
      apiSpecs={apiSpecs}
      onArchitectureMdChange={(val) => {
        onArchitectureMdChange(val);
        onAutoSave(tables, relations, val, functionalSpecs, apiSpecs);
      }}
      onAddFunctionalSpec={() => {
        const newItem: FunctionalSpecItem = {
          id: `fn_${Date.now()}`,
          module: "신규 모듈",
          title: "새 기능 요구사항",
          description: "기능에 대한 상세 정의 및 동작 방식을 입력하세요.",
          priority: "medium",
          status: "todo",
          assignee: "담당자",
        };
        const updated = [...functionalSpecs, newItem];
        onFunctionalSpecsChange(updated);
        onAutoSave(tables, relations, architectureMd, updated, apiSpecs);
      }}
      onUpdateFunctionalSpec={(id, partial) => {
        const updated = functionalSpecs.map((f) => (f.id === id ? { ...f, ...partial } : f));
        onFunctionalSpecsChange(updated);
        onAutoSave(tables, relations, architectureMd, updated, apiSpecs);
      }}
      onDeleteFunctionalSpec={(id) => {
        const updated = functionalSpecs.filter((f) => f.id !== id);
        onFunctionalSpecsChange(updated);
        onAutoSave(tables, relations, architectureMd, updated, apiSpecs);
      }}
      onAddApiSpec={() => {
        const newApi: ApiSpecItem = {
          id: `api_${Date.now()}`,
          method: "GET",
          endpoint: "/api/new-route",
          description: "새로운 API 엔드포인트 설명",
          requestParams: "Query or Body",
          authRequired: "user",
          responseStatus: "200 OK",
        };
        const updated = [...apiSpecs, newApi];
        onApiSpecsChange(updated);
        onAutoSave(tables, relations, architectureMd, functionalSpecs, updated);
      }}
      onUpdateApiSpec={(id, partial) => {
        const updated = apiSpecs.map((a) => (a.id === id ? { ...a, ...partial } : a));
        onApiSpecsChange(updated);
        onAutoSave(tables, relations, architectureMd, functionalSpecs, updated);
      }}
      onDeleteApiSpec={(id) => {
        const updated = apiSpecs.filter((a) => a.id !== id);
        onApiSpecsChange(updated);
        onAutoSave(tables, relations, architectureMd, functionalSpecs, updated);
      }}
    />
  );
}
