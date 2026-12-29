import { toast } from "@/lib/toast";

export function formatNowTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes()
  ).padStart(2, "0")}`;
}

export function downloadMarkdownFile(title: string, body: string) {
  const fileName = `${(title.trim() || "markdown-doc").replace(/[\\/:*?"<>|]/g, "-")}.md`;
  const blob = new Blob([body], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`${fileName} 파일로 저장했습니다.`);
}

export function computeTabIndent(
  content: string,
  start: number,
  end: number,
  shiftKey: boolean
): { nextContent: string; selStart: number; selEnd: number } {
  const indent = "  ";
  if (start === end && !shiftKey) {
    return {
      nextContent: content.slice(0, start) + indent + content.slice(end),
      selStart: start + indent.length,
      selEnd: start + indent.length,
    };
  }
  const lineStart = start === 0 ? 0 : content.lastIndexOf("\n", start - 1) + 1;
  const rawLineEnd = content.indexOf(
    "\n",
    end > start && content[end - 1] === "\n" ? end - 1 : end
  );
  const lineEnd = rawLineEnd === -1 ? content.length : rawLineEnd;
  let firstDelta = 0;
  let totalDelta = 0;
  const updated = content
    .slice(lineStart, lineEnd)
    .split("\n")
    .map((line, idx) => {
      if (shiftKey) {
        const m = /^( {1,2}|\t)/.exec(line);
        const removed = m ? m[1].length : 0;
        if (idx === 0) firstDelta = -removed;
        totalDelta -= removed;
        return line.slice(removed);
      }
      if (idx === 0) firstDelta = indent.length;
      totalDelta += indent.length;
      return `${indent}${line}`;
    });
  return {
    nextContent: content.slice(0, lineStart) + updated.join("\n") + content.slice(lineEnd),
    selStart: Math.max(lineStart, start + firstDelta),
    selEnd: Math.max(lineStart, end + totalDelta),
  };
}

export function computeWrapSelection(
  content: string,
  start: number,
  end: number,
  prefix: string,
  suffix = "",
  fallbackText = "",
  blockPrefix = false
): { nextContent: string; selStart: number; selEnd: number } {
  const target = content.slice(start, end) || fallbackText;
  const leading = blockPrefix && start > 0 && content[start - 1] !== "\n" ? "\n" : "";
  const inserted = `${leading}${prefix}${target}${suffix}`;
  const selStart = start + leading.length + prefix.length;
  return {
    nextContent: content.slice(0, start) + inserted + content.slice(end),
    selStart,
    selEnd: selStart + target.length,
  };
}

export function computeSnippetInsert(
  content: string,
  start: number,
  end: number,
  snippet: string
): { nextContent: string; cursor: number } {
  const leading = snippet.includes("\n") && start > 0 && content[start - 1] !== "\n" ? "\n\n" : "";
  const inserted = `${leading}${snippet}`;
  return {
    nextContent: content.slice(0, start) + inserted + content.slice(end),
    cursor: start + inserted.length,
  };
}
