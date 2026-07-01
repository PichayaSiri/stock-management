"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import NumericInput from "@/components/ui/NumericInput";
import Combobox from "@/components/ui/Combobox";
import { format } from "date-fns";

export default function AdjustmentsPage() {
  interface AdjustmentData {
    id: number;
    documentNo: string;
    adjustmentDate: string | Date;
    partItemId: number;
    oldQuantity: number;
    newQuantity: number;
    adjusterId: number;
    reason: string | null;
    partItem: { partCode: string; name: string } | null;
    adjuster: { firstName: string; lastName: string } | null;
  }

  interface PaginationMeta {
    totalPages: number;
    stats?: {
      totalAdjustments: number;
      recentAdjustments: number;
    };
  }

  const [data, setData] = useState<AdjustmentData[]>([]);
  const [meta, setMeta] = useState<Partial<PaginationMeta>>({});
  const [parts, setParts] = useState<{ id: number; partCode: string; name: string; quantity: number; price: string }[]>([]);
  const [employees, setEmployees] = useState<{ id: number; firstName: string; lastName: string }[]>([]);
  const [currentUser, setCurrentUser] = useState<{ id: number; firstName: string; lastName: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [page, setPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<string | null>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | null>("desc");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [globalSearch, setGlobalSearch] = useState("");

  const [formData, setFormData] = useState({
    documentNo: `ADJ-${Date.now()}`,
    partItemId: "",
    adjusterId: "",
    newQuantity: 0,
    newPrice: "",
    reason: "",
  });

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "10",
        sortBy: sortColumn || "createdAt",
        sortOrder: sortDirection || "desc",
        search: globalSearch,
      });

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(`filter_${key}`, value);
      });

      const [adjRes, partRes, empRes, meRes] = await Promise.all([
        fetch(`/api/adjustments?${params.toString()}`),
        fetch("/api/parts?all=true"),
        fetch("/api/employees"),
        fetch("/api/auth/me"),
      ]);

      if (adjRes.ok) {
        const result = await adjRes.json();
        setData(result.data || []);
        setMeta(result.meta || {});
      }

      if (partRes.ok) {
        const partResult = await partRes.json();
        setParts(partResult.data || []);
      }
      if (empRes.ok) setEmployees(await empRes.json());
      if (meRes.ok) {
        const meResult = await meRes.json();
        if (meResult.user) setCurrentUser(meResult.user);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 300);
    return () => clearTimeout(timer);
  }, [page, sortColumn, sortDirection, filters, globalSearch]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const submitData = {
      ...formData,
      adjusterId: currentUser ? currentUser.id.toString() : formData.adjusterId,
    };

    const errors: Record<string, string> = {};
    if (!submitData.documentNo) errors.documentNo = "กรุณากรอกข้อมูล";
    if (!submitData.adjusterId) errors.adjusterId = "กรุณากรอกข้อมูล";
    if (!submitData.partItemId) errors.partItemId = "กรุณากรอกข้อมูล";
    if (submitData.newQuantity === null || submitData.newQuantity === undefined || submitData.newQuantity < 0) errors.newQuantity = "กรุณากรอกข้อมูล";
    if (!submitData.reason) errors.reason = "กรุณากรอกข้อมูล";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(submitData),
      });

      if (res.ok) {
        await fetchData();
        setIsModalOpen(false);
        setFormErrors({});
        setFormData({ documentNo: `ADJ-${Date.now()}`, partItemId: "", adjusterId: "", newQuantity: 0, newPrice: "", reason: "" });
      } else {
        setError("สร้างการปรับปรุงสต็อกไม่สำเร็จ");
      }
    } catch (err) {
      console.error(err);
      setError("เกิดข้อผิดพลาดที่ไม่คาดคิด");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<AdjustmentData>[] = [
    { header: "เลขที่เอกสาร", key: "documentNo", sortable: true, filterable: true },
    {
      header: "วันที่",
      key: "adjustmentDate",
      sortable: true,
      cell: (item) => format(new Date(item.adjustmentDate), "dd/MM/yyyy HH:mm")
    },
    {
      header: "อะไหล่",
      key: "part",
      cell: (item) => item.partItem ? `${item.partItem.partCode} - ${item.partItem.name}` : "-"
    },
    { header: "จำนวนเดิม", key: "oldQuantity", align: "right", sortable: true },
    { header: "จำนวนใหม่", key: "newQuantity", align: "right", sortable: true },
    {
      header: "ผู้ปรับปรุง",
      key: "adjuster",
      cell: (item) => item.adjuster ? `${item.adjuster.firstName} ${item.adjuster.lastName}` : "-"
    },
    { header: "เหตุผล", key: "reason", filterable: true },
  ];

  const totalAdjustments = meta.stats?.totalAdjustments || 0;
  const recentAdjustments = meta.stats?.recentAdjustments || 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">จัดการการปรับปรุงสต็อก</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ เพิ่มการปรับปรุง</Button>
      </div>

      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">รายการปรับปรุงทั้งหมด</p>
              <h3 className="text-2xl font-bold text-text mt-1">{totalAdjustments}</h3>
            </div>
          </div>
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">ปรับปรุงใน 7 วันที่ผ่านมา</p>
              <h3 className="text-2xl font-bold text-text mt-1">{recentAdjustments}</h3>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-surface rounded-xl shadow-sm border border-border">
        {isLoading && data.length === 0 ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <div className="relative">
            {isLoading && (
              <div className="absolute inset-0 bg-white/50 dark:bg-surface/50 backdrop-blur-[1px] z-20 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              </div>
            )}
            <Table
              data={data}
              columns={columns}
              keyExtractor={(item) => item.id}
              emptyMessage="ไม่พบเอกสารปรับปรุงสต็อค"
              sortColumn={sortColumn}
              sortDirection={sortDirection}
              onSort={(col) => {
                if (sortColumn === col) {
                  setSortDirection(sortDirection === "asc" ? "desc" : "asc");
                } else {
                  setSortColumn(col);
                  setSortDirection("asc");
                }
              }}
              page={page}
              totalPages={meta.totalPages || 0}
              onPageChange={setPage}
              filters={filters}
              onFilterChange={(col, val) => {
                setFilters(prev => ({ ...prev, [col]: val }));
                setPage(1);
              }}
              globalSearch={globalSearch}
              onGlobalSearchChange={(val) => {
                setGlobalSearch(val);
                setPage(1);
              }}
            />
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="เพิ่มการปรับปรุง" size="lg">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          <div className="flex flex-col md:grid md:grid-cols-2 gap-4">
            <Input label="เลขที่เอกสาร *" required error={formErrors.documentNo} value={formData.documentNo} onChange={(e) => setFormData({ ...formData, documentNo: e.target.value })} />
            <Input
              label="ผู้ปรับปรุง *"
              value={currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : formData.adjusterId}
              disabled
            />
          </div>

          <Combobox
            label="รายการอะไหล่ *"
            error={formErrors.partItemId}
            value={formData.partItemId?.toString() || ""}
            onChange={(val) => {
              const selectedPart = parts.find(p => p.id.toString() === val.toString());
              setFormData({
                ...formData,
                partItemId: val.toString(),
                newQuantity: selectedPart ? selectedPart.quantity : 0,
                newPrice: selectedPart ? selectedPart.price || "0" : ""
              });
            }}
            options={parts.map((p) => ({ value: p.id.toString(), label: `${p.partCode} - ${p.name}` }))}
            placeholder="ค้นหาหรือเลือกอะไหล่..."
          />

          {(() => {
            const selectedPart = parts.find(p => p.id.toString() === formData.partItemId?.toString());
            const diffQty = selectedPart ? formData.newQuantity - selectedPart.quantity : 0;
            const diffPrice = selectedPart ? Number(formData.newPrice || 0) - Number(selectedPart.price || 0) : 0;
            return (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col md:grid md:grid-cols-3 gap-4">
                  <NumericInput
                    label="จำนวนเดิม"
                    disabled
                    value={selectedPart ? selectedPart.quantity : ""}
                    className="bg-gray-50 text-gray-500"
                  />
                  <NumericInput
                    label="จำนวนใหม่ *"
                    required
                    error={formErrors.newQuantity}
                    min="0"
                    allowDecimals={false}
                    value={formData.newQuantity}
                    onChange={(val) => setFormData({ ...formData, newQuantity: Number(val) })}
                  />
                  <NumericInput
                    label="ส่วนต่างจำนวน"
                    disabled
                    value={selectedPart ? diffQty : ""}
                    className={diffQty > 0 ? "text-success font-medium bg-success/5" : diffQty < 0 ? "text-danger font-medium bg-danger/5" : "bg-gray-50"}
                  />
                </div>
                <div className="flex flex-col md:grid md:grid-cols-3 gap-4">
                  <NumericInput
                    label="ราคาเดิม"
                    disabled
                    allowDecimals={true}
                    value={selectedPart ? selectedPart.price : ""}
                    className="bg-gray-50 text-gray-500"
                  />
                  <NumericInput
                    label="ราคาใหม่"
                    allowDecimals={true}
                    value={formData.newPrice}
                    onChange={(val) => setFormData({ ...formData, newPrice: val })}
                  />
                  <NumericInput
                    label="ส่วนต่างราคา"
                    disabled
                    allowDecimals={true}
                    value={selectedPart ? diffPrice.toFixed(2) : ""}
                    className={diffPrice > 0 ? "text-success font-medium bg-success/5" : diffPrice < 0 ? "text-danger font-medium bg-danger/5" : "bg-gray-50"}
                  />
                </div>
              </div>
            );
          })()}

          <Input label="เหตุผล" error={formErrors.reason} value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} />

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => { setIsModalOpen(false); setFormErrors({}); }}>ยกเลิก</Button>
            <Button type="submit" isLoading={isSubmitting}>บันทึก</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
