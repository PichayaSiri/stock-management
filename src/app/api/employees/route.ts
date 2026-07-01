import { NextResponse } from "next/server";
import { db } from "@/db";
import { employees, roles } from "@/db/schema";
import { desc, eq, isNull } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { createEmployeeSchema, updateEmployeeSchema } from "@/lib/validations/employee";

export async function GET() {
  try {
    const data = await db.query.employees.findMany({
      with: { role: true },
      where: isNull(employees.deletedAt),
      orderBy: [desc(employees.createdAt)],
    });
    // Remove password hashes
    const safeData = data.map(({ passwordHash, ...rest }) => rest);
    return NextResponse.json(safeData);
  } catch (error) {
    console.error("API Error [GET /api/employees]:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validatedData = createEmployeeSchema.parse(body);
    const { username, password, firstName, lastName, roleId, imageUrl } = validatedData;

    const passwordHash = await bcrypt.hash(password as string, 10);

    const newUser = await db
      .insert(employees)
      .values({
        username,
        passwordHash,
        firstName,
        lastName,
        roleId,
        imageUrl,
      })
      .returning();

    return NextResponse.json({ message: "Success" }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "ข้อมูลไม่ถูกต้อง", errors: (error as any).errors }, { status: 400 });
    }
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "Username already exists" }, { status: 409 });
    }
    console.error("API Error [POST /api/employees]:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const validatedData = updateEmployeeSchema.parse(body);
    const { id, username, password, firstName, lastName, roleId, imageUrl } = validatedData;

    if (!id) {
      return NextResponse.json({ message: "Employee ID is required" }, { status: 400 });
    }

    const updateData: Partial<typeof employees.$inferInsert> = {
      username,
      firstName,
      lastName,
      roleId,
      imageUrl,
      updatedAt: new Date(),
    };

    if (password) {
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    const updatedUser = await db
      .update(employees)
      .set(updateData)
      .where(eq(employees.id, id))
      .returning();

    if (updatedUser.length === 0) {
      return NextResponse.json({ message: "Employee not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Success" }, { status: 200 });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "ข้อมูลไม่ถูกต้อง", errors: (error as any).errors }, { status: 400 });
    }
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "Username already exists" }, { status: 409 });
    }
    console.error("API Error [PUT /api/employees]:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ message: "Employee ID is required" }, { status: 400 });
    }

    await db.update(employees).set({ deletedAt: new Date() }).where(eq(employees.id, Number(id)));

    return NextResponse.json({ message: "Success" }, { status: 200 });
  } catch (error: unknown) {
    console.error(error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
