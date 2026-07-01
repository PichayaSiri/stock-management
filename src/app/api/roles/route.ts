import { NextResponse } from "next/server";
import { db } from "@/db";
import { roles } from "@/db/schema";
import { desc } from "drizzle-orm";
import { z } from "zod";
import { roleSchema } from "@/lib/validations/role";

export async function GET() {
  try {
    const data = await db.select().from(roles).orderBy(desc(roles.createdAt));
    return NextResponse.json(data);
  } catch (error) {
    console.error("API Error [GET /api/roles]:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validatedData = roleSchema.parse(body);
    const { name, description, permissions } = validatedData;

    const newRole = await db
      .insert(roles)
      .values({ name, description, permissions: permissions || {} })
      .returning();

    return NextResponse.json(newRole[0], { status: 201 });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "ข้อมูลไม่ถูกต้อง", errors: (error as any).errors }, { status: 400 });
    }
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "Role already exists" }, { status: 409 });
    }
    console.error("API Error [POST /api/roles]:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
