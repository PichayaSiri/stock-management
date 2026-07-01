import { NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const timeRange = searchParams.get("timeRange") || "monthly";

    // Total Requisitions
    const reqCount = await db.execute(sql`SELECT count(*)::int FROM requisitions WHERE deleted_at IS NULL`);
    const totalRequisitions = reqCount.rows[0].count;

    // Total Receives
    const recCount = await db.execute(sql`SELECT count(*)::int FROM receives WHERE deleted_at IS NULL`);
    const totalReceives = recCount.rows[0].count;

    // Chart Data: Received vs Requested by Part (Top 10)
    const partsStatsQuery = await db.execute(sql`
      WITH received AS (
        SELECT part_item_id, SUM(quantity) as rcv_qty
        FROM receive_items ri
        JOIN receives r ON ri.receive_id = r.id
        WHERE r.deleted_at IS NULL
        GROUP BY part_item_id
      ),
      requested AS (
        SELECT part_item_id, SUM(quantity) as req_qty
        FROM requisition_items reqi
        JOIN requisitions rq ON reqi.requisition_id = rq.id
        WHERE rq.deleted_at IS NULL
        GROUP BY part_item_id
      )
      SELECT 
        p.name,
        COALESCE(rcv.rcv_qty, 0)::int as received,
        COALESCE(req.req_qty, 0)::int as requested
      FROM part_items p
      LEFT JOIN received rcv ON p.id = rcv.part_item_id
      LEFT JOIN requested req ON p.id = req.part_item_id
      WHERE (COALESCE(rcv.rcv_qty, 0) > 0 OR COALESCE(req.req_qty, 0) > 0)
        AND p.deleted_at IS NULL
      ORDER BY (COALESCE(rcv.rcv_qty, 0) + COALESCE(req.req_qty, 0)) DESC
      LIMIT 10
    `);

    // Chart Data: Expenses by Vehicle (Top 10)
    const vehiclesStatsQuery = await db.execute(sql`
      SELECT 
        v.license_plate as name,
        SUM(ri.quantity * p.price)::float as amount
      FROM requisitions r
      JOIN vehicles v ON r.vehicle_id = v.id
      JOIN requisition_items ri ON r.id = ri.requisition_id
      JOIN part_items p ON ri.part_item_id = p.id
      WHERE r.deleted_at IS NULL
      GROUP BY v.license_plate
      ORDER BY amount DESC
      LIMIT 10
    `);

    // Trend Data (Weekly/Monthly)
    let dateTrunc = timeRange === "weekly" ? "week" : "month";
    const trendQuery = await db.execute(sql`
      WITH dates AS (
        SELECT date_trunc(${sql.raw(`'${dateTrunc}'`)}, receive_date) as d, 'received' as type, SUM(quantity) as qty
        FROM receives r JOIN receive_items ri ON r.id = ri.receive_id
        WHERE r.deleted_at IS NULL
        GROUP BY 1
        UNION ALL
        SELECT date_trunc(${sql.raw(`'${dateTrunc}'`)}, requisition_date) as d, 'requested' as type, SUM(quantity) as qty
        FROM requisitions rq JOIN requisition_items rqi ON rq.id = rqi.requisition_id
        WHERE rq.deleted_at IS NULL
        GROUP BY 1
      )
      SELECT 
        to_char(d, 'YYYY-MM-DD') as name,
        SUM(CASE WHEN type = 'received' THEN qty ELSE 0 END)::int as received,
        SUM(CASE WHEN type = 'requested' THEN qty ELSE 0 END)::int as requested
      FROM dates
      WHERE d IS NOT NULL
      GROUP BY d
      ORDER BY d ASC
      LIMIT 12
    `);

    return NextResponse.json({
      totalRequisitions,
      totalReceives,
      partsStats: partsStatsQuery.rows,
      vehiclesStats: vehiclesStatsQuery.rows,
      trendStats: trendQuery.rows
    });
  } catch (error) {
    console.error("Dashboard API Error:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
