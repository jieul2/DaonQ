"use client";

import React from "react";
import { KeyRound, Send } from "lucide-react";

interface CreateGroupModalProps {
  isOpen: boolean;
  name: string;
  desc: string;
  category: string;
  onNameChange: (v: string) => void;
  onDescChange: (v: string) => void;
  onCategoryChange: (v: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function CreateGroupModal({
  isOpen,
  name,
  desc,
  category,
  onNameChange,
  onDescChange,
  onCategoryChange,
  onClose,
  onSubmit,
}: CreateGroupModalProps) {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="ui-section-title text-on-surface">새 스터디 그룹 만들기</h3>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">그룹 이름 *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="예: 2026 정보처리기사 실기 합격반"
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary"
              required
            />
          </div>
          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">카테고리</label>
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary"
            >
              <option value="시험대비">시험대비</option>
              <option value="자격증">자격증</option>
              <option value="코딩/개발">코딩/개발</option>
              <option value="자율스터디">자율스터디</option>
            </select>
          </div>
          <div>
            <label className="block ui-caption font-semibold text-on-surface mb-1">그룹 소개</label>
            <textarea
              value={desc}
              onChange={(e) => onDescChange(e.target.value)}
              placeholder="스터디 목표와 운영 방식을 간략히 소개해주세요."
              className="w-full px-3 py-2 h-20 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary resize-none"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md bg-surface-container text-on-surface-variant hover:bg-surface-container-high ui-button cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 cursor-pointer"
            >
              생성하기
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface JoinByCodeModalProps {
  isOpen: boolean;
  inviteCode: string;
  onInviteCodeChange: (v: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function JoinByCodeModal({
  isOpen,
  inviteCode,
  onInviteCodeChange,
  onClose,
  onSubmit,
}: JoinByCodeModalProps) {
  if (!isOpen) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="ui-section-title text-on-surface flex items-center gap-1.5">
          <KeyRound size={16} className="text-primary" />
          초대 코드로 바로 참여
        </h3>
        <p className="ui-caption text-on-surface-variant">
          스터디장에게 공유받은 6자리 초대 코드를 입력하면 승인 대기 없이 바로 참여됩니다.
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          <input
            type="text"
            maxLength={6}
            value={inviteCode}
            onChange={(e) => onInviteCodeChange(e.target.value.toUpperCase())}
            placeholder="예: 7G8X2K"
            className="w-full px-3 py-2.5 bg-surface-container-low border border-outline-variant rounded-md text-center font-mono font-bold text-sm tracking-widest text-on-surface outline-hidden focus:border-primary uppercase"
            required
          />
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md bg-surface-container text-on-surface-variant hover:bg-surface-container-high ui-button cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 cursor-pointer"
            >
              바로 참여
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ApplyJoinModalProps {
  groupName: string | null;
  message: string;
  isApplying: boolean;
  onMessageChange: (v: string) => void;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function ApplyJoinModal({
  groupName,
  message,
  isApplying,
  onMessageChange,
  onClose,
  onSubmit,
}: ApplyJoinModalProps) {
  if (!groupName) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-surface-container-lowest border border-outline-variant rounded-xl p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <h3 className="ui-section-title text-on-surface">스터디 가입 신청</h3>
          <p className="ui-caption text-on-surface-variant mt-0.5">{groupName}</p>
        </div>
        <p className="ui-caption text-on-surface-variant">
          스터디장이 신청 내용을 확인하고 승인하면 그룹에 참여할 수 있습니다.
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          <textarea
            rows={3}
            maxLength={300}
            value={message}
            onChange={(e) => onMessageChange(e.target.value)}
            placeholder="간단한 자기소개나 참여 목적을 남겨 주세요 (선택)"
            className="w-full px-3 py-2 bg-surface-container-low border border-outline-variant rounded-md text-xs text-on-surface outline-hidden focus:border-primary resize-none"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md bg-surface-container text-on-surface-variant hover:bg-surface-container-high ui-button cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isApplying}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-md bg-primary text-on-primary font-medium ui-button hover:opacity-90 cursor-pointer disabled:opacity-60"
            >
              <Send size={13} />
              <span>{isApplying ? "신청 중..." : "가입 신청"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
