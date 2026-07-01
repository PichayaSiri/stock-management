import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { employees, roles } from "@/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { signToken } from "@/lib/auth";
import { loginSchema } from "@/lib/validations/auth";

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json();
    const validatedData = loginSchema.parse(body);
    const { username, password } = validatedData;

    const userRows = await db
      .select({
        id: employees.id,
        username: employees.username,
        passwordHash: employees.passwordHash,
        firstName: employees.firstName,
        lastName: employees.lastName,
        roleId: employees.roleId,
        roleName: roles.name,
        permissions: roles.permissions,
      })
      .from(employees)
      .leftJoin(roles, eq(employees.roleId, roles.id))
      .where(eq(employees.username, username));

    const user = userRows[0];

    if (!user) {
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 }
      );
    }

    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      return NextResponse.json(
        { message: "Invalid credentials" },
        { status: 401 }
      );
    }

    const payload = {
      id: user.id,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.roleName,
      permissions: user.permissions,
    };

    const token = await signToken(payload);

    const response = NextResponse.json(
      { message: "Login successful", user: payload },
      { status: 200 }
    );

    // Set cookie
    response.cookies.set({
      name: "auth_token",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return response;
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "ข้อมูลไม่ถูกต้อง", errors: (error as any).errors }, { status: 400 });
    }
    console.error("API Error [POST /api/auth/login]:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
