import { NextResponse } from "next/server";
import { db } from "@/db";
import { partItems } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    const parts = await db
      .select()
      .from(partItems)
      .orderBy(desc(partItems.createdAt));

    return NextResponse.json(parts);
  } catch (error) {
    console.error("Error fetching parts:", error);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { partCode, name, description, unit, quantity, minQuantity, price } = body;

    if (!partCode || !name || !unit) {
      return NextResponse.json(
        { message: "Part code, name, and unit are required" },
        { status: 400 }
      );
    }

    const newPart = await db
      .insert(partItems)
      .values({
        partCode,
        name,
        description,
        unit,
        quantity: quantity || 0,
        minQuantity: minQuantity || 0,
        price: price || "0",
      })
      .returning();

    return NextResponse.json(newPart[0], { status: 201 });
  } catch (error: any) {
    console.error("Error creating part:", error);
    if (error.code === "23505") { // unique violation in pg
      return NextResponse.json(
        { message: "Part code already exists" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
