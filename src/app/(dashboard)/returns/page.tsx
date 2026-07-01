"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import NumericInput from "@/components/ui/NumericInput";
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
  const [requisitions, setRequisitions] = useState<{ id: number; documentNo: string; items: { partItemId: number; quantity: number }[] }[]>([]);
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

      const [retRes, partRes, empRes, reqRes, meRes] = await Promise.all([
        fetch(`/api/returns?${params.toString()}`),
        fetch("/api/parts?all=true"),
        fetch("/api/employees"),
        fetch("/api/requisitions?filter_status=approved&limit=100"),
        fetch("/api/auth/me"),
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

      if (reqRes.ok) {
        const reqResult = await reqRes.json();
        setRequisitions(reqResult.data || []);
      }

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

    const errors: Record<string, string> = {};
    if (!formData.documentNo) errors.documentNo = "กรุณากรอกข้อมูล";
    if (!formData.receiverId) errors.receiverId = "กรุณากรอกข้อมูล";
    if (!formData.requisitionId) errors.requisitionId = "กรุณาเลือกใบเบิก";

    const selectedReq = requisitions.find(r => r.id.toString() === formData.requisitionId?.toString());
    
    let hasValidItem = false;
    retItems.forEach((item, idx) => {
      if (item.partItemId) {
        const reqItem = selectedReq?.items.find(ri => ri.partItemId.toString() === item.partItemId?.toString());
        const maxQuantity = reqItem ? reqItem.quantity : 0;
        
        if (!item.quantity || item.quantity <= 0) {
          errors[`item_${idx}_quantity`] = "จำนวนไม่ถูกต้อง";
        } else if (item.quantity > maxQuantity) {
          errors[`item_${idx}_quantity`] = `ไม่เกิน ${maxQuantity}`;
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
          returnerId: currentUser ? currentUser.id.toString() : formData.returnerId,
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="ดำเนินการคืน" size="lg">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input label="เลขที่เอกสาร *" required error={formErrors.documentNo} value={formData.documentNo} onChange={(e) => setFormData({ ...formData, documentNo: e.target.value })} />
            <Input
              label="ผู้คืน *"
              value={currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : formData.returnerId}
              disabled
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
            <Combobox
              label="อ้างอิงใบเบิก *"
              error={formErrors.requisitionId}
              value={formData.requisitionId?.toString() || ""}
              onChange={(val) => {
                setFormData({ ...formData, requisitionId: val.toString() });
                setRetItems([{ partItemId: "", quantity: 1 }]);
              }}
              options={requisitions.map((r) => ({ value: r.id.toString(), label: r.documentNo }))}
              placeholder="เลือกใบเบิก (เฉพาะที่อนุมัติแล้ว)..."
            />
          </div>

          {formData.requisitionId && (
            <div className="bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800 rounded-lg p-4">
              <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-3">รายการอะไหล่ที่เบิกในเอกสารอ้างอิง</h4>
              <div className="flex flex-col gap-2">
                {(() => {
                  const req = requisitions.find(r => r.id.toString() === formData.requisitionId?.toString());
                  if (!req || !req.items || req.items.length === 0) return <p className="text-sm text-text-muted">ไม่พบรายการอะไหล่</p>;
                  return req.items.map((reqItem, idx) => {
                    const part = parts.find(p => p.id === reqItem.partItemId);
                    return (
                      <div key={idx} className="flex justify-between items-center text-sm border-b border-blue-100 dark:border-blue-800/50 last:border-0 pb-2 last:pb-0">
                        <span className="text-text">{part ? `${part.partCode} - ${part.name}` : `รหัสอะไหล่: ${reqItem.partItemId}`}</span>
                        <span className="font-medium text-text">เบิก {reqItem.quantity} ชิ้น</span>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          )}

          <div style={{ padding: "16px", backgroundColor: "var(--color-background)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)", display: "flex", flexDirection: "column", gap: "12px" }}>
            <h3>รายการอะไหล่ที่คืน</h3>
            {retItems.map((item, index) => {
              const selectedReq = requisitions.find(r => r.id.toString() === formData.requisitionId?.toString());
              const availableParts = selectedReq
                ? parts.filter(p => selectedReq.items.some(ri => ri.partItemId === p.id))
                : [];

              const reqItem = selectedReq?.items.find(ri => ri.partItemId.toString() === item.partItemId?.toString());
              const maxQuantity = reqItem ? reqItem.quantity : undefined;

              return (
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
                      options={availableParts.map((p) => ({ value: p.id.toString(), label: `${p.partCode} - ${p.name}` }))}
                      placeholder="ค้นหาหรือเลือกอะไหล่..."
                      disabled={!formData.requisitionId}
                    />
                  </div>
                  <div style={{ width: "100px" }}>
                    <NumericInput
                      placeholder="จำนวน"
                      required
                      error={formErrors[`item_${index}_quantity`]}
                      min="1"
                      max={maxQuantity}
                      allowDecimals={false}
                      value={item.quantity}
                      onChange={(val) => {
                        const newItems = [...retItems];
                        newItems[index].quantity = Number(val);
                        setRetItems(newItems);
                      }}
                      disabled={!formData.requisitionId}
                    />
                  </div>
                  <Button type="button" variant="danger" onClick={() => setRetItems(retItems.filter((_, i) => i !== index))}>X</Button>
                </div>
              );
            })}
            <Button type="button" variant="secondary" onClick={() => setRetItems([...retItems, { partItemId: "", quantity: 1 }])} disabled={!formData.requisitionId}>+ เพิ่มรายการ</Button>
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
