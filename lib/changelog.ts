export type ChangelogCategory = "추가" | "변경" | "수정" | "리팩토링" | "기타";

export interface ChangelogSection {
  category: ChangelogCategory;
  items: string[];
}

export interface ChangelogRelease {
  version: string;
  title: string;
  sections: ChangelogSection[];
}

export const CHANGELOG_CATEGORIES: ChangelogCategory[] = ["추가", "변경", "수정", "리팩토링", "기타"];

function normalizeCategory(raw: string): ChangelogCategory {
  const trimmed = raw.trim();
  if (trimmed === "추가" || trimmed.toLowerCase() === "added") return "추가";
  if (trimmed === "변경" || trimmed.toLowerCase() === "changed") return "변경";
  if (trimmed === "수정" || trimmed.toLowerCase() === "fixed") return "수정";
  if (trimmed === "리팩토링" || trimmed.toLowerCase() === "refactored") return "리팩토링";
  return "기타";
}

export function parseChangelogMarkdown(markdown: string): ChangelogRelease[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const releases: ChangelogRelease[] = [];
  let currentRelease: ChangelogRelease | null = null;
  let currentSection: ChangelogSection | null = null;

  for (const line of lines) {
    const releaseMatch = line.match(/^##\s+\[([^\]]+)\](?:\s*-\s*(.+))?$/);
    if (releaseMatch) {
      currentRelease = {
        version: releaseMatch[1].trim(),
        title: (releaseMatch[2] || "").trim(),
        sections: [],
      };
      releases.push(currentRelease);
      currentSection = null;
      continue;
    }

    if (!currentRelease) continue;

    const sectionMatch = line.match(/^###\s+(.+)$/);
    if (sectionMatch) {
      currentSection = {
        category: normalizeCategory(sectionMatch[1]),
        items: [],
      };
      currentRelease.sections.push(currentSection);
      continue;
    }

    const itemMatch = line.match(/^-\s+(.+)$/);
    if (itemMatch) {
      if (!currentSection) {
        currentSection = { category: "기타", items: [] };
        currentRelease.sections.push(currentSection);
      }
      currentSection.items.push(itemMatch[1].trim());
    }
  }

  return releases;
}
