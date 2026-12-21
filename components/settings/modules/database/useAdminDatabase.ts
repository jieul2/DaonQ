import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";
import { getCollectionMetadata, KNOWN_COLLECTIONS } from "./collectionMetadata";
import type {
  CollectionCategoryFilter,
  CollectionSummary,
  DatabaseDocument,
  DeleteTargetDocState,
  EditDocModalState,
  ViewMode,
} from "./types";

const PRIORITY_COLUMNS = [
  "title",
  "name",
  "email",
  "userEmail",
  "authorEmail",
  "subject",
  "examType",
  "questionNumber",
  "category",
  "status",
  "role",
  "completed",
  "createdAt",
  "updatedAt",
];

function createFallbackTemplate(): Record<string, unknown> {
  return {
    title: "새 문서",
    createdAt: new Date().toISOString(),
  };
}

export function useAdminDatabase() {
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [selectedCollection, setSelectedCollection] = useState<string>("questions");
  const [categoryFilter, setCategoryFilter] = useState<CollectionCategoryFilter>("all");
  const [collectionSearch, setCollectionSearch] = useState("");

  const [documents, setDocuments] = useState<DatabaseDocument[]>([]);
  const [fields, setFields] = useState<string[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [docSearchQuery, setDocSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("table");

  const [isLoadingCollections, setIsLoadingCollections] = useState(true);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [inspectDoc, setInspectDoc] = useState<DatabaseDocument | null>(null);
  const [editDocModal, setEditDocModal] = useState<EditDocModalState>({
    isOpen: false,
    mode: "create",
    jsonString: "{}",
    jsonError: null,
  });
  const [deleteTargetDoc, setDeleteTargetDoc] = useState<DeleteTargetDocState>({
    isOpen: false,
    docId: "",
    summary: "",
  });

  const loadCollections = useCallback(async () => {
    setIsLoadingCollections(true);
    try {
      const res = await fetch("/api/admin/database?action=collections");
      if (!res.ok) {
        throw new Error("컬렉션 목록을 불러오지 못했습니다.");
      }
      const data = await res.json();
      const loaded: CollectionSummary[] = data.collections || [];
      setCollections(loaded);

      if (loaded.length > 0) {
        setSelectedCollection((prev) => {
          if (loaded.some((c) => c.name === prev)) return prev;
          const defaultCol = loaded.find((c) => c.name === "questions") || loaded[0];
          return defaultCol.name;
        });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "컬렉션 로드 실패");
    } finally {
      setIsLoadingCollections(false);
    }
  }, []);

  const loadDocuments = useCallback(async () => {
    if (!selectedCollection) return;
    setIsLoadingDocs(true);
    try {
      const params = new URLSearchParams({
        collection: selectedCollection,
        page: currentPage.toString(),
        limit: pageSize.toString(),
      });
      if (docSearchQuery.trim()) {
        params.set("search", docSearchQuery.trim());
      }

      const res = await fetch(`/api/admin/database?${params.toString()}`);
      if (!res.ok) {
        throw new Error("문서 목록을 불러오지 못했습니다.");
      }
      const data = await res.json();
      setDocuments(data.documents || []);
      setFields(data.fields || []);
      setTotalCount(data.total || 0);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "문서 로드 실패");
    } finally {
      setIsLoadingDocs(false);
    }
  }, [selectedCollection, currentPage, pageSize, docSearchQuery]);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleSelectCollection = (colName: string) => {
    setSelectedCollection(colName);
    setCurrentPage(1);
    setDocSearchQuery("");
  };

  const handleRefreshAll = () => {
    loadCollections();
    loadDocuments();
    toast.success("데이터베이스 상태를 새로고침했습니다.");
  };

  const handlePageSizeChange = (nextSize: number) => {
    setPageSize(nextSize);
    setCurrentPage(1);
  };

  const handleDocSearchChange = (value: string) => {
    setDocSearchQuery(value);
    setCurrentPage(1);
  };

  const filteredCollections = useMemo(() => {
    return collections.filter((col) => {
      const meta = KNOWN_COLLECTIONS[col.name];
      const category = meta ? meta.category : "other";

      if (categoryFilter !== "all" && category !== categoryFilter) {
        return false;
      }

      if (collectionSearch.trim()) {
        const query = collectionSearch.toLowerCase().trim();
        const label = meta ? meta.label.toLowerCase() : "";
        const desc = meta ? meta.description.toLowerCase() : "";
        const name = col.name.toLowerCase();
        return name.includes(query) || label.includes(query) || desc.includes(query);
      }

      return true;
    });
  }, [collections, categoryFilter, collectionSearch]);

  const currentMeta = useMemo(
    () => getCollectionMetadata(selectedCollection),
    [selectedCollection]
  );

  const totalAllDocuments = useMemo(
    () => collections.reduce((acc, curr) => acc + curr.count, 0),
    [collections]
  );

  const displayColumns = useMemo(() => {
    const selected: string[] = [];
    PRIORITY_COLUMNS.forEach((key) => {
      if (fields.includes(key) && !selected.includes(key)) {
        selected.push(key);
      }
    });

    fields.forEach((key) => {
      if (key !== "_id" && !selected.includes(key) && selected.length < 5) {
        selected.push(key);
      }
    });

    return selected.slice(0, 5);
  }, [fields]);

  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  const handleOpenCreateModal = () => {
    const template = currentMeta.defaultTemplate || createFallbackTemplate();
    setEditDocModal({
      isOpen: true,
      mode: "create",
      jsonString: JSON.stringify(template, null, 2),
      jsonError: null,
    });
  };

  const handleOpenEditModal = (doc: DatabaseDocument) => {
    const docCopy = { ...doc };
    const docId = String(docCopy._id || "");
    delete docCopy._id;

    setEditDocModal({
      isOpen: true,
      mode: "edit",
      docId,
      jsonString: JSON.stringify(docCopy, null, 2),
      jsonError: null,
    });
  };

  const handleCloseEditModal = () => {
    setEditDocModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleJsonChange = (val: string) => {
    try {
      JSON.parse(val);
      setEditDocModal((prev) => ({
        ...prev,
        jsonString: val,
        jsonError: null,
      }));
    } catch (e) {
      setEditDocModal((prev) => ({
        ...prev,
        jsonString: val,
        jsonError: e instanceof Error ? e.message : "JSON 형식이 올바르지 않습니다.",
      }));
    }
  };

  const handleLoadDefaultTemplate = () => {
    const template = currentMeta.defaultTemplate || createFallbackTemplate();
    handleJsonChange(JSON.stringify(template, null, 2));
    toast.success("기본 스키마 템플릿을 불러왔습니다.");
  };

  const handlePrettifyJson = () => {
    try {
      const parsed = JSON.parse(editDocModal.jsonString);
      setEditDocModal((prev) => ({
        ...prev,
        jsonString: JSON.stringify(parsed, null, 2),
        jsonError: null,
      }));
      toast.success("JSON 포맷이 깔끔하게 정렬되었습니다.");
    } catch {
      toast.error("올바른 JSON 형식이 아니어서 정렬할 수 없습니다.");
    }
  };

  const handleSubmitDocument = async () => {
    if (editDocModal.jsonError) {
      toast.error("JSON 문법 오류를 먼저 해결해 주세요.");
      return;
    }

    let parsedPayload: Record<string, unknown>;
    try {
      parsedPayload = JSON.parse(editDocModal.jsonString);
    } catch {
      toast.error("유효하지 않은 JSON 데이터입니다.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editDocModal.mode === "create") {
        const res = await fetch("/api/admin/database", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            collection: selectedCollection,
            document: parsedPayload,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "문서 생성에 실패했습니다.");
        toast.success("새 문서가 성공적으로 생성되었습니다.");
      } else {
        const res = await fetch("/api/admin/database", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            collection: selectedCollection,
            id: editDocModal.docId,
            document: parsedPayload,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "문서 수정에 실패했습니다.");
        toast.success("문서가 성공적으로 수정되었습니다.");
      }

      setEditDocModal((prev) => ({ ...prev, isOpen: false }));
      loadDocuments();
      loadCollections();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "저장 처리 실패");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenDeleteModal = (doc: DatabaseDocument) => {
    const docId = String(doc._id || "");
    const titleVal = doc.title || doc.name || doc.subject || doc.email || docId;
    setDeleteTargetDoc({
      isOpen: true,
      docId,
      summary: String(titleVal),
    });
  };

  const handleCloseDeleteModal = () => {
    setDeleteTargetDoc({ isOpen: false, docId: "", summary: "" });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetDoc.docId) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(
        `/api/admin/database?collection=${encodeURIComponent(
          selectedCollection
        )}&id=${encodeURIComponent(deleteTargetDoc.docId)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "삭제에 실패했습니다.");

      toast.success("문서가 안전하게 삭제되었습니다.");
      setDeleteTargetDoc({ isOpen: false, docId: "", summary: "" });
      loadDocuments();
      loadCollections();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "삭제 처리 실패");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyText = (text: string, label = "내용") => {
    navigator.clipboard.writeText(text);
    toast.success(`${label}이(가) 클립보드에 복사되었습니다.`);
  };

  return {
    collections,
    filteredCollections,
    selectedCollection,
    currentMeta,
    categoryFilter,
    setCategoryFilter,
    collectionSearch,
    setCollectionSearch,
    documents,
    displayColumns,
    totalCount,
    totalAllDocuments,
    currentPage,
    setCurrentPage,
    totalPages,
    pageSize,
    docSearchQuery,
    viewMode,
    setViewMode,
    isLoadingCollections,
    isLoadingDocs,
    isSubmitting,
    inspectDoc,
    setInspectDoc,
    editDocModal,
    deleteTargetDoc,
    loadDocuments,
    handleSelectCollection,
    handleRefreshAll,
    handlePageSizeChange,
    handleDocSearchChange,
    handleOpenCreateModal,
    handleOpenEditModal,
    handleCloseEditModal,
    handleJsonChange,
    handleLoadDefaultTemplate,
    handlePrettifyJson,
    handleSubmitDocument,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
    handleConfirmDelete,
    handleCopyText,
  };
}
