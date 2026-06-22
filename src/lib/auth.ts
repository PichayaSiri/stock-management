import { SignJWT, jwtVerify, JWTPayload } from "jose";
import { cookies } from "next/headers";

export interface SessionPayload {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  role: string | null;
  permissions: unknown;
}

const secretKey = process.env.JWT_SECRET_ACCESS_TOKEN;
if (!secretKey) {
  throw new Error("JWT_SECRET_ACCESS_TOKEN environment variable is not set");
}
const encodedKey = new TextEncoder().encode(secretKey);

export async function signToken(payload: SessionPayload) {
  return new SignJWT(payload as unknown as JWTPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(encodedKey);
}

export async function verifyToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, encodedKey);
    return payload as unknown as SessionPayload;
  } catch (error: unknown) {
    console.warn("JWT verification failed:", error instanceof Error ? error.message : "Unknown error");
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;
  if (!token) return null;
  return await verifyToken(token);
}
