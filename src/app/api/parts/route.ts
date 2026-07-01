import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { partItems } from "@/db/schema";
import { desc, asc, ilike, and, sql, eq, or, isNull } from "drizzle-orm";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { partSchema } from "@/lib/validations/part";

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    
    // If no pagination params are provided, maybe return all for dashboard? 
    // Or let's just make it default to paginated but with high limit if requested.
    const isFetchAll = searchParams.get("all") === "true";
    
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || (isFetchAll ? "1000" : "10"));
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const globalSearch = searchParams.get("search") || "";

    const conditions = [isNull(partItems.deletedAt)];

    if (globalSearch) {
      conditions.push(
        or(
          ilike(partItems.partCode, `%${globalSearch}%`),
          ilike(partItems.name, `%${globalSearch}%`)
        )!
      );
    }

    const allowedFilters = ["partCode", "name", "unit", "status"];
    // Column specific filters
    for (const [key, value] of searchParams.entries()) {
      if (key.startsWith("filter_") && value) {
        const columnKey = key.replace("filter_", "");
        if (allowedFilters.includes(columnKey) && partItems[columnKey as keyof typeof partItems]) {
          conditions.push(ilike(partItems[columnKey as keyof typeof partItems] as import("drizzle-orm").AnyColumn, `%${value}%`));
        }
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    // Build orderBy
    let orderByClause = desc(partItems.createdAt);
    if (sortBy && partItems[sortBy as keyof typeof partItems]) {
      orderByClause = sortOrder === "asc" 
        ? asc(partItems[sortBy as keyof typeof partItems] as import("drizzle-orm").AnyColumn)
        : desc(partItems[sortBy as keyof typeof partItems] as import("drizzle-orm").AnyColumn);
    }

    // Fetch count for pagination
    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(partItems)
      .where(whereClause);
    const totalFiltered = countResult[0].count;

    // Fetch stats for KPIs
    const statsResult = await db.execute(sql`
      SELECT 
        COUNT(*)::int as "totalParts",
        SUM(CASE WHEN quantity <= "min_quantity" THEN 1 ELSE 0 END)::int as "lowStockParts",
        SUM(quantity * price)::numeric as "totalValue"
      FROM part_items
    `);
    const stats = (statsResult.rows[0] as Record<string, unknown>) || { totalParts: 0, lowStockParts: 0, totalValue: 0 };

    // Fetch data
    const parts = await db
      .select()
      .from(partItems)
      .where(whereClause)
      .orderBy(orderByClause)
      .limit(limit)
      .offset((page - 1) * limit);

    return NextResponse.json({
      data: parts,
      meta: {
        total: totalFiltered,
        page,
        limit,
        totalPages: Math.ceil(totalFiltered / limit),
        stats: {
          totalParts: Number(stats.totalParts),
          lowStockParts: Number(stats.lowStockParts),
          totalValue: Number(stats.totalValue)
        }
      }
    });
  } catch (error: unknown) {
    console.error("Error fetching parts:", error);
    return NextResponse.json(
      { message: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = partSchema.parse(body);
    const { partCode, name, description, unit, quantity, minQuantity, price, imageUrl } = validatedData;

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
        imageUrl,
      })
      .returning();

    return NextResponse.json(newPart[0], { status: 201 });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "ข้อมูลไม่ถูกต้อง", errors: (error as any).errors }, { status: 400 });
    }
    console.error("Error creating part:", error);
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") { // unique violation in pg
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

export async function PUT(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, ...rest } = body;
    
    if (!id) {
      return NextResponse.json({ message: "Part ID is required" }, { status: 400 });
    }

    const validatedData = partSchema.parse(rest);
    const { partCode, name, description, unit, quantity, minQuantity, price, imageUrl } = validatedData;

    const updatedPart = await db
      .update(partItems)
      .set({
        partCode,
        name,
        description,
        unit,
        quantity,
        minQuantity,
        price,
        imageUrl,
        updatedAt: new Date(),
      })
      .where(eq(partItems.id, id))
      .returning();

    if (updatedPart.length === 0) {
      return NextResponse.json({ message: "Part not found" }, { status: 404 });
    }

    return NextResponse.json(updatedPart[0], { status: 200 });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "ข้อมูลไม่ถูกต้อง", errors: (error as any).errors }, { status: 400 });
    }
    console.error("Error updating part:", error);
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") { // unique violation in pg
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

export async function DELETE(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ message: "Part ID is required" }, { status: 400 });
    }

    await db.update(partItems).set({ deletedAt: new Date() }).where(eq(partItems.id, Number(id)));

    return NextResponse.json({ message: "Success" }, { status: 200 });
  } catch (error: unknown) {
    console.error("Error deleting part:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
