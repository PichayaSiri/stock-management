import { NextResponse } from "next/server";
import { db } from "@/db";
import { returns, returnItems, partItems } from "@/db/schema";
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
        sql`(${returns.documentNo} ILIKE ${`%${globalSearch}%`})`
      );
    }

    for (const [key, value] of searchParams.entries()) {
      if (key.startsWith("filter_") && value) {
        const columnKey = key.replace("filter_", "");
        if (returns[columnKey as keyof typeof returns]) {
          conditions.push(ilike(returns[columnKey as keyof typeof returns] as import("drizzle-orm").AnyColumn, `%${value}%`));
        }
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    let orderByClause = [desc(returns.createdAt)];
    if (sortBy && returns[sortBy as keyof typeof returns]) {
      orderByClause = sortOrder === "asc" 
        ? [asc(returns[sortBy as keyof typeof returns] as import("drizzle-orm").AnyColumn)]
        : [desc(returns[sortBy as keyof typeof returns] as import("drizzle-orm").AnyColumn)];
    }

    const countResult = await db.select({ count: sql<number>`count(*)::int` }).from(returns).where(whereClause);
    const totalFiltered = countResult[0].count;

    const data = await db.query.returns.findMany({
      where: whereClause,
      with: { returner: true, items: { with: { partItem: true } } },
      orderBy: orderByClause,
      limit,
      offset: (page - 1) * limit,
    });

    const statsResult = await db.execute(sql`
      SELECT 
        (SELECT COUNT(*) FROM returns)::int as "totalReturns",
        COALESCE((SELECT SUM(quantity) FROM return_items), 0)::int as "totalItemsReturned"
    `);
    const stats = (statsResult.rows[0] as Record<string, unknown>) || { totalReturns: 0, totalItemsReturned: 0 };

    return NextResponse.json({
      data,
      meta: {
        total: totalFiltered,
        page,
        limit,
        totalPages: Math.ceil(totalFiltered / limit),
        stats: {
          totalReturns: Number(stats.totalReturns),
          totalItemsReturned: Number(stats.totalItemsReturned)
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
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "Document No already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
