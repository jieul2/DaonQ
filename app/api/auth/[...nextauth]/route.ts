import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { authOptions } from "@/lib/auth";
import { createAuditLog } from "@/lib/logger";

const handler = NextAuth(authOptions);

// 폴링·로그 비콘 등 고빈도 보조 엔드포인트는 감사 로그 DB 기록에서 제외하여 불필요한 부하 및 재귀 세션 조회 방지
const QUIET_AUTH_PATHS = new Set([
  "/api/auth/_log",
  "/api/auth/session",
  "/api/auth/csrf",
  "/api/auth/providers",
]);

type AuthRouteContext = { params: Promise<{ nextauth: string[] }> };

async function handleAuth(req: NextRequest, context: AuthRouteContext) {
  const startTime = Date.now();
  const pathname = req.nextUrl.pathname;
  const response = await handler(req, context);

  if (!QUIET_AUTH_PATHS.has(pathname)) {
    const method = req.method as "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
    void createAuditLog({
      email: "auth-flow",
      method,
      endpoint: pathname,
      statusCode: response?.status || 200,
      level: method === "GET" ? "INFO" : "SECURITY",
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
      userAgent: req.headers.get("user-agent") || "Unknown",
      responseTime: Date.now() - startTime,
      message:
        method === "GET"
          ? "NextAuth 인증 GET 요청"
          : "NextAuth 소셜 로그인/로그아웃 POST 요청",
    });
  }

  return response;
}

export const GET = handleAuth;
export const POST = handleAuth;
