import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "jenny_project_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 30;

type SessionPayload = {
  version: 1;
  expiresAt: number;
};

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

function signPayload(payload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(payload, "utf8").digest();
}

export function isTokenMatch(candidate: string, expected: string): boolean {
  if (!candidate || !expected) {
    return false;
  }

  return timingSafeEqual(digest(candidate), digest(expected));
}

export function createSessionToken(secret: string, expiresAt: number): string {
  if (!secret) {
    throw new Error("Session secret is unavailable");
  }

  const payload: SessionPayload = { version: 1, expiresAt };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = signPayload(encodedPayload, secret).toString("base64url");

  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(
  token: string,
  secret: string,
  now = Date.now(),
): boolean {
  if (!token || !secret) {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return false;
  }

  const [encodedPayload, encodedSignature] = parts;

  try {
    const actualSignature = Buffer.from(encodedSignature, "base64url");
    const expectedSignature = signPayload(encodedPayload, secret);

    if (
      actualSignature.length !== expectedSignature.length ||
      !timingSafeEqual(actualSignature, expectedSignature)
    ) {
      return false;
    }

    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;

    return (
      payload.version === 1 &&
      typeof payload.expiresAt === "number" &&
      Number.isFinite(payload.expiresAt) &&
      payload.expiresAt > now
    );
  } catch {
    return false;
  }
}

function getSessionSecret(): string | null {
  return process.env.JENNY_SESSION_SECRET || null;
}

export async function isAuthorized(): Promise<boolean> {
  const secret = getSessionSecret();
  if (!secret) {
    return false;
  }

  const session = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  return session ? verifySessionToken(session, secret) : false;
}

export async function assertAuthorized(): Promise<void> {
  if (!(await isAuthorized())) {
    throw new Error("Unauthorized");
  }
}

export async function setAuthorizedCookie(): Promise<void> {
  const secret = getSessionSecret();
  if (!secret) {
    throw new Error("Session secret is unavailable");
  }

  const expiresAt = Date.now() + SESSION_DURATION_SECONDS * 1_000;
  const value = createSessionToken(secret, expiresAt);

  (await cookies()).set(SESSION_COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
    expires: new Date(expiresAt),
    priority: "high",
  });
}
