import { NextResponse } from "next/server";
import { db } from "@/db";
import { receives, receiveItems, partItems } from "@/db/schema";
import { desc, asc, eq, ilike, and, sql } from "drizzle-orm";
import { z } from "zod";
import { receiveSchema } from "@/lib/validations/receive";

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
        sql`(${receives.documentNo} ILIKE ${`%${globalSearch}%`} OR ${receives.supplierName} ILIKE ${`%${globalSearch}%`} OR ${receives.poNumber} ILIKE ${`%${globalSearch}%`})`
      );
    }

    for (const [key, value] of searchParams.entries()) {
      if (key.startsWith("filter_") && value) {
        const columnKey = key.replace("filter_", "");
        if (receives[columnKey as keyof typeof receives]) {
          conditions.push(ilike(receives[columnKey as keyof typeof receives] as import("drizzle-orm").AnyColumn, `%${value}%`));
        }
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    let orderByClause = [desc(receives.createdAt)];
    if (sortBy && receives[sortBy as keyof typeof receives]) {
      orderByClause = sortOrder === "asc" 
        ? [asc(receives[sortBy as keyof typeof receives] as import("drizzle-orm").AnyColumn)]
        : [desc(receives[sortBy as keyof typeof receives] as import("drizzle-orm").AnyColumn)];
    }

    const countResult = await db.select({ count: sql<number>`count(*)::int` }).from(receives).where(whereClause);
    const totalFiltered = countResult[0].count;

    const data = await db.query.receives.findMany({
      where: whereClause,
      with: {
        receiver: true,
        items: { with: { partItem: true } },
      },
      orderBy: orderByClause,
      limit,
      offset: (page - 1) * limit,
    });

    const statsResult = await db.execute(sql`
      SELECT 
        (SELECT COUNT(*) FROM receives)::int as "totalReceives",
        COALESCE((SELECT SUM(quantity) FROM receive_items), 0)::int as "totalItemsReceived"
    `);
    const stats = (statsResult.rows[0] as Record<string, unknown>) || { totalReceives: 0, totalItemsReceived: 0 };

    return NextResponse.json({
      data,
      meta: {
        total: totalFiltered,
        page,
        limit,
        totalPages: Math.ceil(totalFiltered / limit),
        stats: {
          totalReceives: Number(stats.totalReceives),
          totalItemsReceived: Number(stats.totalItemsReceived)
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
    const validatedData = receiveSchema.parse(body);
    const { documentNo, supplierName, poNumber, receiverId, remarks, items } = validatedData;

    // Use transaction to ensure data integrity
    const newReceive = await db.transaction(async (tx) => {
      // Insert receive
      const [insertedReceive] = await tx
        .insert(receives)
        .values({
          documentNo,
          supplierName,
          poNumber,
          receiverId: Number(receiverId),
          remarks,
        })
        .returning();

      const receiveId = insertedReceive.id;

      // Insert items and update stock
      for (const item of items) {
        let pId = item.partItemId ? Number(item.partItemId) : 0;
        const qty = Number(item.quantity);
        const rUnitPrice = item.unitPrice ? Number(item.unitPrice) : 0;

        // Handle new part item creation
        if (item.isNew && item.partCode && item.name && item.unit) {
          const [newPart] = await tx.insert(partItems).values({
            partCode: item.partCode,
            name: item.name,
            unit: item.unit,
            quantity: 0,
            price: "0",
          }).returning();
          pId = newPart.id;
        }
        
        await tx.insert(receiveItems).values({
          receiveId,
          partItemId: pId,
          quantity: qty,
          unitPrice: rUnitPrice > 0 ? String(rUnitPrice) : null,
        });

        // Update part stock and calculate moving average price
        const currentPart = await tx.query.partItems.findFirst({ where: eq(partItems.id, pId) });
        if (currentPart) {
          const currentQty = currentPart.quantity;
          const currentPrice = Number(currentPart.price || 0);
          
          let newPrice = currentPrice;
          if (qty > 0 && rUnitPrice > 0) {
            const totalCurrentValue = currentQty * currentPrice;
            const totalReceivedValue = qty * rUnitPrice;
            const totalNewQty = currentQty + qty;
            
            if (totalNewQty > 0) {
              newPrice = (totalCurrentValue + totalReceivedValue) / totalNewQty;
            }
          } else if (qty > 0 && currentQty === 0 && rUnitPrice === 0) {
             // If it's a completely new item with 0 price, keep it 0.
             newPrice = 0;
          }

          await tx.update(partItems)
            .set({ 
              quantity: currentPart.quantity + qty,
              price: String(newPrice.toFixed(2))
            })
            .where(eq(partItems.id, pId));
        }
      }

      return insertedReceive;
    });

    return NextResponse.json(newReceive, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: "ข้อมูลไม่ถูกต้อง", errors: (error as any).errors }, { status: 400 });
    }
    if (error instanceof Error && 'code' in error && (error as {code: string}).code === "23505") {
      return NextResponse.json({ message: "เลขที่เอกสารมีการใช้งานแล้ว (Document No already exists)" }, { status: 409 });
    }
    console.error("API Error [POST /api/receives]:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
