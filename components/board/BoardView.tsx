"use client";

import React from "react";
import { BoardPostFormModal } from "./modals/BoardPostFormModal";
import { BoardPostDetailModal } from "./modals/BoardPostDetailModal";
import { useBoardWorkspace } from "./workspace/useBoardWorkspace";
import { BoardHeader } from "./workspace/BoardHeader";
import { BoardFilterBar } from "./workspace/BoardFilterBar";
import { BoardPostList } from "./workspace/BoardPostList";
import { BoardContextMenu } from "./workspace/BoardContextMenu";

export function BoardView() {
  const {
    userEmail,
    isAdmin,
    posts,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    sortOption,
    setSortOption,
    isLoading,
    isFormOpen,
    editingPost,
    selectedPost,
    boardMenuState,
    openContextMenu,
    closeContextMenu,
    handleSearchSubmit,
    handleOpenCreate,
    handleOpenEdit,
    handleCloseForm,
    handleCloseDetail,
    handlePostSaved,
    handleDeletePost,
    handleOpenDetail,
    handleToggleLike,
    handleCommentsUpdated,
    handleAddToCalendar,
    canManage,
  } = useBoardWorkspace();

  return (
    <div className="w-full space-y-4">
      <BoardHeader onCreatePost={handleOpenCreate} />

      <BoardFilterBar
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        sortOption={sortOption}
        onSortOptionChange={setSortOption}
      />

      <BoardPostList
        posts={posts}
        isLoading={isLoading}
        userEmail={userEmail}
        canManage={canManage}
        onOpenDetail={handleOpenDetail}
        onOpenEdit={handleOpenEdit}
        onDeletePost={handleDeletePost}
        onContextMenu={openContextMenu}
      />

      {isFormOpen && (
        <BoardPostFormModal
          key={editingPost?._id || "new"}
          isOpen={isFormOpen}
          editingPost={editingPost}
          categories={categories}
          isAdmin={isAdmin}
          onClose={handleCloseForm}
          onSaved={handlePostSaved}
        />
      )}

      <BoardPostDetailModal
        post={selectedPost}
        userEmail={userEmail}
        isAdmin={isAdmin}
        onClose={handleCloseDetail}
        onEdit={handleOpenEdit}
        onDelete={handleDeletePost}
        onToggleLike={handleToggleLike}
        onAddToCalendar={handleAddToCalendar}
        onCommentsUpdated={handleCommentsUpdated}
      />

      <BoardContextMenu
        menuState={boardMenuState}
        selectedCategory={selectedCategory}
        userEmail={userEmail}
        canManage={canManage}
        onClose={closeContextMenu}
        onOpenDetail={handleOpenDetail}
        onToggleLike={handleToggleLike}
        onOpenCreate={handleOpenCreate}
        onOpenEdit={handleOpenEdit}
        onDeletePost={handleDeletePost}
      />
    </div>
  );
}
