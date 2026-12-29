"use client";

import React from "react";
import { BoardPostEditor } from "./BoardPostEditor";
import { BoardPostReader } from "./BoardPostReader";
import { useBoardWorkspace } from "./workspace/useBoardWorkspace";
import { BoardHeader } from "./workspace/BoardHeader";
import { BoardFilterBar } from "./workspace/BoardFilterBar";
import { BoardPostList } from "./workspace/BoardPostList";
import { BoardContextMenu } from "./workspace/BoardContextMenu";

export function BoardView() {
  const {
    userEmail,
    isAdmin,
    postIdParam,
    isWriteParam,
    editIdParam,
    posts,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    sortOption,
    setSortOption,
    isLoading,
    activePost,
    boardMenuState,
    openContextMenu,
    closeContextMenu,
    handleSearchSubmit,
    handleOpenCreate,
    handleOpenEdit,
    handleCancelEdit,
    handleBackToList,
    handlePostSaved,
    handleDeletePost,
    handleOpenDetail,
    handleToggleLike,
    handleCommentsUpdated,
    handleAddToCalendar,
    canManage,
  } = useBoardWorkspace();

  // 1. 전체화면 글쓰기 / 수정 모드 (URL ?write=1 또는 ?edit=...)
  if (isWriteParam) {
    return (
      <BoardPostEditor
        key="new"
        editingPost={null}
        categories={categories}
        isAdmin={isAdmin}
        onCancel={handleCancelEdit}
        onSaved={handlePostSaved}
      />
    );
  }

  if (editIdParam) {
    if (!activePost) {
      return (
        <div className="w-full py-16 text-center text-xs text-on-surface-variant">
          게시글을 불러오는 중...
        </div>
      );
    }
    return (
      <BoardPostEditor
        key={activePost._id}
        editingPost={activePost}
        categories={categories}
        isAdmin={isAdmin}
        onCancel={handleCancelEdit}
        onSaved={handlePostSaved}
      />
    );
  }

  // 2. 전체화면 게시글 읽기 모드 (?id=...)
  if (postIdParam && activePost) {
    return (
      <BoardPostReader
        post={activePost}
        userEmail={userEmail}
        isAdmin={isAdmin}
        canManage={canManage(activePost)}
        onBack={handleBackToList}
        onEdit={handleOpenEdit}
        onDelete={handleDeletePost}
        onToggleLike={handleToggleLike}
        onAddToCalendar={handleAddToCalendar}
        onCommentsUpdated={handleCommentsUpdated}
      />
    );
  }

  // 3. 게시판 목록 모드
  return (
    <div className="w-full space-y-4 pb-12">
      <BoardHeader totalCount={posts.length} onCreatePost={handleOpenCreate} />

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
