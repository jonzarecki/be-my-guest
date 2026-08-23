import { createHmac } from "crypto";

export function adminCookieValue(): string {
  const secret = process.env.ADMIN_PASSWORD ?? "";
  if (!secret) {
    return "";
  }
  return createHmac("sha256", secret).update("bmg-admin").digest("hex");
}

export function isValidAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  return expected.length > 0 && password === expected;
}
