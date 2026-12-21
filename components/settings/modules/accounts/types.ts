export interface UserAccountType {
  _id: string;
  email: string;
  name?: string;
  image?: string;
  role: "admin" | "user";
  provider?: string;
  providerAccountId?: string;
  lastLoginAt?: string;
}

export type AccountFilter = "all" | "google" | "kakao" | "admin";

export interface AccountStats {
  total: number;
  admin: number;
  regular: number;
  google: number;
  kakao: number;
}
