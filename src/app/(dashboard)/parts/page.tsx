"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import NumericInput from "@/components/ui/NumericInput";
import Badge from "@/components/ui/Badge";
import FileUpload from "@/components/ui/FileUpload";
import ConfirmModal from "@/components/ui/ConfirmModal";

interface PartItem {
  id: number;
  partCode: string;
  name: string;
  description: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  price: string;
  imageUrl?: string;
}

export default function PartsPage() {
  const [parts, setParts] = useState<PartItem[]>([]);
  const [meta, setMeta] = useState<any>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmState, setConfirmState] = useState<{ isOpen: boolean; action: "create" | "edit" | "delete" | null; targetId: number | null }>({ isOpen: false, action: null, targetId: null });

  const [page, setPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<string | null>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | null>("desc");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [globalSearch, setGlobalSearch] = useState("");

  const [formData, setFormData] = useState({
    partCode: "",
    name: "",
    description: "",
    unit: "",
    quantity: 0,
    minQuantity: 0,
    price: "0",
    imageUrl: "",
  });

  const fetchParts = async () => {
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

      const res = await fetch(`/api/parts?${params.toString()}`);
      if (res.ok) {
        const result = await res.json();
        setParts(result.data || []);
        setMeta(result.meta || {});
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchParts();
    }, 300);
    return () => clearTimeout(timer);
  }, [page, sortColumn, sortDirection, filters, globalSearch]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: Record<string, string> = {};
    if (!formData.partCode) errors.partCode = "กรุณากรอกรหัสอะไหล่";
    if (!formData.name) errors.name = "กรุณากรอกชื่ออะไหล่";
    if (!formData.unit) errors.unit = "กรุณากรอกหน่วย";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setConfirmState({ isOpen: true, action: editingId ? "edit" : "create", targetId: editingId });
  };

  const executeAction = async () => {
    if (!confirmState.action) return;
    setIsSubmitting(true);
    setError("");

    try {
      if (confirmState.action === "delete") {
        const res = await fetch(`/api/parts?id=${confirmState.targetId}`, { method: "DELETE" });
        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.message || "ลบรายการอะไหล่ไม่สำเร็จ");
        }
        await fetchParts();
        setConfirmState({ isOpen: false, action: null, targetId: null });
      } else {
        const url = "/api/parts";
        const method = confirmState.action === "edit" ? "PUT" : "POST";
        const payload = confirmState.action === "edit" ? { ...formData, id: confirmState.targetId } : formData;

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.message || (confirmState.action === "edit" ? "แก้ไขรายการอะไหล่ไม่สำเร็จ" : "สร้างรายการอะไหล่ไม่สำเร็จ"));
        }

        await fetchParts();
        setIsModalOpen(false);
        setEditingId(null);
        setFormData({
          partCode: "",
          name: "",
          description: "",
          unit: "",
          quantity: 0,
          minQuantity: 0,
          price: "0",
          imageUrl: "",
        });
        setConfirmState({ isOpen: false, action: null, targetId: null });
      }
    } catch (err: any) {
      if (confirmState.action === "delete") {
        alert(err.message);
        setConfirmState({ isOpen: false, action: null, targetId: null });
      } else {
        setError(err.message);
        setConfirmState({ isOpen: false, action: null, targetId: null });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    { 
      header: "รูป", 
      key: "imageUrl", 
      cell: (item) => item.imageUrl ? (
        <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded object-cover" />
      ) : (
        <div className="w-10 h-10 rounded bg-gray-100 flex items-center justify-center text-gray-400">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
        </div>
      )
    },
    { header: "รหัส", key: "partCode", sortable: true, filterable: true },
    { header: "ชื่ออะไหล่", key: "name", sortable: true, filterable: true },
    { header: "หมวดหมู่", key: "category", cell: (item) => item.category?.name, filterable: true },
    {
      header: "จำนวน",
      key: "quantity",
      align: "right",
      sortable: true,
      cell: (item) => {
        const isLowStock = item.quantity <= item.minQuantity;
        return (
          <div className="flex items-center justify-end gap-2">
            <span>{item.quantity} {item.unit}</span>
            {isLowStock && <Badge variant="warning">สินค้าใกล้หมด</Badge>}
          </div>
        );
      },
    },
    { header: "ราคา", key: "price", align: "right", sortable: true, cell: (item) => `฿${item.price}` },
    {
      header: "จัดการ",
      key: "actions",
      align: "center",
      cell: (item) => (
        <div className="flex gap-1 justify-center">
          <button
            onClick={() => handleEdit(item)}
            className="p-1.5 text-gray-500 hover:text-primary hover:bg-primary/10 rounded transition-colors"
            title="แก้ไข"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
          </button>
          <button
            onClick={() => setConfirmState({ isOpen: true, action: "delete", targetId: item.id })}
            className="p-1.5 text-gray-500 hover:text-danger hover:bg-danger/10 rounded transition-colors"
            title="ลบ"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      ),
    },
  ];

  const totalParts = meta.stats?.totalParts || 0;
  const lowStockParts = meta.stats?.lowStockParts || 0;
  const totalValue = meta.stats?.totalValue || 0;

  const handleAdd = () => {
    setEditingId(null);
    setFormErrors({});
    setFormData({
      partCode: "",
      name: "",
      description: "",
      unit: "",
      quantity: 0,
      minQuantity: 0,
      price: "0",
      imageUrl: "",
    });
    setIsModalOpen(true);
  };

  const handleEdit = (part: any) => {
    setEditingId(part.id);
    setFormErrors({});
    setFormData({
      partCode: part.partCode,
      name: part.name || "",
      description: part.description || "",
      unit: part.unit || "",
      quantity: part.quantity || 0,
      minQuantity: part.minQuantity || 0,
      price: part.price ? part.price.toString() : "0",
      imageUrl: part.imageUrl || "",
    });
    setIsModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">คลังอะไหล่</h1>
        <Button onClick={handleAdd}>+ เพิ่มอะไหล่</Button>
      </div>

      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">จำนวนรายการทั้งหมด</p>
              <h3 className="text-2xl font-bold text-text mt-1">{totalParts}</h3>
            </div>
          </div>
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">สินค้าใกล้หมด</p>
              <h3 className="text-2xl font-bold text-text mt-1">{lowStockParts}</h3>
            </div>
          </div>
          <div className="bg-white dark:bg-surface rounded-xl p-5 border border-border shadow-sm flex items-center gap-4 hover:shadow-md transition-shadow">
            <div className="p-3 bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400 rounded-xl">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
            <div>
              <p className="text-sm font-medium text-text-muted">มูลค่ารวม</p>
              <h3 className="text-2xl font-bold text-text mt-1">฿{totalValue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</h3>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-surface rounded-xl shadow-sm border border-border">
        {isLoading && parts.length === 0 ? (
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
              data={parts}
              columns={columns}
              keyExtractor={(item) => item.id}
              emptyMessage="ไม่พบข้อมูลอะไหล่ คลิก 'เพิ่มอะไหล่' เพื่อสร้างรายการ"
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

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingId ? "แก้ไขอะไหล่" : "เพิ่มอะไหล่"}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}

          <FileUpload 
            label="รูปภาพอะไหล่ (ไม่บังคับ)" 
            onUploadComplete={(url) => setFormData({ ...formData, imageUrl: url })} 
            initialImage={formData.imageUrl}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="รหัสอะไหล่ *"
              name="partCode"
              required
              error={formErrors.partCode}
              value={formData.partCode}
              onChange={handleInputChange}
            />
            <Input
              label="ชื่ออะไหล่ *"
              name="name"
              required
              error={formErrors.name}
              value={formData.name}
              onChange={handleInputChange}
            />
          </div>

          <Input
            label="รายละเอียด"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="หน่วย (เช่น ชิ้น, กล่อง) *"
              name="unit"
              required
              error={formErrors.unit}
              value={formData.unit}
              onChange={handleInputChange}
            />
            <NumericInput
              label="ราคา (฿)"
              name="price"
              allowDecimals={true}
              value={formData.price}
              onChange={(val) => setFormData(prev => ({ ...prev, price: val }))}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <NumericInput
              label="จำนวน"
              name="quantity"
              allowDecimals={false}
              value={formData.quantity}
              onChange={(val) => setFormData(prev => ({ ...prev, quantity: Number(val) }))}
            />
            <NumericInput
              label="จำนวนขั้นต่ำ"
              name="minQuantity"
              allowDecimals={false}
              value={formData.minQuantity}
              onChange={(val) => setFormData(prev => ({ ...prev, minQuantity: Number(val) }))}
            />
          </div>

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={() => { setIsModalOpen(false); setFormErrors({}); }}
            >
              ยกเลิก
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              บันทึกอะไหล่
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState({ isOpen: false, action: null, targetId: null })}
        onConfirm={executeAction}
        title={confirmState.action === "delete" ? "ยืนยันการลบ" : "ยืนยันการบันทึก"}
        message={confirmState.action === "delete" ? "คุณแน่ใจหรือไม่ว่าต้องการลบอะไหล่ชิ้นนี้? การกระทำนี้ไม่สามารถย้อนกลับได้" : "คุณตรวจสอบข้อมูลครบถ้วนแล้วและต้องการบันทึกข้อมูลใช่หรือไม่?"}
        isDestructive={confirmState.action === "delete"}
        isLoading={isSubmitting}
      />
    </div>
  );
}
