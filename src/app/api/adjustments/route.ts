import { NextResponse } from "next/server";
import { db } from "@/db";
import { adjustments, partItems } from "@/db/schema";
import { desc, asc, eq, ilike, and, sql } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const globalSearch = searchParams.get("search") || "";

    const conditions = [];

    if (globalSearch) {
      conditions.push(
        sql`(${adjustments.documentNo} ILIKE ${`%${globalSearch}%`} OR ${adjustments.reason} ILIKE ${`%${globalSearch}%`})`
      );
    }

    for (const [key, value] of searchParams.entries()) {
      if (key.startsWith("filter_") && value) {
        const columnKey = key.replace("filter_", "");
        if (adjustments[columnKey as keyof typeof adjustments]) {
          conditions.push(ilike(adjustments[columnKey as keyof typeof adjustments] as import("drizzle-orm").AnyColumn, `%${value}%`));
        }
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    let orderByClause = [desc(adjustments.createdAt)];
    if (sortBy && adjustments[sortBy as keyof typeof adjustments]) {
      orderByClause = sortOrder === "asc" 
        ? [asc(adjustments[sortBy as keyof typeof adjustments] as import("drizzle-orm").AnyColumn)]
        : [desc(adjustments[sortBy as keyof typeof adjustments] as import("drizzle-orm").AnyColumn)];
    }

    const countResult = await db.select({ count: sql<number>`count(*)::int` }).from(adjustments).where(whereClause);
    const totalFiltered = countResult[0].count;

    const data = await db.query.adjustments.findMany({
      where: whereClause,
      with: { adjuster: true, partItem: true },
      orderBy: orderByClause,
      limit,
      offset: (page - 1) * limit,
    });

    const statsResult = await db.execute(sql`
      SELECT 
        (SELECT COUNT(*) FROM adjustments)::int as "totalAdjustments",
        (SELECT COUNT(*) FROM adjustments WHERE adjustment_date >= NOW() - INTERVAL '7 days')::int as "recentAdjustments"
    `);
    const stats = (statsResult.rows[0] as Record<string, unknown>) || { totalAdjustments: 0, recentAdjustments: 0 };

    return NextResponse.json({
      data,
      meta: {
        total: totalFiltered,
        page,
        limit,
        totalPages: Math.ceil(totalFiltered / limit),
        stats: {
          totalAdjustments: Number(stats.totalAdjustments),
          recentAdjustments: Number(stats.recentAdjustments)
        }
      }
    });
  } catch (error) {
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { documentNo, partItemId, adjusterId, newQuantity, newPrice, reason } = body;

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
        oldPrice: currentPart.price,
        newPrice: newPrice !== undefined ? String(newPrice) : currentPart.price,
        reason,
      })
      .returning();

    // Update stock and price
    await db.update(partItems)
      .set({ 
        quantity: nQty,
        ...(newPrice !== undefined && { price: String(newPrice) })
      })
      .where(eq(partItems.id, pId));

    return NextResponse.json(newAdj[0], { status: 201 });
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "Document No already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
