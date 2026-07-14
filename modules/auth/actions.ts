"use server";

import { isTokenMatch, setAuthorizedCookie } from "@/modules/auth/auth";

export type ActivationResult =
  | { ok: true }
  | { ok: false; reason: "INVALID_TOKEN" | "UNAVAILABLE" };

export async function activateProject(token: string): Promise<ActivationResult> {
  const expectedToken = process.env.JENNY_ACCESS_TOKEN;
  const sessionSecret = process.env.JENNY_SESSION_SECRET;

  if (!expectedToken || !sessionSecret) {
    return { ok: false, reason: "UNAVAILABLE" };
  }

  if (!isTokenMatch(token.trim(), expectedToken)) {
    return { ok: false, reason: "INVALID_TOKEN" };
  }

  try {
    await setAuthorizedCookie();
    return { ok: true };
  } catch {
    return { ok: false, reason: "UNAVAILABLE" };
  }
}
