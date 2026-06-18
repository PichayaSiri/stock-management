import { NextResponse } from "next/server";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { desc } from "drizzle-orm";

export async function GET() {
  try {
    const data = await db.select().from(vehicles).orderBy(desc(vehicles.createdAt));
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { licensePlate, brand, model, status } = body;

    const newVehicle = await db
      .insert(vehicles)
      .values({
        licensePlate,
        brand,
        model,
        status: status || "active",
      })
      .returning();

    return NextResponse.json(newVehicle[0], { status: 201 });
  } catch (error: any) {
    if (error.code === "23505") {
      return NextResponse.json({ message: "License plate already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
