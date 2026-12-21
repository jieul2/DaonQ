import { type CollabModuleType } from "@/lib/collaborationTypes";

export const VALID_MODULES: CollabModuleType[] = [
  "canvas",
  "roadmap",
  "backlog",
  "mindmap",
  "erd",
  "drawing",
];

export function isValidModule(m: string | null): m is CollabModuleType {
  return Boolean(m && VALID_MODULES.includes(m as CollabModuleType));
}

export function getUserDisplayName(
  name: string | null | undefined,
  email: string
): string {
  return name || email.split("@")[0] || "회원";
}
