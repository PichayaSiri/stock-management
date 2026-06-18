import { NextResponse } from "next/server";
import { db } from "@/db";
import { receives, receiveItems, partItems } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export async function GET() {
  try {
    const data = await db.query.receives.findMany({
      with: {
        receiver: true,
        items: { with: { partItem: true } },
      },
      orderBy: [desc(receives.createdAt)],
    });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { documentNo, supplierName, poNumber, receiverId, remarks, items } = body;

    if (!documentNo || !items || items.length === 0 || !receiverId) {
      return NextResponse.json({ message: "Invalid data" }, { status: 400 });
    }

    // Insert receive
    const newReceive = await db
      .insert(receives)
      .values({
        documentNo,
        supplierName,
        poNumber,
        receiverId: Number(receiverId),
        remarks,
      })
      .returning();

    const receiveId = newReceive[0].id;

    // Insert items and update stock
    for (const item of items) {
      const pId = Number(item.partItemId);
      const qty = Number(item.quantity);
      
      await db.insert(receiveItems).values({
        receiveId,
        partItemId: pId,
        quantity: qty,
        unitPrice: item.unitPrice ? String(item.unitPrice) : null,
      });

      // Update part stock
      const currentPart = await db.query.partItems.findFirst({ where: eq(partItems.id, pId) });
      if (currentPart) {
        await db.update(partItems)
          .set({ quantity: currentPart.quantity + qty })
          .where(eq(partItems.id, pId));
      }
    }

    return NextResponse.json(newReceive[0], { status: 201 });
  } catch (error: any) {
    if (error.code === "23505") {
      return NextResponse.json({ message: "Document No already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
