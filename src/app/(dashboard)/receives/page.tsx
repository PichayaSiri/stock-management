"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Combobox from "@/components/ui/Combobox";
import { format } from "date-fns";

export default function ReceivesPage() {
  const [data, setData] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({});
  const [parts, setParts] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [page, setPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<string | null>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | null>("desc");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [globalSearch, setGlobalSearch] = useState("");

  const [formData, setFormData] = useState({
    documentNo: `REC-${Date.now()}`,
    supplierName: "",
    poNumber: "",
    receiverId: "",
    remarks: "",
  });

  const [reqItems, setReqItems] = useState([{ partItemId: "", quantity: 1, unitPrice: 0 }]);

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

      const [recRes, partRes, empRes] = await Promise.all([
        fetch(`/api/receives?${params.toString()}`),
        fetch("/api/parts?all=true"),
        fetch("/api/employees"),
      ]);

      if (recRes.ok) {
        const result = await recRes.json();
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
    if (!formData.receiverId) errors.receiverId = "กรุณากรอกข้อมูล";
    
    let hasValidItem = false;
    reqItems.forEach((item, idx) => {
      if (item.partItemId) {
        if (!item.quantity || item.quantity <= 0) {
          errors[`item_${idx}_quantity`] = "จำนวนไม่ถูกต้อง";
        } else {
          hasValidItem = true;
        }
      }
    });

    if (!hasValidItem && reqItems.length > 0) {
      errors[`item_0_partItemId`] = "กรุณาเลือกอย่างน้อย 1 รายการ";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/receives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          items: reqItems.filter((i) => i.partItemId && i.quantity > 0),
        }),
      });

      if (res.ok) {
        await fetchData();
        setIsModalOpen(false);
        setFormErrors({});
        setFormData({ documentNo: `REC-${Date.now()}`, supplierName: "", poNumber: "", receiverId: "", remarks: "" });
        setReqItems([{ partItemId: "", quantity: 1, unitPrice: 0 }]);
      } else {
        alert("สร้างรายการรับเข้าไม่สำเร็จ");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    { header: "เลขที่เอกสาร", key: "documentNo", sortable: true, filterable: true },
    { 
      header: "วันที่รับเข้า", 
      key: "receiveDate", 
      sortable: true,
      cell: (item) => format(new Date(item.receiveDate), "dd/MM/yyyy HH:mm") 
    },
    { header: "ผู้ผลิต/ซัพพลายเออร์", key: "supplierName", sortable: true, filterable: true },
    { header: "เลขที่ PO", key: "poNumber", sortable: true, filterable: true },
    { 
      header: "ผู้รับ", 
      key: "receiver", 
      cell: (item) => item.receiver ? `${item.receiver.firstName} ${item.receiver.lastName}` : "-" 
    },
    {
      header: "จำนวนรายการ",
      key: "itemsCount",
      align: "right",
      cell: (item) => `${item.items.length} รายการ`
    }
  ];

  const totalReceives = meta.stats?.totalReceives || 0;
  const totalItemsReceived = meta.stats?.totalItemsReceived || 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">รายการรับเข้า</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ เพิ่มรายการรับเข้า</Button>
      </div>

      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">เอกสารรับเข้าทั้งหมด</p>
              <h3 className="text-2xl font-bold text-text mt-1">{totalReceives}</h3>
            </div>
          </div>
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">จำนวนอะไหล่ที่รับเข้า (ชิ้น)</p>
              <h3 className="text-2xl font-bold text-text mt-1">{totalItemsReceived}</h3>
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
              emptyMessage="ไม่พบเอกสารรับเข้า"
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="รับเข้าอะไหล่">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input label="เลขที่เอกสาร *" required error={formErrors.documentNo} value={formData.documentNo} onChange={(e) => setFormData({ ...formData, documentNo: e.target.value })} />
            <Input label="เลขที่ PO" value={formData.poNumber} onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })} />
            <Input label="ผู้ผลิต/ซัพพลายเออร์" value={formData.supplierName} onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })} />
            <Combobox
              label="ผู้รับเข้า *"
              error={formErrors.receiverId}
              value={formData.receiverId?.toString() || ""}
              onChange={(val) => setFormData({ ...formData, receiverId: val.toString() })}
              options={employees.map((e) => ({ value: e.id.toString(), label: `${e.firstName} ${e.lastName}` }))}
              placeholder="เลือกผู้รับเข้า..."
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input label="ผู้จัดจำหน่าย" value={formData.supplierName} onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })} />
            <Input label="เลขที่ใบสั่งซื้อ (PO)" value={formData.poNumber} onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })} />
          </div>

          <div style={{ padding: "16px", backgroundColor: "var(--color-background)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)", display: "flex", flexDirection: "column", gap: "12px" }}>
            <h3>รายการอะไหล่ที่รับเข้า</h3>
            {reqItems.map((item, index) => (
              <div key={index} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ flex: 1 }}>
                  <Combobox
                    value={item.partItemId?.toString() || ""}
                    error={formErrors[`item_${index}_partItemId`]}
                    onChange={(val) => {
                      const newItems = [...reqItems];
                      newItems[index].partItemId = val.toString();
                      setReqItems(newItems);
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
                    const newItems = [...reqItems];
                    newItems[index].quantity = Number(e.target.value);
                    setReqItems(newItems);
                  }}
                  style={{ width: "80px" }}
                />
                <Input
                  type="number"
                  placeholder="ราคา/หน่วย"
                  min="0"
                  step="0.01"
                  value={item.unitPrice}
                  onChange={(e) => {
                    const newItems = [...reqItems];
                    newItems[index].unitPrice = Number(e.target.value);
                    setReqItems(newItems);
                  }}
                  style={{ width: "100px" }}
                />
                <Button type="button" variant="danger" onClick={() => setReqItems(reqItems.filter((_, i) => i !== index))}>X</Button>
              </div>
            ))}
            <Button type="button" variant="secondary" onClick={() => setReqItems([...reqItems, { partItemId: "", quantity: 1, unitPrice: 0 }])}>+ เพิ่มรายการ</Button>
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
