import { NextResponse } from "next/server";
import { db } from "@/db";
import { requisitions, requisitionItems, partItems } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const reqId = parseInt(id, 10);
    if (isNaN(reqId)) return NextResponse.json({ message: "Invalid ID" }, { status: 400 });

    const data = await db.query.requisitions.findFirst({
      where: eq(requisitions.id, reqId),
      with: {
        items: true,
        returns: {
          with: {
            items: {
              with: {
                partItem: true,
              }
            }
          }
        }
      },
    });

    if (!data) return NextResponse.json({ message: "Not found" }, { status: 404 });

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error fetching requisition:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const reqId = parseInt(id, 10);
    if (isNaN(reqId)) return NextResponse.json({ message: "Invalid ID" }, { status: 400 });

    const body = await request.json();
    const { documentNo, vehicleId, remarks, items, requesterId, status } = body;

    if (!documentNo || !items || items.length === 0 || !requesterId) {
      return NextResponse.json({ message: "Invalid data" }, { status: 400 });
    }

    // Check if requisition exists and its status
    const existing = await db.query.requisitions.findFirst({
      where: eq(requisitions.id, reqId),
      with: { items: true }
    });

    if (!existing) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    const newStatus = status || existing.status;
    const stockChanges: Record<number, number> = {};

    if (existing.status === "approved") {
      // Revert the previous deduction
      for (const item of existing.items) {
        stockChanges[item.partItemId] = (stockChanges[item.partItemId] || 0) + item.quantity;
      }
    }

    if (newStatus === "approved") {
      // Apply the new deduction
      for (const item of items) {
        const partId = Number(item.partItemId);
        stockChanges[partId] = (stockChanges[partId] || 0) - Number(item.quantity);
      }
    }

    // Validate stock
    for (const [partIdStr, change] of Object.entries(stockChanges)) {
      const partId = Number(partIdStr);
      if (change < 0) {
        const part = await db.query.partItems.findFirst({
          where: eq(partItems.id, partId)
        });
        if (!part) return NextResponse.json({ message: `Part ID ${partId} not found` }, { status: 404 });
        
        if (part.quantity + change < 0) {
          return NextResponse.json({ message: `สต็อกไม่เพียงพอสำหรับอะไหล่ ${part.name} (รหัส: ${part.partCode}). คงเหลือ: ${part.quantity}` }, { status: 400 });
        }
      }
    }

    // Update stock
    for (const [partIdStr, change] of Object.entries(stockChanges)) {
      const partId = Number(partIdStr);
      if (change !== 0) {
        const part = await db.query.partItems.findFirst({
          where: eq(partItems.id, partId)
        });
        if (part) {
          await db.update(partItems)
            .set({ quantity: part.quantity + change })
            .where(eq(partItems.id, partId));
        }
      }
    }

    // Update requisition
    const updated = await db
      .update(requisitions)
      .set({
        documentNo,
        vehicleId: vehicleId ? Number(vehicleId) : null,
        requesterId: Number(requesterId),
        remarks,
        status: status || existing.status,
        updatedAt: new Date(),
      })
      .where(eq(requisitions.id, reqId))
      .returning();

    // Update items: delete old, insert new
    await db.delete(requisitionItems).where(eq(requisitionItems.requisitionId, reqId));

    for (const item of items) {
      await db.insert(requisitionItems).values({
        requisitionId: reqId,
        partItemId: Number(item.partItemId),
        quantity: Number(item.quantity),
      });
    }

    return NextResponse.json(updated[0], { status: 200 });
  } catch (error: unknown) {
    console.error("Error updating requisition:", error);
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "Document No already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const reqId = parseInt(id, 10);
    if (isNaN(reqId)) return NextResponse.json({ message: "Invalid ID" }, { status: 400 });

    const existing = await db.query.requisitions.findFirst({
      where: eq(requisitions.id, reqId)
    });

    if (!existing) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    if (existing.status !== "pending") {
      return NextResponse.json({ message: "Cannot delete non-pending requisition" }, { status: 400 });
    }

    // Delete items first
    await db.delete(requisitionItems).where(eq(requisitionItems.requisitionId, reqId));

    // Delete requisition
    await db.delete(requisitions).where(eq(requisitions.id, reqId));

    return NextResponse.json({ message: "Deleted successfully" }, { status: 200 });
  } catch (error) {
    console.error("Error deleting requisition:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
