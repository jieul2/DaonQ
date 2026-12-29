"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { toast } from "@/lib/toast";
import { alertModal } from "@/lib/alert";
import { ContextMenu } from "@/components/common/ContextMenu";
import { useContextMenu } from "@/lib/hooks/useContextMenu";
import { getDaonqStorage } from "@/lib/storage";
import { TaskItem, CategoryItem, type TaskViewMode } from "./types";
import { TaskModal } from "./TaskModal";
import { TaskDetailModal } from "./TaskDetailModal";
import { TaskCategoryModal } from "./TaskCategoryModal";
import { TaskKanbanBoard } from "./TaskKanbanBoard";
import { TaskSwimlaneBoard } from "./TaskSwimlaneBoard";
import { TaskListView } from "./TaskListView";
import { TaskToolbar } from "./TaskToolbar";
import { useTasksData } from "./useTasksData";
import { buildTaskContextMenu, type TaskContextTarget } from "./buildTaskContextMenu";

export type { TaskItem, CategoryItem };

function isCompletedTodayLocal(completedAt?: string | null) {
  if (!completedAt) return false;
  const d = new Date(completedAt);
  if (Number.isNaN(d.getTime())) return false;
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function TasksView() {
  const { data: session } = useSession();
  const userEmail = session?.user?.email;

  const { categories, tasks, saveStatus, savedTimeStr, persistTasks, persistCategories } =
    useTasksData(userEmail);

  const [viewMode, setViewMode] = useState<TaskViewMode>("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDoneColumn, setShowDoneColumn] = useState<boolean>(false);
  const [collapsedLanes, setCollapsedLanes] = useState<Record<string, boolean>>({});

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [modalCategoryId, setModalCategoryId] = useState<string>("cat-today");
  const [modalTitle, setModalTitle] = useState("");
  const [modalMemo, setModalMemo] = useState("");
  const [modalHasDueDate, setModalHasDueDate] = useState(false);
  const [modalDueDate, setModalDueDate] = useState("");

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [viewingTask, setViewingTask] = useState<TaskItem | null>(null);

  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverColumnId, setDragOverColumnId] = useState<string | null>(null);
  const [dragOverTargetIndex, setDragOverTargetIndex] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window !== "undefined") {
        const savedMode = getDaonqStorage("daonq_tasks_view_mode");
        if (savedMode === "list" || savedMode === "kanban" || savedMode === "swimlane") {
          setViewMode(savedMode);
        }
        const savedDone = getDaonqStorage("daonq_tasks_show_done_board");
        if (savedDone !== null) setShowDoneColumn(savedDone === "true");
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleToggleShowDone = () => {
    setShowDoneColumn((prev) => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("daonq_tasks_show_done_board", String(next));
      }
      return next;
    });
  };

  const handleChangeViewMode = (mode: TaskViewMode) => {
    setViewMode(mode);
    if (typeof window !== "undefined") localStorage.setItem("daonq_tasks_view_mode", mode);
  };

  const handleToggleTask = (taskId: string) => {
    persistTasks(
      tasks.map((t) => {
        if (t.id !== taskId) return t;
        const nextCompleted = !t.completed;
        return {
          ...t,
          completed: nextCompleted,
          completedAt: nextCompleted ? new Date().toISOString() : null,
        };
      })
    );
  };

  const handleChangeCategory = (taskId: string, categoryId: string) => {
    persistTasks(tasks.map((t) => (t.id === taskId ? { ...t, categoryId } : t)));
  };

  const handleDeleteTask = (taskId: string) => {
    persistTasks(tasks.filter((t) => t.id !== taskId));
  };

  const handleOpenCreateModal = (catId?: string) => {
    setEditingTaskId(null);
    setModalCategoryId(catId || categories[0]?.id || "cat-today");
    setModalTitle("");
    setModalMemo("");
    setModalHasDueDate(false);
    setModalDueDate(new Date().toISOString().slice(0, 10));
    setIsTaskModalOpen(true);
  };

  const handleOpenEditModal = (task: TaskItem) => {
    setEditingTaskId(task.id);
    setModalCategoryId(task.categoryId);
    setModalTitle(task.title);
    setModalMemo(task.memo || "");
    setModalHasDueDate(Boolean(task.dueDate));
    setModalDueDate(task.dueDate || new Date().toISOString().slice(0, 10));
    setIsTaskModalOpen(true);
  };

  const handleSaveTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTitle.trim()) return;

    if (editingTaskId) {
      persistTasks(
        tasks.map((t) =>
          t.id === editingTaskId
            ? {
                ...t,
                title: modalTitle.trim(),
                memo: modalMemo.trim(),
                categoryId: modalCategoryId,
                dueDate: modalHasDueDate ? modalDueDate : null,
              }
            : t
        )
      );
    } else {
      persistTasks([
        ...tasks,
        {
          id: `task-${Date.now()}`,
          categoryId: modalCategoryId,
          title: modalTitle.trim(),
          memo: modalMemo.trim(),
          dueDate: modalHasDueDate ? modalDueDate : null,
          completed: false,
          createdAt: new Date().toISOString().slice(0, 10),
        },
      ]);
    }
    setIsTaskModalOpen(false);
  };

  const handleAddCategoryItem = () => {
    persistCategories([
      ...categories,
      { id: `cat-${Date.now()}`, name: `새 카테고리 ${categories.length + 1}` },
    ]);
  };

  const handleUpdateCategoryName = (catId: string, newName: string) => {
    persistCategories(categories.map((c) => (c.id === catId ? { ...c, name: newName } : c)));
  };

  const handleDeleteCategoryItem = (catId: string) => {
    if (categories.length <= 1) {
      toast.warning("최소 1개 이상의 카테고리가 필요합니다.");
      return;
    }
    const fallbackId = categories.find((c) => c.id !== catId)?.id || categories[0].id;
    persistCategories(categories.filter((c) => c.id !== catId));
    persistTasks(tasks.map((t) => (t.categoryId === catId ? { ...t, categoryId: fallbackId } : t)));
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    if (typeof window !== "undefined") window.getSelection()?.removeAllRanges();
    e.dataTransfer.setData("text/plain", taskId);
    setDraggingTaskId(taskId);
  };

  const handleColumnDragOver = (e: React.DragEvent, colId: string, itemsCount: number) => {
    e.preventDefault();
    if (dragOverColumnId !== colId) {
      setDragOverColumnId(colId);
      setDragOverTargetIndex(itemsCount);
    }
  };

  const handleCardDragOver = (e: React.DragEvent, colId: string, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverColumnId(colId);
    setDragOverTargetIndex(index);
  };

  const handleDragEnd = () => {
    setDraggingTaskId(null);
    setDragOverColumnId(null);
    setDragOverTargetIndex(null);
  };

  const handleDrop = (e: React.DragEvent, targetColId: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("text/plain") || draggingTaskId;
    const targetIdx = dragOverTargetIndex;
    handleDragEnd();

    if (!taskId) return;
    const taskToMove = tasks.find((t) => t.id === taskId);
    if (!taskToMove) return;

    const isDroppingToDone = targetColId === "done";
    const remainingTasks = tasks.filter((t) => t.id !== taskId);
    const updatedTask: TaskItem = {
      ...taskToMove,
      categoryId: isDroppingToDone ? taskToMove.categoryId : targetColId,
      completed: isDroppingToDone,
      completedAt: isDroppingToDone ? taskToMove.completedAt || new Date().toISOString() : null,
    };

    if (targetIdx !== null && targetIdx >= 0) {
      remainingTasks.splice(targetIdx, 0, updatedTask);
      persistTasks(remainingTasks);
    } else {
      persistTasks([...remainingTasks, updatedTask]);
    }
  };

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) || (t.memo && t.memo.toLowerCase().includes(q))
    );
  }, [tasks, searchQuery]);

  const activeCount = useMemo(() => tasks.filter((t) => !t.completed).length, [tasks]);
  const doneTasks = useMemo(() => filteredTasks.filter((t) => t.completed), [filteredTasks]);
  const doneCount = useMemo(() => tasks.filter((t) => t.completed).length, [tasks]);
  const olderDoneCount = useMemo(
    () => tasks.filter((t) => t.completed && !isCompletedTodayLocal(t.completedAt)).length,
    [tasks]
  );

  const handleClearOlderCompleted = async () => {
    if (olderDoneCount === 0) return;
    const ok = await alertModal.confirm(
      `하루 이상 지난 완료 항목 ${olderDoneCount}건을 정리하시겠습니까?\n(오늘 완료한 항목은 유지됩니다.)`,
      "이전 완료 기록 정리"
    );
    if (!ok) return;
    persistTasks(tasks.filter((t) => !(t.completed && !isCompletedTodayLocal(t.completedAt))));
    toast.success("이전 완료 항목을 정리했습니다.");
  };

  const draggingTask = useMemo(
    () => tasks.find((t) => t.id === draggingTaskId) || null,
    [tasks, draggingTaskId]
  );

  const { menuState: taskMenuState, openContextMenu, closeContextMenu } =
    useContextMenu<TaskContextTarget>();

  const taskContextMenuView = buildTaskContextMenu({
    target: taskMenuState?.data ?? null,
    categories,
    tasks,
    showDoneColumn,
    onPersistTasks: persistTasks,
    onToggleTask: handleToggleTask,
    onViewTask: setViewingTask,
    onEditTask: handleOpenEditModal,
    onDeleteTask: handleDeleteTask,
    onCreateTask: handleOpenCreateModal,
    onToggleShowDone: handleToggleShowDone,
  });

  return (
    <div className="w-full space-y-4 pb-12 text-on-surface">
      <TaskToolbar
        isLoggedIn={Boolean(session?.user)}
        activeCount={activeCount}
        saveStatus={saveStatus}
        savedTimeStr={savedTimeStr}
        showDoneColumn={showDoneColumn}
        doneCount={doneCount}
        viewMode={viewMode}
        searchQuery={searchQuery}
        onToggleShowDone={handleToggleShowDone}
        onChangeViewMode={handleChangeViewMode}
        onOpenCategoryModal={() => setIsCategoryModalOpen(true)}
        onOpenCreateTask={() => handleOpenCreateModal(categories[0]?.id || "cat-today")}
        onSearchChange={setSearchQuery}
      />

      {viewMode === "list" ? (
        <TaskListView
          categories={categories}
          tasks={filteredTasks}
          showDone={showDoneColumn}
          olderDoneCount={olderDoneCount}
          onToggleTask={handleToggleTask}
          onChangeCategory={handleChangeCategory}
          onViewTask={setViewingTask}
          onEditTask={handleOpenEditModal}
          onDeleteTask={handleDeleteTask}
          onClearOlderCompleted={handleClearOlderCompleted}
          onTaskContextMenu={(e, task) => openContextMenu(e, { kind: "task", task })}
        />
      ) : viewMode === "kanban" ? (
        <TaskKanbanBoard
          categories={categories}
          filteredTasks={filteredTasks}
          doneTasks={doneTasks}
          showDoneColumn={showDoneColumn}
          olderDoneCount={olderDoneCount}
          draggingTaskId={draggingTaskId}
          draggingTask={draggingTask}
          dragOverColumnId={dragOverColumnId}
          dragOverTargetIndex={dragOverTargetIndex}
          onColumnDragOver={handleColumnDragOver}
          onCardDragOver={handleCardDragOver}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDrop={handleDrop}
          onToggleTask={handleToggleTask}
          onDeleteTask={handleDeleteTask}
          onEditTask={handleOpenEditModal}
          onViewTask={setViewingTask}
          onCreateTask={handleOpenCreateModal}
          onClearOlderCompleted={handleClearOlderCompleted}
          onColumnContextMenu={(e, category) => openContextMenu(e, { kind: "column", category })}
          onTaskContextMenu={(e, task) => openContextMenu(e, { kind: "task", task })}
        />
      ) : (
        <TaskSwimlaneBoard
          categories={categories}
          filteredTasks={filteredTasks}
          collapsedLanes={collapsedLanes}
          draggingTaskId={draggingTaskId}
          onToggleLane={(catId) =>
            setCollapsedLanes((prev) => ({ ...prev, [catId]: !prev[catId] }))
          }
          onCreateTask={handleOpenCreateModal}
          onToggleTask={handleToggleTask}
          onDeleteTask={handleDeleteTask}
          onEditTask={handleOpenEditModal}
          onViewTask={setViewingTask}
          onDragStart={handleDragStart}
          onTaskContextMenu={(e, task) => openContextMenu(e, { kind: "task", task })}
        />
      )}

      <TaskCategoryModal
        isOpen={isCategoryModalOpen}
        categories={categories}
        tasks={tasks}
        onClose={() => setIsCategoryModalOpen(false)}
        onAddCategory={handleAddCategoryItem}
        onUpdateCategoryName={handleUpdateCategoryName}
        onDeleteCategory={handleDeleteCategoryItem}
      />

      <TaskDetailModal
        task={viewingTask ? tasks.find((t) => t.id === viewingTask.id) || viewingTask : null}
        categoryName={
          viewingTask
            ? categories.find((c) => c.id === viewingTask.categoryId)?.name || "미분류"
            : "미분류"
        }
        onClose={() => setViewingTask(null)}
        onToggleTask={handleToggleTask}
        onEditTask={handleOpenEditModal}
        onDeleteTask={handleDeleteTask}
      />

      <TaskModal
        isOpen={isTaskModalOpen}
        isEditing={Boolean(editingTaskId)}
        categories={categories}
        title={modalTitle}
        setTitle={setModalTitle}
        categoryId={modalCategoryId}
        setCategoryId={setModalCategoryId}
        hasDueDate={modalHasDueDate}
        setHasDueDate={setModalHasDueDate}
        dueDate={modalDueDate}
        setDueDate={setModalDueDate}
        memo={modalMemo}
        setMemo={setModalMemo}
        onClose={() => setIsTaskModalOpen(false)}
        onSubmit={handleSaveTaskSubmit}
      />

      <ContextMenu
        isOpen={Boolean(taskMenuState)}
        x={taskMenuState?.x ?? 0}
        y={taskMenuState?.y ?? 0}
        onClose={closeContextMenu}
        header={taskContextMenuView.header}
        sections={taskContextMenuView.sections}
      />
    </div>
  );
}
