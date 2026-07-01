"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Combobox from "@/components/ui/Combobox";
import { format } from "date-fns";

export default function ReturnsPage() {
  interface ReturnData {
    id: number;
    documentNo: string;
    returnDate: string | Date;
    returnerId: number;
    receiverId: number;
    requisitionId: number | null;
    remarks: string | null;
    returner: { firstName: string; lastName: string } | null;
    items: { partItemId: number; quantity: number }[];
  }

  interface PaginationMeta {
    totalPages: number;
    stats?: {
      totalReturns: number;
      totalItemsReturned: number;
    };
  }

  const [data, setData] = useState<ReturnData[]>([]);
  const [meta, setMeta] = useState<Partial<PaginationMeta>>({});
  const [parts, setParts] = useState<{ id: number; partCode: string; name: string }[]>([]);
  const [employees, setEmployees] = useState<{ id: number; firstName: string; lastName: string }[]>([]);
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
    documentNo: `RET-${Date.now()}`,
    returnerId: "",
    receiverId: "",
    requisitionId: "",
    remarks: "",
  });

  const [retItems, setRetItems] = useState([{ partItemId: "", quantity: 1 }]);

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

      const [retRes, partRes, empRes] = await Promise.all([
        fetch(`/api/returns?${params.toString()}`),
        fetch("/api/parts?all=true"),
        fetch("/api/employees"),
      ]);

      if (retRes.ok) {
        const result = await retRes.json();
        setData(result.data || []);
        setMeta(result.meta || {});
      }
      
      if (partRes.ok) {
        const partResult = await partRes.json();
        setParts(partResult.data || []);
      }

      if (empRes.ok) setEmployees(await empRes.json());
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

    const errors: Record<string, string> = {};
    if (!formData.documentNo) errors.documentNo = "กรุณากรอกข้อมูล";
    if (!formData.returnerId) errors.returnerId = "กรุณากรอกข้อมูล";
    if (!formData.receiverId) errors.receiverId = "กรุณากรอกข้อมูล";
    
    let hasValidItem = false;
    retItems.forEach((item, idx) => {
      if (item.partItemId) {
        if (!item.quantity || item.quantity <= 0) {
          errors[`item_${idx}_quantity`] = "จำนวนไม่ถูกต้อง";
        } else {
          hasValidItem = true;
        }
      }
    });

    if (!hasValidItem && retItems.length > 0) {
      errors[`item_0_partItemId`] = "กรุณาเลือกอย่างน้อย 1 รายการ";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          items: retItems.filter((i) => i.partItemId && i.quantity > 0),
        }),
      });

      if (res.ok) {
        await fetchData();
        setIsModalOpen(false);
        setFormErrors({});
        setFormData({ documentNo: `RET-${Date.now()}`, returnerId: "", receiverId: "", requisitionId: "", remarks: "" });
        setRetItems([{ partItemId: "", quantity: 1 }]);
        setError(null);
      } else {
        setError("สร้างรายการคืนไม่สำเร็จ");
      }
    } catch (err) {
      setError("เกิดข้อผิดพลาดที่ไม่คาดคิด");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<ReturnData>[] = [
    { header: "เลขที่เอกสาร", key: "documentNo", sortable: true, filterable: true },
    { 
      header: "วันที่คืน", 
      key: "returnDate", 
      sortable: true,
      cell: (item) => format(new Date(item.returnDate), "dd/MM/yyyy HH:mm") 
    },
    { 
      header: "ผู้คืน", 
      key: "returner", 
      cell: (item) => item.returner ? `${item.returner.firstName} ${item.returner.lastName}` : "-" 
    },
    {
      header: "จำนวนรายการ",
      key: "itemsCount",
      align: "right",
      cell: (item) => `${item.items.length} รายการ`
    }
  ];

  const totalReturns = meta.stats?.totalReturns || 0;
  const totalItemsReturned = meta.stats?.totalItemsReturned || 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">จัดการรายการคืน</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ เพิ่มรายการคืน</Button>
      </div>

      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">เอกสารคืนทั้งหมด</p>
              <h3 className="text-2xl font-bold text-text mt-1">{totalReturns}</h3>
            </div>
          </div>
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">จำนวนอะไหล่ที่คืน (ชิ้น)</p>
              <h3 className="text-2xl font-bold text-text mt-1">{totalItemsReturned}</h3>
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
              emptyMessage="ไม่พบเอกสารคืนอะไหล่"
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="ดำเนินการคืน">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input label="เลขที่เอกสาร *" required error={formErrors.documentNo} value={formData.documentNo} onChange={(e) => setFormData({ ...formData, documentNo: e.target.value })} />
            <Combobox
              label="ผู้คืน *"
              error={formErrors.returnerId}
              value={formData.returnerId?.toString() || ""}
              onChange={(val) => setFormData({ ...formData, returnerId: val.toString() })}
              options={employees.map((e) => ({ value: e.id.toString(), label: `${e.firstName} ${e.lastName}` }))}
              placeholder="เลือกผู้คืน..."
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Combobox
              label="ผู้รับคืน *"
              error={formErrors.receiverId}
              value={formData.receiverId?.toString() || ""}
              onChange={(val) => setFormData({ ...formData, receiverId: val.toString() })}
              options={employees.map((e) => ({ value: e.id.toString(), label: `${e.firstName} ${e.lastName}` }))}
              placeholder="เลือกผู้รับคืน..."
            />
            <Input label="รหัสใบเบิก (ไม่บังคับ)" value={formData.requisitionId} onChange={(e) => setFormData({ ...formData, requisitionId: e.target.value })} />
          </div>

          <div style={{ padding: "16px", backgroundColor: "var(--color-background)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)", display: "flex", flexDirection: "column", gap: "12px" }}>
            <h3>รายการอะไหล่ที่คืน</h3>
            {retItems.map((item, index) => (
              <div key={index} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ flex: 1 }}>
                  <Combobox
                    value={item.partItemId?.toString() || ""}
                    error={formErrors[`item_${index}_partItemId`]}
                    onChange={(val) => {
                      const newItems = [...retItems];
                      newItems[index].partItemId = val.toString();
                      setRetItems(newItems);
                    }}
                    options={parts.map((p) => ({ value: p.id.toString(), label: `${p.partCode} - ${p.name}` }))}
                    placeholder="ค้นหาหรือเลือกอะไหล่..."
                  />
                </div>
                <Input
                  type="number"
                  placeholder="จำนวน"
                  required
                  error={formErrors[`item_${index}_quantity`]}
                  min="1"
                  value={item.quantity}
                  onChange={(e) => {
                    const newItems = [...retItems];
                    newItems[index].quantity = Number(e.target.value);
                    setRetItems(newItems);
                  }}
                  style={{ width: "100px" }}
                />
                <Button type="button" variant="danger" onClick={() => setRetItems(retItems.filter((_, i) => i !== index))}>X</Button>
              </div>
            ))}
            <Button type="button" variant="secondary" onClick={() => setRetItems([...retItems, { partItemId: "", quantity: 1 }])}>+ เพิ่มรายการ</Button>
          </div>

          <Input label="หมายเหตุ" value={formData.remarks} onChange={(e) => setFormData({ ...formData, remarks: e.target.value })} />

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => { setIsModalOpen(false); setFormErrors({}); }}>ยกเลิก</Button>
            <Button type="submit" isLoading={isSubmitting}>บันทึก</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
