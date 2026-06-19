"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Combobox from "@/components/ui/Combobox";
import Badge from "@/components/ui/Badge";
import { format } from "date-fns";

export default function RequisitionsPage() {
  const [data, setData] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>({});
  const [parts, setParts] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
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
    documentNo: `REQ-${Date.now()}`,
    vehicleId: "",
    requesterId: "",
    remarks: "",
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
      const res = await fetch("/api/requisitions", {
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
        setFormData({
          documentNo: `REQ-${Date.now()}`,
          vehicleId: "",
          requesterId: "",
          remarks: "",
        });
        setReqItems([{ partItemId: "", quantity: 1 }]);
      } else {
        setError("สร้างรายการเบิกไม่สำเร็จ");
      }
    } catch (err) {
      console.error(err);
      setError("เกิดข้อผิดพลาดที่ไม่คาดคิด");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="สร้างรายการเบิก" size="lg">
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

          <Combobox
            label="รถที่นำไปใช้"
            value={formData.vehicleId?.toString() || ""}
            onChange={(val) => setFormData({ ...formData, vehicleId: val.toString() })}
            options={vehicles.map((v) => ({ value: v.id.toString(), label: v.licensePlate }))}
            placeholder="เลือกรถที่นำไปใช้..."
          />

          <div className="flex flex-col gap-3 mt-2 border border-border rounded-lg p-4 bg-gray-50/30">
            <h3>รายการอะไหล่ที่เบิก</h3>
            {reqItems.map((item, index) => (
              <div key={index} className="flex flex-col md:flex-row gap-3 items-end">
                <div className="w-full">
                  <Combobox
                    value={item.partItemId?.toString() || ""}
                    error={formErrors[`item_${index}_partItemId`]}
                    onChange={(val) => {
                      const newItems = [...reqItems];
                      newItems[index].partItemId = val.toString();
                      setReqItems(newItems);
                    }}
                    options={parts.map((p) => ({ value: p.id.toString(), label: `${p.partCode} - ${p.name} (Stock: ${p.quantity})` }))}
                    placeholder="ค้นหาหรือเลือกอะไหล่..."
                    className="flex-1 w-full"
                  />
                </div>
                <div className="w-[30%]">
                  <Input
                    type="number"
                    required
                    error={formErrors[`item_${index}_quantity`]}
                    min="1"
                    value={item.quantity}
                    onChange={(e) => {
                      const newItems = [...reqItems];
                      newItems[index].quantity = Number(e.target.value);
                      setReqItems(newItems);
                    }}
                  />
                </ div>
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => setReqItems(reqItems.filter((_, i) => i !== index))}
                >
                  X
                </Button>
              </div>
            ))}
            <Button type="button" variant="secondary" onClick={() => setReqItems([...reqItems, { partItemId: "", quantity: 1 }])}>
              + เพิ่มรายการ
            </Button>
          </div>

          <Input
            label="หมายเหตุ"
            value={formData.remarks}
            onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
          />

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => { setIsModalOpen(false); setFormErrors({}); }}>ยกเลิก</Button>
            <Button type="submit" isLoading={isSubmitting}>บันทึก</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
