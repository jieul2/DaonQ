"use client";

import { useState } from "react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import type {
  ApiSpecItem,
  ErdField,
  ErdRelation,
  ErdTable,
  FunctionalSpecItem,
} from "./types";
import { computeErdAutoLayout } from "./erdLayout";

interface UseErdCanvasHandlersParams {
  tables: ErdTable[];
  relations: ErdRelation[];
  architectureMd: string;
  functionalSpecs: FunctionalSpecItem[];
  apiSpecs: ApiSpecItem[];
  pan: { x: number; y: number };
  zoom: number;
  setTables: React.Dispatch<React.SetStateAction<ErdTable[]>>;
  setRelations: React.Dispatch<React.SetStateAction<ErdRelation[]>>;
  setPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  triggerAutoSave: (
    tables: ErdTable[],
    relations: ErdRelation[],
    arch: string,
    func: FunctionalSpecItem[],
    api: ApiSpecItem[]
  ) => void;
}

export function useErdCanvasHandlers({
  tables,
  relations,
  architectureMd,
  functionalSpecs,
  apiSpecs,
  pan,
  zoom,
  setTables,
  setRelations,
  setPan,
  setZoom,
  triggerAutoSave,
}: UseErdCanvasHandlersParams) {
  const [isTableModalOpen, setIsTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<ErdTable | null>(null);
  const [tableFormName, setTableFormName] = useState("");
  const [tableFormComment, setTableFormComment] = useState("");
  const [tableFormColor, setTableFormColor] = useState("primary");

  const [isRelationModalOpen, setIsRelationModalOpen] = useState(false);
  const [relFromTable, setRelFromTable] = useState("");
  const [relFromField, setRelFromField] = useState("");
  const [relToTable, setRelToTable] = useState("");
  const [relToField, setRelToField] = useState("");
  const [relType, setRelType] = useState<"1:1" | "1:N" | "N:M">("1:N");
  const [relComment, setRelComment] = useState("");

  const handleOpenAddTableModal = () => {
    setEditingTable(null);
    setTableFormName("");
    setTableFormComment("");
    setTableFormColor("primary");
    setIsTableModalOpen(true);
  };

  const handleEditTable = (table: ErdTable) => {
    setEditingTable(table);
    setTableFormName(table.name);
    setTableFormComment(table.comment || "");
    setTableFormColor(table.color || "primary");
    setIsTableModalOpen(true);
  };

  const handleSaveTable = () => {
    if (!tableFormName.trim()) {
      toast.warning("테이블 이름을 입력해주세요.");
      return;
    }

    if (editingTable) {
      const updated = tables.map((t) =>
        t.id === editingTable.id
          ? {
              ...t,
              name: tableFormName.trim(),
              comment: tableFormComment.trim(),
              color: tableFormColor,
            }
          : t
      );
      setTables(updated);
      triggerAutoSave(updated, relations, architectureMd, functionalSpecs, apiSpecs);
      toast.success("테이블 정보가 수정되었습니다.");
    } else {
      const newTable: ErdTable = {
        id: `tbl_${Date.now()}`,
        name: tableFormName.trim(),
        comment: tableFormComment.trim(),
        color: tableFormColor,
        x: Math.round((-pan.x + 360) / zoom),
        y: Math.round((-pan.y + 240) / zoom),
        fields: [
          {
            id: `f_${Date.now()}_1`,
            name: "_id",
            type: "ObjectId",
            isPrimaryKey: true,
            isNullable: false,
            comment: "기본 키",
          },
          {
            id: `f_${Date.now()}_2`,
            name: "createdAt",
            type: "Date",
            comment: "생성 일시",
          },
        ],
      };
      const updated = [...tables, newTable];
      setTables(updated);
      triggerAutoSave(updated, relations, architectureMd, functionalSpecs, apiSpecs);
      toast.success(`'${newTable.name}' 테이블이 추가되었습니다.`);
    }
    setIsTableModalOpen(false);
  };

  const handleDeleteTable = async (tableId: string) => {
    const target = tables.find((t) => t.id === tableId);
    const confirmed = await alertModal.confirm({
      title: "테이블 삭제",
      message: `'${target?.name || "선택한"}' 테이블과 연결된 외래키 관계를 모두 삭제하시겠습니까?`,
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!confirmed) return;

    const updatedTables = tables.filter((t) => t.id !== tableId);
    const updatedRelations = relations.filter(
      (r) => r.fromTable !== tableId && r.toTable !== tableId
    );
    setTables(updatedTables);
    setRelations(updatedRelations);
    triggerAutoSave(updatedTables, updatedRelations, architectureMd, functionalSpecs, apiSpecs);
    toast.success("테이블이 삭제되었습니다.");
  };

  const handleAddField = (tableId: string) => {
    const newField: ErdField = {
      id: `fld_${Date.now()}`,
      name: "new_column",
      type: "String",
      isNullable: true,
      comment: "새로운 컬럼",
    };
    const updated = tables.map((t) =>
      t.id === tableId ? { ...t, fields: [...t.fields, newField] } : t
    );
    setTables(updated);
    triggerAutoSave(updated, relations, architectureMd, functionalSpecs, apiSpecs);
  };

  const handleUpdateField = (tableId: string, fieldId: string, partial: Partial<ErdField>) => {
    const updated = tables.map((t) => {
      if (t.id !== tableId) return t;
      return {
        ...t,
        fields: t.fields.map((f) => (f.id === fieldId ? { ...f, ...partial } : f)),
      };
    });
    setTables(updated);
    triggerAutoSave(updated, relations, architectureMd, functionalSpecs, apiSpecs);
  };

  const handleDeleteField = (tableId: string, fieldId: string) => {
    const updated = tables.map((t) => {
      if (t.id !== tableId) return t;
      return { ...t, fields: t.fields.filter((f) => f.id !== fieldId) };
    });
    setTables(updated);
    triggerAutoSave(updated, relations, architectureMd, functionalSpecs, apiSpecs);
  };

  const handleUpdateTablePos = (tableId: string, dx: number, dy: number) => {
    setTables((prev) =>
      prev.map((t) =>
        t.id === tableId ? { ...t, x: Math.round(t.x + dx), y: Math.round(t.y + dy) } : t
      )
    );
  };

  const handleTableDragEnd = () => {
    triggerAutoSave(tables, relations, architectureMd, functionalSpecs, apiSpecs);
  };

  const handleAutoLayout = () => {
    if (tables.length === 0) return;
    const updated = computeErdAutoLayout(tables);
    setTables(updated);
    setPan({ x: 40, y: 40 });
    setZoom(1);
    triggerAutoSave(updated, relations, architectureMd, functionalSpecs, apiSpecs);
    toast.success("테이블이 자동 정렬되었습니다.");
  };

  const handleDuplicateTable = (tableId: string) => {
    const src = tables.find((t) => t.id === tableId);
    if (!src) return;
    const duplicated: ErdTable = {
      ...src,
      id: `tbl_${Date.now()}`,
      name: `${src.name}_copy`,
      x: src.x + 40,
      y: src.y + 40,
      fields: src.fields.map((f) => ({
        ...f,
        id: `fld_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      })),
    };
    const updated = [...tables, duplicated];
    setTables(updated);
    triggerAutoSave(updated, relations, architectureMd, functionalSpecs, apiSpecs);
    toast.success(`'${duplicated.name}' 테이블이 복제되었습니다.`);
  };

  const handleChangeTableColor = (tableId: string, color: string) => {
    const updated = tables.map((t) => (t.id === tableId ? { ...t, color } : t));
    setTables(updated);
    triggerAutoSave(updated, relations, architectureMd, functionalSpecs, apiSpecs);
  };

  const handleConnectRelation = (
    fromTableId: string,
    toTableId: string,
    fromFieldId?: string,
    toFieldId?: string
  ) => {
    if (fromTableId === toTableId && fromFieldId === toFieldId) {
      toast.warning("자기 자신과의 관계는 연결할 수 없습니다.");
      return;
    }
    const fromT = tables.find((t) => t.id === fromTableId);
    const toT = tables.find((t) => t.id === toTableId);
    if (!fromT || !toT) return;

    const fromFk = fromFieldId
      ? fromT.fields.find((f) => f.id === fromFieldId || f.name === fromFieldId)
      : fromT.fields.find((f) => f.isPrimaryKey) || fromT.fields[0];

    const toFk = toFieldId
      ? toT.fields.find((f) => f.id === toFieldId || f.name === toFieldId)
      : toT.fields.find((f) => f.isPrimaryKey) || toT.fields[0];

    const exists = relations.some(
      (r) =>
        (r.fromTable === fromTableId &&
          r.fromField === fromFk?.id &&
          r.toTable === toTableId &&
          r.toField === toFk?.id) ||
        (r.fromTable === toTableId &&
          r.fromField === toFk?.id &&
          r.toTable === fromTableId &&
          r.toField === fromFk?.id)
    );
    if (exists) {
      toast.info(
        `이미 '${fromT.name}.${fromFk?.name}' ↔ '${toT.name}.${toFk?.name}' 관계가 연결되어 있습니다.`
      );
      return;
    }

    const newRel: ErdRelation = {
      id: `rel_${Date.now()}`,
      fromTable: fromTableId,
      fromField: fromFk?.id || "",
      toTable: toTableId,
      toField: toFk?.id || "",
      type: "1:N",
      comment: `${fromT.name}.${fromFk?.name || "id"} - ${toT.name}.${toFk?.name || "id"}`,
    };
    const updated = [...relations, newRel];
    setRelations(updated);
    triggerAutoSave(tables, updated, architectureMd, functionalSpecs, apiSpecs);
    toast.success(
      `'${fromT.name}.${fromFk?.name || "id"}' ↔ '${toT.name}.${toFk?.name || "id"}' 관계가 연결되었습니다.`
    );
  };

  const handleOpenAddRelationModal = () => {
    if (tables.length < 2) {
      toast.warning("관계를 연결하려면 최소 2개 이상의 테이블이 필요합니다.");
      return;
    }
    setRelFromTable(tables[0].id);
    setRelFromField(tables[0].fields[0]?.id || "");
    setRelToTable(tables[1].id);
    setRelToField(tables[1].fields[0]?.id || "");
    setRelType("1:N");
    setRelComment("");
    setIsRelationModalOpen(true);
  };

  const handleSaveRelation = () => {
    if (!relFromTable || !relToTable || !relFromField || !relToField) {
      toast.warning("시작 및 대상 테이블과 필드를 모두 선택해주세요.");
      return;
    }
    const newRel: ErdRelation = {
      id: `rel_${Date.now()}`,
      fromTable: relFromTable,
      fromField: relFromField,
      toTable: relToTable,
      toField: relToField,
      type: relType,
      comment: relComment.trim() || undefined,
    };
    const updated = [...relations, newRel];
    setRelations(updated);
    triggerAutoSave(tables, updated, architectureMd, functionalSpecs, apiSpecs);
    setIsRelationModalOpen(false);
    toast.success("테이블 간 관계가 연결되었습니다.");
  };

  const handleDeleteRelation = (relId: string) => {
    const updated = relations.filter((r) => r.id !== relId);
    setRelations(updated);
    triggerAutoSave(tables, updated, architectureMd, functionalSpecs, apiSpecs);
    toast.success("관계선이 삭제되었습니다.");
  };

  const handleToggleRelationType = (relId: string) => {
    const cycleMap: Record<string, "1:1" | "1:N" | "N:M"> = {
      "1:1": "1:N",
      "1:N": "N:M",
      "N:M": "1:1",
    };
    const updated = relations.map((r) =>
      r.id === relId ? { ...r, type: cycleMap[r.type] || "1:N" } : r
    );
    setRelations(updated);
    triggerAutoSave(tables, updated, architectureMd, functionalSpecs, apiSpecs);
  };

  return {
    isTableModalOpen,
    setIsTableModalOpen,
    editingTable,
    tableFormName,
    setTableFormName,
    tableFormComment,
    setTableFormComment,
    tableFormColor,
    setTableFormColor,
    isRelationModalOpen,
    setIsRelationModalOpen,
    relFromTable,
    setRelFromTable,
    relFromField,
    setRelFromField,
    relToTable,
    setRelToTable,
    relToField,
    setRelToField,
    relType,
    setRelType,
    relComment,
    setRelComment,
    handleOpenAddTableModal,
    handleEditTable,
    handleSaveTable,
    handleDeleteTable,
    handleAddField,
    handleUpdateField,
    handleDeleteField,
    handleUpdateTablePos,
    handleTableDragEnd,
    handleAutoLayout,
    handleDuplicateTable,
    handleChangeTableColor,
    handleConnectRelation,
    handleOpenAddRelationModal,
    handleSaveRelation,
    handleDeleteRelation,
    handleToggleRelationType,
  };
}
