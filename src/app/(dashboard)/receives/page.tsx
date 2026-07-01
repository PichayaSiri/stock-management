"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import NumericInput from "@/components/ui/NumericInput";
import Combobox from "@/components/ui/Combobox";
import { format } from "date-fns";

export default function ReceivesPage() {
  interface ReceiveData {
    id: number;
    documentNo: string;
    receiveDate: string | Date;
    supplierName: string | null;
    poNumber: string | null;
    receiver: { firstName: string; lastName: string } | null;
    items: { id: number }[];
  }

  interface PaginationMeta {
    totalPages: number;
    stats?: {
      totalReceives: number;
      totalItemsReceived: number;
    };
  }

  const [data, setData] = useState<ReceiveData[]>([]);
  const [meta, setMeta] = useState<Partial<PaginationMeta>>({});
  const [parts, setParts] = useState<{ id: number; partCode: string; name: string; price: string }[]>([]);
  const [employees, setEmployees] = useState<{ id: number; firstName: string; lastName: string }[]>([]);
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

  interface ReqItem {
    isNew: boolean;
    partItemId: string;
    partCode: string;
    name: string;
    unit: string;
    quantity: number;
    unitPrice: number;
  }
  const [reqItems, setReqItems] = useState<ReqItem[]>([{ isNew: false, partItemId: "", partCode: "", name: "", unit: "ชิ้น", quantity: 1, unitPrice: 0 }]);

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
      if (item.isNew) {
        if (!item.partCode) errors[`item_${idx}_partCode`] = "กรุณากรอกรหัส";
        if (!item.name) errors[`item_${idx}_name`] = "กรุณากรอกชื่อ";
        if (!item.unit) errors[`item_${idx}_unit`] = "กรุณากรอกหน่วย";
        if (!item.quantity || item.quantity <= 0) errors[`item_${idx}_quantity`] = "จำนวนไม่ถูกต้อง";
        if (!errors[`item_${idx}_partCode`] && !errors[`item_${idx}_name`]) hasValidItem = true;
      } else if (item.partItemId) {
        if (!item.quantity || item.quantity <= 0) {
          errors[`item_${idx}_quantity`] = "จำนวนไม่ถูกต้อง";
        } else {
          hasValidItem = true;
        }
      }
    });

    if (!hasValidItem && reqItems.length > 0) {
      errors[`item_0_partItemId`] = "กรุณาเลือกหรือสร้างอย่างน้อย 1 รายการ";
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
          items: reqItems.filter((i) => (i.isNew && i.partCode && i.name) || (!i.isNew && i.partItemId && i.quantity > 0)),
        }),
      });

      if (res.ok) {
        await fetchData();
        setIsModalOpen(false);
        setFormErrors({});
        setFormData({ documentNo: `REC-${Date.now()}`, supplierName: "", poNumber: "", receiverId: "", remarks: "" });
        setReqItems([{ isNew: false, partItemId: "", partCode: "", name: "", unit: "ชิ้น", quantity: 1, unitPrice: 0 }]);
      } else {
        alert("สร้างรายการรับเข้าไม่สำเร็จ");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<ReceiveData>[] = [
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="รับเข้าอะไหล่" size="lg">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col md:grid md:grid-cols-2 gap-4">
            <Input label="เลขที่เอกสาร *" required error={formErrors.documentNo} value={formData.documentNo} onChange={(e) => setFormData({ ...formData, documentNo: e.target.value })} />
            <Input label="เลขที่ใบสั่งซื้อ (PO)" value={formData.poNumber} onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })} />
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

          <div className="flex flex-col gap-3 mt-2 border border-border rounded-lg p-4 bg-gray-50/30">
            <h3 className="font-semibold text-text">รายการอะไหล่ที่รับเข้า</h3>
            {reqItems.map((item, index) => (
              <div key={index} className="flex flex-col gap-3 pb-4 border-b border-border last:border-0 last:pb-0">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-text-muted">รายการที่ {index + 1}</span>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        const newItems = [...reqItems];
                        newItems[index].isNew = !newItems[index].isNew;
                        setReqItems(newItems);
                      }}
                      className="text-sm text-primary hover:underline font-medium"
                    >
                      {item.isNew ? "กลับไปเลือกอะไหล่ที่มีอยู่" : "+ สร้างอะไหล่ใหม่"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReqItems(reqItems.filter((_, i) => i !== index))}
                      className="text-danger hover:text-danger/80"
                      title="ลบรายการ"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-6 gap-3 items-start">
                  {item.isNew ? (
                    <>
                      <div className={`col-span-2 md:col-span-2 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                        <Input
                          label={index === 0 ? "รหัสสินค้า *" : undefined}
                          placeholder={index !== 0 ? "รหัสสินค้า" : undefined}
                          value={item.partCode}
                          error={formErrors[`item_${index}_partCode`]}
                          onChange={(e) => {
                            const newItems = [...reqItems];
                            newItems[index].partCode = e.target.value;
                            setReqItems(newItems);
                          }}
                        />
                      </div>
                      <div className={`col-span-2 md:col-span-2 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                        <Input
                          label={index === 0 ? "ชื่อสินค้า *" : undefined}
                          placeholder={index !== 0 ? "ชื่อสินค้า" : undefined}
                          value={item.name}
                          error={formErrors[`item_${index}_name`]}
                          onChange={(e) => {
                            const newItems = [...reqItems];
                            newItems[index].name = e.target.value;
                            setReqItems(newItems);
                          }}
                        />
                      </div>
                      <div className={`col-span-2 md:col-span-2 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                        <Input
                          label={index === 0 ? "หน่วย (เช่น ชิ้น) *" : undefined}
                          placeholder={index !== 0 ? "หน่วย" : undefined}
                          value={item.unit}
                          error={formErrors[`item_${index}_unit`]}
                          onChange={(e) => {
                            const newItems = [...reqItems];
                            newItems[index].unit = e.target.value;
                            setReqItems(newItems);
                          }}
                        />
                      </div>
                    </>
                  ) : (
                    <div className={`col-span-2 md:col-span-4 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                      <Combobox
                        label={index === 0 ? "ชื่อสินค้า/อะไหล่ *" : undefined}
                        value={item.partItemId?.toString() || ""}
                        error={formErrors[`item_${index}_partItemId`]}
                        onChange={(val) => {
                          const newItems = [...reqItems];
                          newItems[index].partItemId = val.toString();

                          // ดึงราคาเก่ามาแสดงเป็นค่าเริ่มต้น
                          const selectedPart = parts.find((p) => p.id.toString() === val.toString());
                          if (selectedPart) {
                            newItems[index].unitPrice = Number(selectedPart.price) || 0;
                          }

                          setReqItems(newItems);
                        }}
                        options={parts.map((p) => ({ value: p.id.toString(), label: `${p.partCode} - ${p.name}` }))}
                        placeholder="ค้นหาหรือเลือกอะไหล่..."
                      />
                    </div>
                  )}

                  <div className={`col-span-1 md:col-span-1 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                    <NumericInput
                      label={index === 0 ? "จำนวน *" : undefined}
                      placeholder={index !== 0 ? "จำนวน" : undefined}
                      required
                      error={formErrors[`item_${index}_quantity`]}
                      min="1"
                      allowDecimals={false}
                      value={item.quantity}
                      onChange={(val) => {
                        const newItems = [...reqItems];
                        newItems[index].quantity = Number(val);
                        setReqItems(newItems);
                      }}
                    />
                  </div>
                  <div className={`col-span-1 md:col-span-1 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                    <NumericInput
                      label={index === 0 ? "ราคา/หน่วย *" : undefined}
                      placeholder={index !== 0 ? "ราคา/หน่วย" : undefined}
                      min="0"
                      allowDecimals={true}
                      value={item.unitPrice}
                      onChange={(val) => {
                        const newItems = [...reqItems];
                        newItems[index].unitPrice = Number(val);
                        setReqItems(newItems);
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
            <Button type="button" variant="secondary" onClick={() => setReqItems([...reqItems, { isNew: false, partItemId: "", partCode: "", name: "", unit: "ชิ้น", quantity: 1, unitPrice: 0 }])} className="self-start">
              + เพิ่มรายการ
            </Button>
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
