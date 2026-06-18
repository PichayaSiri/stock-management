import { NextResponse } from "next/server";
import { db } from "@/db";
import { returns, returnItems, partItems } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export async function GET() {
  try {
    const data = await db.query.returns.findMany({
      with: { returner: true, items: { with: { partItem: true } } },
      orderBy: [desc(returns.createdAt)],
    });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { documentNo, returnerId, receiverId, requisitionId, remarks, items } = body;

    if (!documentNo || !items || items.length === 0 || !returnerId || !receiverId) {
      return NextResponse.json({ message: "Invalid data" }, { status: 400 });
    }

    const newReturn = await db
      .insert(returns)
      .values({
        documentNo,
        returnerId: Number(returnerId),
        receiverId: Number(receiverId),
        requisitionId: requisitionId ? Number(requisitionId) : null,
        remarks,
      })
      .returning();

    const retId = newReturn[0].id;

    for (const item of items) {
      const pId = Number(item.partItemId);
      const qty = Number(item.quantity);

      await db.insert(returnItems).values({
        returnId: retId,
        partItemId: pId,
        quantity: qty,
      });

      // Update part stock (add returned parts back to stock)
      const currentPart = await db.query.partItems.findFirst({ where: eq(partItems.id, pId) });
      if (currentPart) {
        await db.update(partItems)
          .set({ quantity: currentPart.quantity + qty })
          .where(eq(partItems.id, pId));
      }
    }

    return NextResponse.json(newReturn[0], { status: 201 });
  } catch (error: any) {
    if (error.code === "23505") {
      return NextResponse.json({ message: "Document No already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
