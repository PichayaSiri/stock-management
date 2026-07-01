import { NextResponse } from "next/server";
import { db } from "@/db";
import { requisitions, requisitionItems, partItems } from "@/db/schema";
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
        sql`(${requisitions.documentNo} ILIKE ${`%${globalSearch}%`} OR ${requisitions.status} ILIKE ${`%${globalSearch}%`})`
      );
    }

    for (const [key, value] of searchParams.entries()) {
      if (key.startsWith("filter_") && value) {
        const columnKey = key.replace("filter_", "");
        if (requisitions[columnKey as keyof typeof requisitions]) {
          conditions.push(ilike(requisitions[columnKey as keyof typeof requisitions] as import("drizzle-orm").AnyColumn, `%${value}%`));
        }
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    let orderByClause = [desc(requisitions.createdAt)];
    if (sortBy && requisitions[sortBy as keyof typeof requisitions]) {
      orderByClause = sortOrder === "asc" 
        ? [asc(requisitions[sortBy as keyof typeof requisitions] as import("drizzle-orm").AnyColumn)]
        : [desc(requisitions[sortBy as keyof typeof requisitions] as import("drizzle-orm").AnyColumn)];
    }

    const countResult = await db.select({ count: sql<number>`count(*)::int` }).from(requisitions).where(whereClause);
    const totalFiltered = countResult[0].count;

    const data = await db.query.requisitions.findMany({
      where: whereClause,
      with: {
        requester: true,
        vehicle: true,
        items: {
          with: {
            partItem: true,
          },
        },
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
      orderBy: orderByClause,
      limit,
      offset: (page - 1) * limit,
    });

    const statsResult = await db.execute(sql`
      SELECT 
        (SELECT COUNT(*) FROM requisitions)::int as "totalRequisitions",
        (SELECT COUNT(*) FROM requisitions WHERE status = 'pending')::int as "pendingRequisitions"
    `);
    const stats = (statsResult.rows[0] as Record<string, unknown>) || { totalRequisitions: 0, pendingRequisitions: 0 };

    return NextResponse.json({
      data,
      meta: {
        total: totalFiltered,
        page,
        limit,
        totalPages: Math.ceil(totalFiltered / limit),
        stats: {
          totalRequisitions: Number(stats.totalRequisitions),
          pendingRequisitions: Number(stats.pendingRequisitions)
        }
      }
    });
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
  } catch (error: unknown) {
    console.error("Error creating requisition:", error);
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "Document No already exists" }, { status: 409 });
    }
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
