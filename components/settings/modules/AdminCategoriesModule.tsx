"use client";

import { Loader2, Plus, RotateCcw, Tag } from "lucide-react";
import { CategoryCard } from "./categories/CategoryCard";
import { CategoryTabs } from "./categories/CategoryTabs";
import { CategoryFormModal } from "./categories/modals/CategoryFormModal";
import { useAdminCategories } from "./categories/useAdminCategories";

export function AdminCategoriesModule() {
  const manager = useAdminCategories();

  return (
    <div className="w-full space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-outline-variant">
        <div>
          <h2 className="ui-page-title flex items-center gap-2">
            <Tag className="w-5 h-5 text-primary" />
            카테고리 관리 (Category Manager)
          </h2>
          <p className="ui-page-subtitle mt-0.5">
            커뮤니티 광장, 인사이트 블로그, 아이디어 캔버스 등 플랫폼 전반의 카테고리를 실시간 CRUD 관리합니다.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={manager.handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-low hover:bg-surface-container text-on-surface-variant hover:text-on-surface ui-button transition-colors cursor-pointer text-xs font-semibold"
            title="현재 탭의 카테고리를 시스템 기본값으로 복원"
          >
            <RotateCcw size={14} />
            <span className="hidden sm:inline">기본값 복원</span>
          </button>

          <button
            type="button"
            onClick={manager.handleOpenAddModal}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-on-primary ui-button hover:opacity-90 transition-opacity shadow-xs cursor-pointer text-xs font-bold"
          >
            <Plus size={15} />
            <span>새 카테고리 추가</span>
          </button>
        </div>
      </div>

      <CategoryTabs
        selectedType={manager.selectedType}
        selectedCount={manager.categories.length}
        onSelectType={manager.setSelectedType}
      />

      {manager.isLoading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-center text-on-surface-variant">
          <Loader2 size={24} className="animate-spin text-primary" />
          <span className="ui-caption font-medium">카테고리 목록을 불러오는 중...</span>
        </div>
      ) : manager.categories.length === 0 ? (
        <div className="py-16 text-center border-2 border-dashed border-outline-variant rounded-2xl p-6 bg-surface-container-lowest">
          <Tag className="w-10 h-10 text-on-surface-variant/40 mx-auto mb-2" />
          <h3 className="ui-card-title text-on-surface">등록된 카테고리가 없습니다</h3>
          <p className="ui-caption text-on-surface-variant mt-1 mb-4">
            새로운 카테고리를 직접 추가하거나, 시스템 기본값으로 복원해보세요.
          </p>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={manager.handleResetDefaults}
              className="px-3.5 py-1.5 rounded-xl border border-outline-variant bg-surface-container hover:bg-surface-container-high text-xs font-bold cursor-pointer"
            >
              기본값 복원하기
            </button>
            <button
              type="button"
              onClick={manager.handleOpenAddModal}
              className="px-3.5 py-1.5 rounded-xl bg-primary text-on-primary text-xs font-bold cursor-pointer"
            >
              새 카테고리 추가
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {manager.categories.map((cat) => (
              <CategoryCard
                key={cat._id}
                category={cat}
                onEdit={manager.handleOpenEditModal}
                onDelete={manager.handleDelete}
                onToggleActive={manager.handleToggleActive}
              />
            ))}
          </div>
        </div>
      )}

      <CategoryFormModal
        isOpen={manager.isModalOpen}
        editingCategory={manager.editingCategory}
        formName={manager.formName}
        formDescription={manager.formDescription}
        formColor={manager.formColor}
        formOrder={manager.formOrder}
        formIsActive={manager.formIsActive}
        isSubmitting={manager.isSubmitting}
        onClose={manager.handleCloseModal}
        onSubmit={manager.handleSubmit}
        onNameChange={manager.setFormName}
        onDescriptionChange={manager.setFormDescription}
        onColorChange={manager.setFormColor}
        onOrderChange={manager.setFormOrder}
        onIsActiveChange={manager.setFormIsActive}
      />
    </div>
  );
}
