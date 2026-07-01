import { NextResponse } from "next/server";
import { db } from "@/db";
import { vehicles } from "@/db/schema";
import { desc, eq, isNull } from "drizzle-orm";

export async function GET() {
  try {
    const data = await db.query.vehicles.findMany({
      where: isNull(vehicles.deletedAt),
      orderBy: [desc(vehicles.createdAt)],
    });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { licensePlate, brand, model, status, imageUrl } = body;

    const newVehicle = await db
      .insert(vehicles)
      .values({
        licensePlate,
        brand,
        model,
        status: status || "active",
        imageUrl,
      })
      .returning();

    return NextResponse.json(newVehicle[0], { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "License plate already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, licensePlate, brand, model, status, imageUrl } = body;

    if (!id) {
      return NextResponse.json({ message: "Vehicle ID is required" }, { status: 400 });
    }

    const updatedVehicle = await db
      .update(vehicles)
      .set({
        licensePlate,
        brand,
        model,
        status,
        imageUrl,
        updatedAt: new Date(),
      })
      .where(eq(vehicles.id, id))
      .returning();

    if (updatedVehicle.length === 0) {
      return NextResponse.json({ message: "Vehicle not found" }, { status: 404 });
    }

    return NextResponse.json(updatedVehicle[0], { status: 200 });
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "License plate already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ message: "Vehicle ID is required" }, { status: 400 });
    }

    await db.update(vehicles).set({ deletedAt: new Date() }).where(eq(vehicles.id, Number(id)));

    return NextResponse.json({ message: "Success" }, { status: 200 });
  } catch (error: unknown) {
    console.error(error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
