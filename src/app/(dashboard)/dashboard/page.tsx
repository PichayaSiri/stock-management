"use client";

import { useState } from "react";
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

const mockDataParts = [
  { name: "Engine Oil", received: 400, requested: 240 },
  { name: "Brake Pad", received: 300, requested: 139 },
  { name: "Air Filter", received: 200, requested: 980 },
  { name: "Spark Plug", received: 278, requested: 390 },
  { name: "Battery", received: 189, requested: 480 },
];

const mockDataVehicles = [
  { name: "Truck A-01", amount: 4000 },
  { name: "Truck B-12", amount: 3000 },
  { name: "Truck C-05", amount: 2000 },
  { name: "Truck D-99", amount: 2780 },
  { name: "Truck E-42", amount: 1890 },
];

export default function DashboardPage() {
  const [timeRange, setTimeRange] = useState("monthly");
  const [viewBy, setViewBy] = useState("parts");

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
        <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
          <div className="text-[0.95rem] text-text-muted">จำนวนอะไหล่ในคลัง</div>
          <div className="text-4xl font-bold text-text my-3">1,245</div>
          <div className="text-sm text-success flex items-center gap-1">+12% from last month</div>
        </div>
        <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
          <div className="text-[0.95rem] text-text-muted">รายการเบิกทั้งหมด</div>
          <div className="text-4xl font-bold text-text my-3">342</div>
          <div className="text-sm text-danger flex items-center gap-1">-5% from last month</div>
        </div>
        <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
          <div className="text-[0.95rem] text-text-muted">รายการรับเข้าทั้งหมด</div>
          <div className="text-4xl font-bold text-text my-3">156</div>
          <div className="text-sm text-success flex items-center gap-1">+18% from last month</div>
        </div>
        <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
          <div className="text-[0.95rem] text-text-muted">แจ้งเตือนสินค้าใกล้หมด</div>
          <div className="text-4xl font-bold text-danger my-3">12</div>
          <div className="text-sm text-danger flex items-center gap-1">ต้องตรวจสอบ</div>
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
                <BarChart data={mockDataParts}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="received" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="requested" fill="var(--color-cta)" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart data={mockDataVehicles}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="amount" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-surface rounded-xl shadow-sm p-6 border border-border flex flex-col min-w-0">
          <h2 className="text-2xl font-semibold text-text">แนวโน้ม ({timeRange === "weekly" ? "รายสัปดาห์" : "รายเดือน"})</h2>
          <div className="h-[350px] min-h-[350px] mt-4 w-full min-w-0 relative">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={mockDataParts}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="received" stroke="var(--color-primary)" strokeWidth={2} />
                <Line type="monotone" dataKey="requested" stroke="var(--color-cta)" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
