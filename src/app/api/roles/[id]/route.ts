import { NextResponse } from "next/server";
import { db } from "@/db";
import { roles } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const roleId = parseInt(id, 10);
    if (isNaN(roleId)) {
      return NextResponse.json({ message: "Invalid role ID" }, { status: 400 });
    }

    const body = await request.json();
    const { name, description, permissions } = body;

    const updatedRole = await db
      .update(roles)
      .set({
        name,
        description,
        permissions: permissions || {},
        updatedAt: new Date(),
      })
      .where(eq(roles.id, roleId))
      .returning();

    if (updatedRole.length === 0) {
      return NextResponse.json({ message: "Role not found" }, { status: 404 });
    }

    return NextResponse.json(updatedRole[0], { status: 200 });
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "Role name already exists" }, { status: 409 });
    }
    console.error("Error updating role:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const roleId = parseInt(id, 10);
    if (isNaN(roleId)) {
      return NextResponse.json({ message: "Invalid role ID" }, { status: 400 });
    }

    const deletedRole = await db
      .delete(roles)
      .where(eq(roles.id, roleId))
      .returning();

    if (deletedRole.length === 0) {
      return NextResponse.json({ message: "Role not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Role deleted successfully" }, { status: 200 });
  } catch (error) {
    console.error("Error deleting role:", error);
    return NextResponse.json({ message: "Internal Server Error. Role might be in use." }, { status: 500 });
  }
}
