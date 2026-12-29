"use client";

import React, { ReactNode } from "react";

export interface PageHeaderProps {
  title: string | ReactNode;
  badge?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, badge, actions, className = "" }: PageHeaderProps) {
  return (
    <div
      className={`flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-outline-variant ${className}`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1 w-full flex-wrap">
        {typeof title === "string" ? <h1 className="ui-page-title break-keep min-w-0">{title}</h1> : title}
        {badge && (
          <span className="ui-badge px-2 py-0.5 rounded-sm bg-surface-container-low border border-outline-variant text-on-surface-variant tabular-nums shrink-0">
            {badge}
          </span>
        )}
      </div>

      {actions && (
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar scrollbar-none flex-nowrap py-0.5 max-w-full w-full md:w-auto md:shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
