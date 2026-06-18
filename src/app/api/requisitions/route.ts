import { NextResponse } from "next/server";
import { db } from "@/db";
import { requisitions, requisitionItems, partItems } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export async function GET() {
  try {
    const data = await db.query.requisitions.findMany({
      with: {
        requester: true,
        vehicle: true,
        items: {
          with: {
            partItem: true,
          },
        },
      },
      orderBy: [desc(requisitions.createdAt)],
    });
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching requisitions:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { documentNo, vehicleId, remarks, items, requesterId } = body;

    if (!documentNo || !items || items.length === 0 || !requesterId) {
      return NextResponse.json({ message: "Invalid data" }, { status: 400 });
    }

    // Insert requisition
    const newRequisition = await db
      .insert(requisitions)
      .values({
        documentNo,
        vehicleId: vehicleId ? Number(vehicleId) : null,
        requesterId: Number(requesterId),
        status: "pending",
        remarks,
      })
      .returning();

    const reqId = newRequisition[0].id;

    // Insert items
    for (const item of items) {
      await db.insert(requisitionItems).values({
        requisitionId: reqId,
        partItemId: Number(item.partItemId),
        quantity: Number(item.quantity),
      });
    }

    return NextResponse.json(newRequisition[0], { status: 201 });
  } catch (error: any) {
    console.error("Error creating requisition:", error);
    if (error.code === "23505") {
      return NextResponse.json({ message: "Document No already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
