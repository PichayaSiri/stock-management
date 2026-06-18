import { NextResponse } from "next/server";
import { db } from "@/db";
import { adjustments, partItems } from "@/db/schema";
import { desc, eq } from "drizzle-orm";

export async function GET() {
  try {
    const data = await db.query.adjustments.findMany({
      with: { adjuster: true, partItem: true },
      orderBy: [desc(adjustments.createdAt)],
    });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { documentNo, partItemId, adjusterId, newQuantity, reason } = body;

    if (!documentNo || !partItemId || !adjusterId || newQuantity === undefined) {
      return NextResponse.json({ message: "Invalid data" }, { status: 400 });
    }

    const pId = Number(partItemId);
    const nQty = Number(newQuantity);

    const currentPart = await db.query.partItems.findFirst({ where: eq(partItems.id, pId) });
    if (!currentPart) return NextResponse.json({ message: "Part not found" }, { status: 404 });

    const newAdj = await db
      .insert(adjustments)
      .values({
        documentNo,
        adjusterId: Number(adjusterId),
        partItemId: pId,
        oldQuantity: currentPart.quantity,
        newQuantity: nQty,
        reason,
      })
      .returning();

    // Update stock
    await db.update(partItems).set({ quantity: nQty }).where(eq(partItems.id, pId));

    return NextResponse.json(newAdj[0], { status: 201 });
  } catch (error: any) {
    if (error.code === "23505") {
      return NextResponse.json({ message: "Document No already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
