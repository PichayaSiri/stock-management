import { NextResponse } from "next/server";
import { db } from "@/db";
import { employees, roles } from "@/db/schema";
import { desc, eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

export async function GET() {
  try {
    const data = await db.query.employees.findMany({
      with: { role: true },
      orderBy: [desc(employees.createdAt)],
    });
    // Remove password hashes
    const safeData = data.map(({ passwordHash, ...rest }) => rest);
    return NextResponse.json(safeData);
  } catch (error) {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { username, password, firstName, lastName, roleId } = body;

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await db
      .insert(employees)
      .values({
        username,
        passwordHash,
        firstName,
        lastName,
        roleId: Number(roleId),
      })
      .returning();

    return NextResponse.json({ message: "Success" }, { status: 201 });
  } catch (error: any) {
    if (error.code === "23505") {
      return NextResponse.json({ message: "Username already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
