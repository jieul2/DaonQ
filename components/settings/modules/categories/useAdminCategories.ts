"use client";

import type React from "react";
import { useCallback, useEffect, useState } from "react";
import type { CategoryType } from "@/models/Category";
import { alertModal } from "@/lib/alert";
import { toast } from "@/lib/toast";
import { CATEGORY_TABS, type CategoryData } from "./types";

export function useAdminCategories() {
  const [selectedType, setSelectedType] = useState<CategoryType>("board");
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryData | null>(null);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formColor, setFormColor] = useState("primary");
  const [formOrder, setFormOrder] = useState(0);
  const [formIsActive, setFormIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const refreshCategories = useCallback(() => {
    setRefreshTrigger((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let ignore = false;

    async function fetchCategories() {
      try {
        const res = await fetch(
          `/api/categories?type=${selectedType}&includeInactive=true`
        );
        if (res.ok && !ignore) {
          const data = await res.json();
          setCategories(data.categories || []);
        }
      } catch {
        if (!ignore) toast.error("카테고리 목록을 불러오지 못했습니다.");
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    fetchCategories();
    return () => {
      ignore = true;
    };
  }, [selectedType, refreshTrigger]);

  const handleOpenAddModal = useCallback(() => {
    setEditingCategory(null);
    setFormName("");
    setFormDescription("");
    setFormColor("primary");
    setFormOrder(categories.length + 1);
    setFormIsActive(true);
    setIsModalOpen(true);
  }, [categories.length]);

  const handleOpenEditModal = useCallback((cat: CategoryData) => {
    setEditingCategory(cat);
    setFormName(cat.name);
    setFormDescription(cat.description || "");
    setFormColor(cat.color || "primary");
    setFormOrder(cat.order);
    setFormIsActive(cat.isActive);
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
  }, []);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formName.trim()) {
        toast.error("카테고리 이름을 입력해주세요.");
        return;
      }

      setIsSubmitting(true);
      try {
        if (editingCategory) {
          const res = await fetch(`/api/categories/${editingCategory._id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: formName.trim(),
              description: formDescription.trim(),
              color: formColor,
              order: Number(formOrder),
              isActive: formIsActive,
            }),
          });

          if (res.ok) {
            toast.success("카테고리가 수정되었습니다.");
            setIsModalOpen(false);
            refreshCategories();
          } else {
            const err = await res.json();
            toast.error(err.error || "수정에 실패했습니다.");
          }
        } else {
          const res = await fetch("/api/categories", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              type: selectedType,
              name: formName.trim(),
              description: formDescription.trim(),
              color: formColor,
              order: Number(formOrder),
            }),
          });

          if (res.ok) {
            toast.success("새 카테고리가 등록되었습니다.");
            setIsModalOpen(false);
            refreshCategories();
          } else {
            const err = await res.json();
            toast.error(err.error || "등록에 실패했습니다.");
          }
        }
      } catch {
        toast.error("서버 통신 중 오류가 발생했습니다.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      editingCategory,
      formColor,
      formDescription,
      formIsActive,
      formName,
      formOrder,
      refreshCategories,
      selectedType,
    ]
  );

  const handleToggleActive = useCallback(
    async (cat: CategoryData) => {
      try {
        const newActive = !cat.isActive;
        setCategories((prev) =>
          prev.map((c) => (c._id === cat._id ? { ...c, isActive: newActive } : c))
        );

        const res = await fetch(`/api/categories/${cat._id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isActive: newActive }),
        });

        if (res.ok) {
          toast.success(
            `'${cat.name}' 카테고리가 ${newActive ? "활성화" : "비활성화"}되었습니다.`
          );
        } else {
          refreshCategories();
          toast.error("상태 변경에 실패했습니다.");
        }
      } catch {
        refreshCategories();
        toast.error("네트워크 오류");
      }
    },
    [refreshCategories]
  );

  const handleDelete = useCallback(async (cat: CategoryData) => {
    const confirmed = await alertModal.confirm({
      title: "카테고리 삭제",
      message: `정말로 '${cat.name}' 카테고리를 삭제하시겠습니까?\n해당 카테고리로 작성된 글이 있을 수 있습니다.`,
      confirmText: "삭제",
      cancelText: "취소",
      isDestructive: true,
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/categories/${cat._id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success(`'${cat.name}' 카테고리가 삭제되었습니다.`);
        setCategories((prev) => prev.filter((c) => c._id !== cat._id));
      } else {
        toast.error("삭제에 실패했습니다.");
      }
    } catch {
      toast.error("네트워크 오류");
    }
  }, []);

  const handleResetDefaults = useCallback(async () => {
    const currentTabObj = CATEGORY_TABS.find((t) => t.type === selectedType);
    const confirmed = await alertModal.confirm({
      title: "기본값 복원",
      message: `'${currentTabObj?.label}'의 모든 카테고리를 시스템 기본값으로 복원하시겠습니까?`,
      confirmText: "복원",
      cancelText: "취소",
    });
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/categories/reset?type=${selectedType}`, {
        method: "POST",
      });

      if (res.ok) {
        toast.success("기본 카테고리가 성공적으로 복원되었습니다.");
        refreshCategories();
      } else {
        toast.error("기본값 복원에 실패했습니다.");
      }
    } catch {
      toast.error("서버 통신 오류");
    }
  }, [refreshCategories, selectedType]);

  return {
    selectedType,
    setSelectedType,
    categories,
    isLoading,
    isModalOpen,
    editingCategory,
    formName,
    setFormName,
    formDescription,
    setFormDescription,
    formColor,
    setFormColor,
    formOrder,
    setFormOrder,
    formIsActive,
    setFormIsActive,
    isSubmitting,
    handleOpenAddModal,
    handleOpenEditModal,
    handleCloseModal,
    handleSubmit,
    handleToggleActive,
    handleDelete,
    handleResetDefaults,
  };
}
