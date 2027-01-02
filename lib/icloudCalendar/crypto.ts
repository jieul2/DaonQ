import crypto from "node:crypto";
import { ICloudConfigError, ICloudReconnectRequiredError } from "./types";

const ALGORITHM = "aes-256-gcm";
const VERSION = "v1";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

export function getEncryptionKey(): Buffer {
  const raw = process.env.ICLOUD_ENCRYPTION_KEY?.trim();
  if (!raw) {
    throw new ICloudConfigError(
      "서버에 ICLOUD_ENCRYPTION_KEY 환경 변수가 설정되어 있지 않습니다.",
    );
  }

  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }

  const b64 = Buffer.from(raw, "base64");
  if (b64.length === 32) {
    return b64;
  }

  throw new ICloudConfigError(
    "ICLOUD_ENCRYPTION_KEY 형식이 올바르지 않습니다. 32바이트(64자리 hex 또는 base64 44자) 키가 필요합니다.",
  );
}

export function encryptSecret(plainText: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  const encrypted = Buffer.concat([
    cipher.update(plainText, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${VERSION}:${iv.toString("base64")}:${tag.toString("base64")}:${encrypted.toString("base64")}`;
}

export function decryptSecret(payload: string): string {
  const key = getEncryptionKey();
  const parts = (payload || "").split(":");
  if (parts.length !== 4 || parts[0] !== VERSION) {
    throw new ICloudReconnectRequiredError(
      "저장된 iCloud 인증 정보를 읽을 수 없습니다. 다시 연결해 주세요.",
    );
  }

  try {
    const iv = Buffer.from(parts[1], "base64");
    const tag = Buffer.from(parts[2], "base64");
    const encrypted = Buffer.from(parts[3], "base64");

    if (iv.length !== IV_LENGTH || tag.length !== AUTH_TAG_LENGTH) {
      throw new Error("invalid lengths");
    }

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    throw new ICloudReconnectRequiredError(
      "iCloud 인증 정보를 복호화하지 못했습니다. 암호화 키가 변경되었을 수 있으니 다시 연결해 주세요.",
    );
  }
}
