import type { UserAccountType } from "./types";

/**
 * 회원 인증 방식(Provider) 판별 헬퍼
 * 1. DB의 provider 필드 ('google' | 'kakao')
 * 2. 프로필 이미지 URL (kakaocdn.net vs googleusercontent.com)
 * 3. providerAccountId 형식 (카카오는 고유 숫자 ID 형식)
 * 4. 이메일 도메인 (@kakao.com, @daum.net 등)
 */
export function getAuthProvider(user: Partial<UserAccountType>): "google" | "kakao" {
  if (user.provider) {
    const p = user.provider.toLowerCase();
    if (p.includes("kakao")) return "kakao";
    if (p.includes("google")) return "google";
  }

  if (user.image) {
    const img = user.image.toLowerCase();
    if (img.includes("kakaocdn.net") || img.includes("kakao")) return "kakao";
    if (img.includes("googleusercontent.com") || img.includes("google")) return "google";
  }

  if (user.providerAccountId) {
    if (/^\d{6,14}$/.test(user.providerAccountId)) {
      return "kakao";
    }
  }

  if (user.email) {
    const email = user.email.toLowerCase();
    if (
      email.endsWith("@kakao.com") ||
      email.endsWith("@daum.net") ||
      email.endsWith("@hanmail.net")
    ) {
      return "kakao";
    }
  }

  return "google";
}
