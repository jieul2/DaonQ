"use client";

import React from "react";
import { BookOpen, Calendar } from "lucide-react";

interface AIImportMetadataFieldsProps {
  subject: string;
  onSubjectChange: (value: string) => void;
  examType: string;
  onExamTypeChange: (value: string) => void;
  subjectsList: string[];
  examTypesList: string[];
}

export function AIImportMetadataFields({
  subject,
  onSubjectChange,
  examType,
  onExamTypeChange,
  subjectsList,
  examTypesList,
}: AIImportMetadataFieldsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-surface-container-low border border-outline-variant text-xs">
      <div>
        <label className="font-semibold text-on-surface mb-1 flex items-center gap-1">
          <BookOpen size={13} className="text-primary" />
          <span>등록 대상 과목</span>
        </label>
        {subjectsList.length > 0 ? (
          <div className="flex gap-1.5">
            <select
              value={subject}
              onChange={(e) => onSubjectChange(e.target.value)}
              className="flex-1 p-2 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary font-medium"
            >
              {subjectsList.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={subject}
              onChange={(e) => onSubjectChange(e.target.value)}
              placeholder="직접 입력"
              className="w-28 p-2 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
            />
          </div>
        ) : (
          <input
            type="text"
            value={subject}
            onChange={(e) => onSubjectChange(e.target.value)}
            placeholder="예: 소프트웨어공학"
            className="w-full p-2 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
          />
        )}
      </div>

      <div>
        <label className="font-semibold text-on-surface mb-1 flex items-center gap-1">
          <Calendar size={13} className="text-primary" />
          <span>등록 대상 기출 회차</span>
        </label>
        {examTypesList.length > 0 ? (
          <div className="flex gap-1.5">
            <select
              value={examType}
              onChange={(e) => onExamTypeChange(e.target.value)}
              className="flex-1 p-2 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary font-medium"
            >
              {examTypesList.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={examType}
              onChange={(e) => onExamTypeChange(e.target.value)}
              placeholder="직접 입력"
              className="w-28 p-2 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
            />
          </div>
        ) : (
          <input
            type="text"
            value={examType}
            onChange={(e) => onExamTypeChange(e.target.value)}
            placeholder="예: 2024년 2회차"
            className="w-full p-2 bg-surface-container-lowest border border-outline-variant rounded-md text-xs text-on-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus:border-primary"
          />
        )}
      </div>
    </div>
  );
}
