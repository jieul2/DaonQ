"use client";

import React from "react";

export function SwitchToggle({
  checked,
  onChange,
  activeLabel,
  inactiveLabel,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  activeLabel?: string;
  inactiveLabel?: string;
  ariaLabel?: string;
}) {
  const label = ariaLabel || (checked ? activeLabel : inactiveLabel) || "전환 스위치";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="flex items-center gap-2 cursor-pointer select-none rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      {(activeLabel || inactiveLabel) && (
        <span
          className={`ui-caption ${
            checked ? "font-semibold text-on-surface" : "text-on-surface-variant font-normal"
          }`}
        >
          {checked ? activeLabel : inactiveLabel}
        </span>
      )}
      <span
        className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-150 ${
          checked ? "bg-primary" : "bg-surface-container-high border border-outline-variant"
        }`}
      >
        <span
          className={`bg-white w-4 h-4 rounded-full shadow-xs transform transition-transform duration-150 ${
            checked ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}
