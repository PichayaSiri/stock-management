"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import NumericInput from "@/components/ui/NumericInput";
import Combobox from "@/components/ui/Combobox";
import Badge from "@/components/ui/Badge";
import ActionButtons from "@/components/ui/ActionButtons";
import { format } from "date-fns";

export default function RequisitionsPage() {
  interface ReturnTransaction {
    id: number;
    documentNo: string;
    returnDate: string | Date;
    items: { partItemId: number; quantity: number; partItem: { name: string, partCode: string } }[];
  }

  interface RequisitionData {
    id: number;
    documentNo: string;
    requisitionDate: string | Date;
    status: "pending" | "approved" | "rejected";
    vehicleId: number | null;
    requesterId: number;
    remarks: string | null;
    vehicle: { licensePlate: string } | null;
    requester: { firstName: string; lastName: string } | null;
    items: { partItemId: number; quantity: number; partItem?: { name: string, partCode: string, price: string } }[];
    returns?: ReturnTransaction[];
  }

  interface PaginationMeta {
    totalPages: number;
    stats?: {
      totalRequisitions: number;
      pendingRequisitions: number;
    };
  }

  const [data, setData] = useState<RequisitionData[]>([]);
  const [meta, setMeta] = useState<Partial<PaginationMeta>>({});
  const [parts, setParts] = useState<{ id: number; partCode: string; name: string; price: string; quantity: number }[]>([]);
  const [vehicles, setVehicles] = useState<{ id: number; licensePlate: string }[]>([]);
  const [employees, setEmployees] = useState<{ id: number; firstName: string; lastName: string }[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewData, setViewData] = useState<RequisitionData | null>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);

  const [page, setPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<string | null>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | null>("desc");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [globalSearch, setGlobalSearch] = useState("");

  const [formData, setFormData] = useState({
    documentNo: `REQ-${Date.now()}`,
    vehicleId: "",
    requesterId: "",
    remarks: "",
    status: "pending" as "pending" | "approved" | "rejected",
  });

  const [reqItems, setReqItems] = useState([{ partItemId: "", quantity: 1 }]);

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

      const [reqRes, partRes, vehRes, empRes] = await Promise.all([
        fetch(`/api/requisitions?${params.toString()}`),
        fetch("/api/parts?all=true"),
        fetch("/api/vehicles"),
        fetch("/api/employees"),
      ]);

      if (reqRes.ok) {
        const result = await reqRes.json();
        setData(result.data || []);
        setMeta(result.meta || {});
      }

      if (partRes.ok) {
        const partResult = await partRes.json();
        setParts(partResult.data || []);
      }
      if (vehRes.ok) setVehicles(await vehRes.json());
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

  const handleEdit = (item: RequisitionData) => {
    setEditingId(item.id);
    setFormData({
      documentNo: item.documentNo,
      vehicleId: item.vehicleId ? item.vehicleId.toString() : "",
      requesterId: item.requesterId ? item.requesterId.toString() : "",
      remarks: item.remarks || "",
      status: item.status,
    });
    if (item.items && item.items.length > 0) {
      setReqItems(item.items.map((i) => ({
        partItemId: i.partItemId ? i.partItemId.toString() : "",
        quantity: i.quantity || 1
      })));
    } else {
      setReqItems([{ partItemId: "", quantity: 1 }]);
    }
    setFormErrors({});
    setError(null);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("คุณแน่ใจหรือไม่ว่าต้องการลบรายการเบิกนี้?")) return;
    try {
      const res = await fetch(`/api/requisitions/${id}`, { method: "DELETE" });
      if (res.ok) {
        await fetchData();
      } else {
        alert("ลบรายการเบิกไม่สำเร็จ");
      }
    } catch (err) {
      console.error(err);
      alert("เกิดข้อผิดพลาด");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: Record<string, string> = {};
    if (!formData.documentNo) errors.documentNo = "กรุณากรอกข้อมูล";
    if (!formData.requesterId) errors.requesterId = "กรุณากรอกข้อมูล";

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
    setError(null);

    try {
      const url = editingId ? `/api/requisitions/${editingId}` : "/api/requisitions";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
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
        setEditingId(null);
        setFormData({
          documentNo: `REQ-${Date.now()}`,
          vehicleId: "",
          requesterId: "",
          remarks: "",
          status: "pending",
        });
        setReqItems([{ partItemId: "", quantity: 1 }]);
      } else {
        const errorData = await res.json().catch(() => null);
        setError(errorData?.message || (editingId ? "แก้ไขรายการเบิกไม่สำเร็จ" : "สร้างรายการเบิกไม่สำเร็จ"));
      }
    } catch (err) {
      console.error(err);
      setError("เกิดข้อผิดพลาดที่ไม่คาดคิด");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<RequisitionData>[] = [
    { header: "เลขที่เอกสาร", key: "documentNo", sortable: true, filterable: true },
    {
      header: "วันที่",
      key: "requisitionDate",
      sortable: true,
      cell: (item) => format(new Date(item.requisitionDate), "dd/MM/yyyy HH:mm")
    },
    {
      header: "รถที่เบิกใช้",
      key: "vehicle",
      cell: (item) => item.vehicle ? `${item.vehicle.licensePlate}` : "-"
    },
    {
      header: "ผู้เบิก",
      key: "requester",
      cell: (item) => item.requester ? `${item.requester.firstName} ${item.requester.lastName}` : "-"
    },
    {
      header: "สถานะ",
      key: "status",
      align: "center",
      sortable: true,
      filterable: true,
      cell: (item) => {
        if (item.status === "approved") return <Badge variant="success">อนุมัติแล้ว</Badge>;
        if (item.status === "rejected") return <Badge variant="danger">ไม่อนุมัติ</Badge>;
        return <Badge variant="warning">รออนุมัติ</Badge>;
      }
    },
    {
      header: "จัดการ",
      key: "actions",
      align: "center",
      cell: (item) => (
        <ActionButtons
          onView={() => {
            setViewData(item);
            setIsViewModalOpen(true);
          }}
          onEdit={() => handleEdit(item)}
          onDelete={() => handleDelete(item.id)}
        />
      )
    }
  ];

  const totalRequisitions = meta.stats?.totalRequisitions || 0;
  const pendingRequisitions = meta.stats?.pendingRequisitions || 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">รายการเบิกอะไหล่</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ สร้างรายการเบิก</Button>
      </div>

      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">รายการเบิกทั้งหมด</p>
              <h3 className="text-2xl font-bold text-text mt-1">{totalRequisitions}</h3>
            </div>
          </div>
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">รอดำเนินการ</p>
              <h3 className="text-2xl font-bold text-text mt-1">{pendingRequisitions}</h3>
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
              emptyMessage="ไม่พบเอกสารเบิกอะไหล่"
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

      <Modal isOpen={isModalOpen} onClose={() => {
        setIsModalOpen(false);
        setEditingId(null);
        setFormData({
          documentNo: `REQ-${Date.now()}`,
          vehicleId: "",
          requesterId: "",
          remarks: "",
          status: "pending",
        });
        setReqItems([{ partItemId: "", quantity: 1 }]);
        setFormErrors({});
      }} title={editingId ? "แก้ไขรายการเบิก" : "สร้างรายการเบิก"} size="xl">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          <div className="flex flex-col md:grid md:grid-cols-2 gap-4">
            <Input
              label="เลขที่เอกสาร *"
              required
              error={formErrors.documentNo}
              value={formData.documentNo}
              onChange={(e) => setFormData({ ...formData, documentNo: e.target.value })}
            />
            <Combobox
              label="ผู้เบิก *"
              error={formErrors.requesterId}
              value={formData.requesterId?.toString() || ""}
              onChange={(val) => setFormData({ ...formData, requesterId: val.toString() })}
              options={employees.map((e) => ({ value: e.id.toString(), label: `${e.firstName} ${e.lastName}` }))}
              placeholder="เลือกผู้เบิก..."
            />
          </div>

          <div className="flex flex-col md:grid md:grid-cols-2 gap-4">
            <Combobox
              label="รถที่นำไปใช้"
              value={formData.vehicleId?.toString() || ""}
              onChange={(val) => setFormData({ ...formData, vehicleId: val.toString() })}
              options={vehicles.map((v) => ({ value: v.id.toString(), label: v.licensePlate }))}
              placeholder="เลือกรถที่นำไปใช้..."
            />
            {editingId && (
              <Combobox
                label="สถานะ *"
                value={formData.status}
                onChange={(val) => setFormData({ ...formData, status: val.toString() as any })}
                options={[
                  { value: "pending", label: "รออนุมัติ" },
                  { value: "approved", label: "อนุมัติแล้ว" },
                  { value: "rejected", label: "ไม่อนุมัติ" }
                ]}
                placeholder="เลือกสถานะ..."
              />
            )}
          </div>

          <div className="flex flex-col gap-3 mt-2 border border-border rounded-lg p-4 bg-gray-50/30">
            <h3 className="font-semibold text-text">รายการอะไหล่ที่เบิก</h3>
            {reqItems.map((item, index) => {
              const selectedPart = parts.find((p) => p.id.toString() === item.partItemId?.toString());
              const unitPrice = selectedPart ? Number(selectedPart.price) || 0 : 0;
              const totalPrice = (item.quantity || 0) * unitPrice;

              return (
                <div key={index} className="grid grid-cols-3 md:grid-cols-7 gap-3 items-end pb-4 border-b border-border last:border-0 last:pb-0">
                  <div className={`col-span-3 md:col-span-3 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                    <Combobox
                      label="ชื่อสินค้า/อะไหล่"
                      value={item.partItemId?.toString() || ""}
                      error={formErrors[`item_${index}_partItemId`]}
                      onChange={(val) => {
                        const newItems = [...reqItems];
                        newItems[index].partItemId = val.toString();
                        setReqItems(newItems);
                      }}
                      options={parts.map((p) => ({ value: p.id.toString(), label: `${p.partCode} - ${p.name} (Stock: ${p.quantity})` }))}
                      placeholder="ค้นหาหรือเลือกอะไหล่..."
                    />
                  </div>
                  <div className={`col-span-1 md:col-span-1 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                    <NumericInput
                      label="จำนวน"
                      placeholder="จำนวน"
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
                  <div className={`col-span-2 md:col-span-1 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                    <NumericInput
                      label="ราคา/ชิ้น"
                      placeholder="ราคา"
                      value={unitPrice.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                      disabled
                      className="bg-gray-50 text-gray-500"
                    />
                  </div>
                  <div className={`col-span-3 md:col-span-2 flex gap-2 items-end ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                    <div className="flex-1">
                      <NumericInput
                        label="ราคารวม"
                        placeholder="รวม"
                        value={totalPrice.toLocaleString("th-TH", { minimumFractionDigits: 2 })}
                        disabled
                        className="bg-gray-50 font-medium text-primary"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => setReqItems(reqItems.filter((_, i) => i !== index))}
                      className="h-[38px] px-3"
                      title="ลบรายการ"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </Button>
                  </div>
                </div>
              );
            })}
            <Button type="button" variant="secondary" onClick={() => setReqItems([...reqItems, { partItemId: "", quantity: 1 }])} className="self-start">
              + เพิ่มรายการ
            </Button>
          </div>

          <Input
            label="หมายเหตุ"
            value={formData.remarks}
            onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
          />

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => {
              setIsModalOpen(false);
              setEditingId(null);
              setFormData({
                documentNo: `REQ-${Date.now()}`,
                vehicleId: "",
                requesterId: "",
                remarks: "",
                status: "pending",
              });
              setReqItems([{ partItemId: "", quantity: 1 }]);
              setFormErrors({});
            }}>ยกเลิก</Button>
            <Button type="submit" isLoading={isSubmitting}>บันทึก</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={isViewModalOpen} onClose={() => { setIsViewModalOpen(false); setViewData(null); }} title="รายละเอียดการเบิกอะไหล่" size="xl">
        {viewData && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg">
              <div>
                <p className="text-sm text-text-muted">เลขที่เอกสาร</p>
                <p className="font-medium text-text">{viewData.documentNo}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted">วันที่เบิก</p>
                <p className="font-medium text-text">{format(new Date(viewData.requisitionDate), "dd/MM/yyyy HH:mm")}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted">สถานะ</p>
                <div>
                  {viewData.status === "approved" && <Badge variant="success">อนุมัติแล้ว</Badge>}
                  {viewData.status === "rejected" && <Badge variant="danger">ไม่อนุมัติ</Badge>}
                  {viewData.status === "pending" && <Badge variant="warning">รออนุมัติ</Badge>}
                </div>
              </div>
              <div>
                <p className="text-sm text-text-muted">ผู้เบิก</p>
                <p className="font-medium text-text">{viewData.requester ? `${viewData.requester.firstName} ${viewData.requester.lastName}` : "-"}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted">รถที่เบิกใช้</p>
                <p className="font-medium text-text">{viewData.vehicle ? viewData.vehicle.licensePlate : "-"}</p>
              </div>
              <div className="col-span-2 md:col-span-3">
                <p className="text-sm text-text-muted">หมายเหตุ</p>
                <p className="font-medium text-text">{viewData.remarks || "-"}</p>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-text mb-3 border-b border-border pb-2">รายการอะไหล่</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-text-muted uppercase bg-gray-50 dark:bg-gray-800/50">
                    <tr>
                      <th className="px-4 py-3 rounded-tl-lg">รหัสอะไหล่</th>
                      <th className="px-4 py-3">ชื่ออะไหล่</th>
                      <th className="px-4 py-3 text-right">จำนวน</th>
                      <th className="px-4 py-3 text-right">ราคา/หน่วย</th>
                      <th className="px-4 py-3 text-right rounded-tr-lg">รวม</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewData.items.map((item, idx) => {
                      const partPrice = item.partItem ? Number(item.partItem.price) : 0;
                      return (
                        <tr key={idx} className="border-b border-border last:border-0">
                          <td className="px-4 py-3 font-medium">{item.partItem?.partCode || "-"}</td>
                          <td className="px-4 py-3">{item.partItem?.name || "-"}</td>
                          <td className="px-4 py-3 text-right">{item.quantity}</td>
                          <td className="px-4 py-3 text-right">฿{partPrice.toLocaleString("th-TH", { minimumFractionDigits: 2 })}</td>
                          <td className="px-4 py-3 text-right font-medium">฿{(item.quantity * partPrice).toLocaleString("th-TH", { minimumFractionDigits: 2 })}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {viewData.returns && viewData.returns.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-text mb-3 border-b border-border pb-2">ประวัติการคืนอะไหล่</h3>
                <div className="flex flex-col gap-4">
                  {viewData.returns.map((ret, idx) => (
                    <div key={idx} className="bg-white dark:bg-surface border border-border rounded-lg p-4 shadow-sm">
                      <div className="flex justify-between items-center mb-3">
                        <div>
                          <p className="font-semibold text-primary">{ret.documentNo}</p>
                          <p className="text-xs text-text-muted">{format(new Date(ret.returnDate), "dd/MM/yyyy HH:mm")}</p>
                        </div>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-800/50 rounded p-3">
                        <table className="w-full text-sm">
                          <tbody>
                            {ret.items.map((retItem, riIdx) => (
                              <tr key={riIdx} className="border-b border-border/50 last:border-0">
                                <td className="py-1.5 text-text-muted w-1/2">{retItem.partItem?.name || `Part ID: ${retItem.partItemId}`}</td>
                                <td className="py-1.5 text-right font-medium">คืน {retItem.quantity} ชิ้น</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            <div className="mt-4 flex justify-end">
              <Button type="button" variant="secondary" onClick={() => { setIsViewModalOpen(false); setViewData(null); }}>ปิด</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
