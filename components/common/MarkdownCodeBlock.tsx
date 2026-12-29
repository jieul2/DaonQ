"use client";

import React, { useMemo } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomDark, oneLight } from "react-syntax-highlighter/dist/cjs/styles/prism";

interface MarkdownCodeBlockProps {
  language: string;
  code: string;
  isDark: boolean;
}

export function MarkdownCodeBlock({ language, code, isDark }: MarkdownCodeBlockProps) {
  const cleanCodeStyle = useMemo(() => {
    const baseStyle = isDark ? atomDark : oneLight;
    const overridden: Record<string, React.CSSProperties> = {};
    for (const key in baseStyle) {
      if (Object.prototype.hasOwnProperty.call(baseStyle, key)) {
        const entry = baseStyle[key];
        overridden[key] = {
          ...entry,
          background: "transparent",
          backgroundColor: "transparent",
          ...(entry.fontFamily
            ? { fontFamily: 'var(--font-mono, "D2Coding", monospace)' }
            : {}),
        };
      }
    }
    return overridden;
  }, [isDark]);

  return (
    <SyntaxHighlighter
      style={cleanCodeStyle}
      language={language}
      PreTag="div"
      customStyle={{
        background: "transparent",
        backgroundColor: "transparent",
        margin: 0,
        padding: 0,
        border: "none",
      }}
      codeTagProps={{
        style: {
          background: "transparent",
          backgroundColor: "transparent",
          fontFamily: 'var(--font-mono, "D2Coding", ui-monospace, SFMono-Regular, monospace)',
        },
      }}
    >
      {code}
    </SyntaxHighlighter>
  );
}
