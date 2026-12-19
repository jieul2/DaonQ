/**
 * DaonQ 클라이언트 localStorage 안전 조회 헬퍼
 * - 신규 키(`daonq_*`)를 우선 조회하며, 값이 없을 경우 기존 레거시 키(`onequiz_*`)를
 *   자동으로 읽어 신규 키로 마이그레이션합니다.
 */
export function getDaonqStorage(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const current = localStorage.getItem(key);
    if (current !== null) return current;

    if (key.startsWith("daonq_")) {
      const legacyKey = `onequiz_${key.slice(6)}`;
      const legacy = localStorage.getItem(legacyKey);
      if (legacy !== null) {
        try {
          localStorage.setItem(key, legacy);
        } catch {}
        return legacy;
      }
    }
  } catch {}
  return null;
}
