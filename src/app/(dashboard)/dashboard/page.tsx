"use client";

import { useState, useEffect } from "react";
import Table, { ColumnDef } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import { PartItem } from "@/db/schema";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";

export default function DashboardPage() {
  const [timeRange, setTimeRange] = useState("monthly");
  const [viewBy, setViewBy] = useState("parts");
  const [parts, setParts] = useState<PartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  interface DashboardStats {
    totalRequisitions: number;
    totalReceives: number;
    partsStats: { name: string; received: number; requested: number }[];
    vehiclesStats: { name: string; amount: number }[];
    trendStats: { name: string; received: number; requested: number }[];
  }

  const [stats, setStats] = useState<DashboardStats>({
    totalRequisitions: 0,
    totalReceives: 0,
    partsStats: [],
    vehiclesStats: [],
    trendStats: []
  });

  useEffect(() => {
    const fetchParts = async () => {
      try {
        const res = await fetch("/api/parts?all=true");
        if (res.ok) {
          const result = await res.json();
          setParts(result.data || []);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchParts();
  }, []);

  useEffect(() => {
    const fetchStats = async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/dashboard?timeRange=${timeRange}`);
        if (res.ok) {
          const result = await res.json();
          setStats(result);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchStats();
  }, [timeRange]);

  const lowStockParts = parts.filter(p => p.quantity <= p.minQuantity);

  const lowStockColumns: ColumnDef<PartItem>[] = [
    { header: "รหัส", key: "partCode" },
    { header: "ชื่ออะไหล่", key: "name" },
    {
      header: "คงเหลือ",
      key: "quantity",
      align: "right",
      cell: (item) => (
        <span className="text-danger font-bold">{item.quantity} / {item.minQuantity}</span>
      )
    },
    {
      header: "สถานะ",
      key: "status",
      align: "center",
      cell: () => <Badge variant="danger">ต้องสั่งซื้อ</Badge>
    }
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold text-text">ภาพรวมแดชบอร์ด</h1>
        <div className="flex gap-3">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 rounded-md border border-border bg-surface text-text text-sm outline-none cursor-pointer transition-all duration-200 focus:border-primary focus:ring-2 focus:ring-primary/20 hover:border-primary"
          >
            <option value="weekly">รายสัปดาห์</option>
            <option value="monthly">รายเดือน</option>
          </select>

          <select
            value={viewBy}
            onChange={(e) => setViewBy(e.target.value)}
            className="px-3 py-2 rounded-md border border-border bg-surface text-text text-sm outline-none cursor-pointer transition-all duration-200 focus:border-primary focus:ring-2 focus:ring-primary/20 hover:border-primary"
          >
            <option value="parts">ดูตามอะไหล่</option>
            <option value="vehicles">ดูตามรถ</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-6">
        <div className="bg-white dark:bg-surface rounded-xl p-6 border border-border shadow-sm flex flex-col hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 rounded-xl mb-3">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
            </div>
          </div>
          <div className="text-sm font-medium text-text-muted">จำนวนอะไหล่ในคลัง</div>
          <div className="text-3xl font-bold text-text mt-1">{isLoading ? "..." : parts.length}</div>
        </div>
        <div className="bg-white dark:bg-surface rounded-xl p-6 border border-border shadow-sm flex flex-col hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400 rounded-xl mb-3">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
            </div>
          </div>
          <div className="text-sm font-medium text-text-muted">รายการเบิกทั้งหมด</div>
          <div className="text-3xl font-bold text-text mt-1">{isLoading ? "..." : stats.totalRequisitions}</div>
        </div>
        <div className="bg-white dark:bg-surface rounded-xl p-6 border border-border shadow-sm flex flex-col hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400 rounded-xl mb-3">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </div>
          </div>
          <div className="text-sm font-medium text-text-muted">รายการรับเข้าทั้งหมด</div>
          <div className="text-3xl font-bold text-text mt-1">{isLoading ? "..." : stats.totalReceives}</div>
        </div>
        <div className="bg-white dark:bg-surface rounded-xl p-6 border border-border shadow-sm flex flex-col hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="p-3 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 rounded-xl mb-3">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
          </div>
          <div className="text-sm font-medium text-text-muted">แจ้งเตือนสินค้าใกล้หมด</div>
          <div className="text-3xl font-bold text-danger mt-1">{isLoading ? "..." : lowStockParts.length}</div>
        </div>
      </div>

      <div className="bg-white dark:bg-surface rounded-xl shadow-sm border border-border flex flex-col">
        <div className="px-6 py-5 border-b border-border flex justify-between items-center">
          <h2 className="text-lg font-semibold text-text flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-danger"></span>
            รายงานสินค้าใกล้หมด (Low Stock Report)
          </h2>
          {lowStockParts.length > 0 && <Badge variant="danger">{lowStockParts.length} รายการ</Badge>}
        </div>
        <div className="p-0">
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
          ) : (
            <Table data={lowStockParts} columns={lowStockColumns} keyExtractor={(item) => item.id} emptyMessage="ไม่มีสินค้าใกล้หมดสต็อก" />
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface rounded-xl shadow-sm p-6 border border-border flex flex-col min-w-0">
          <h2 className="text-2xl font-semibold text-text">
            {viewBy === "parts" ? "รับเข้า เทียบกับ เบิกออก" : "ค่าใช้จ่ายตามรถ"}
          </h2>
          <div className="h-[350px] min-h-[350px] mt-4 w-full min-w-0 relative">
            <ResponsiveContainer width="100%" height="100%">
              {viewBy === "parts" ? (
                <BarChart data={stats.partsStats}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="received" fill="var(--color-primary)" radius={[4, 4, 0, 0]} name="รับเข้า (ชิ้น)" />
                  <Bar dataKey="requested" fill="var(--color-cta)" radius={[4, 4, 0, 0]} name="เบิกออก (ชิ้น)" />
                </BarChart>
              ) : (
                <BarChart data={stats.vehiclesStats}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="amount" fill="var(--color-primary)" radius={[4, 4, 0, 0]} name="มูลค่า (บาท)" />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-surface rounded-xl shadow-sm p-6 border border-border flex flex-col min-w-0">
          <h2 className="text-2xl font-semibold text-text">แนวโน้ม ({timeRange === "weekly" ? "รายสัปดาห์" : "รายเดือน"})</h2>
          <div className="h-[350px] min-h-[350px] mt-4 w-full min-w-0 relative">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.trendStats}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="received" stroke="var(--color-primary)" strokeWidth={2} name="รับเข้า (ชิ้น)" />
                <Line type="monotone" dataKey="requested" stroke="var(--color-cta)" strokeWidth={2} name="เบิกออก (ชิ้น)" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
