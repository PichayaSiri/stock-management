"use client";

import { useState } from "react";
import useSWR from "swr";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import NumericInput from "@/components/ui/NumericInput";
import Badge from "@/components/ui/Badge";
import FileUpload from "@/components/ui/FileUpload";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ActionButtons from "@/components/ui/ActionButtons";
import { partSchema, PartFormData } from "@/lib/validations/part";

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

interface PaginationMeta {
  totalPages: number;
  stats?: {
    totalParts: number;
    lowStockParts: number;
    totalValue: number;
  };
}

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) throw new Error("An error occurred while fetching the data.");
  return res.json();
});

const currencyFormatter = new Intl.NumberFormat('th-TH', {
  style: 'currency',
  currency: 'THB'
});

export default function PartsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmState, setConfirmState] = useState<{ isOpen: boolean; action: "create" | "edit" | "delete" | null; targetId: number | null }>({ isOpen: false, action: null, targetId: null });

  const [page, setPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<string | null>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc" | null>("desc");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [globalSearch, setGlobalSearch] = useState("");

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

  const { data: responseData, error: fetchError, mutate, isLoading } = useSWR<{ data: PartItem[], meta: PaginationMeta }>(`/api/parts?${params.toString()}`, fetcher, {
    keepPreviousData: true,
  });

  const parts = responseData?.data || [];
  const meta = responseData?.meta || {} as Partial<PaginationMeta>;

  const form = useForm<PartFormData>({
    resolver: zodResolver(partSchema),
    defaultValues: {
      partCode: "",
      name: "",
      description: "",
      unit: "",
      quantity: 0,
      minQuantity: 0,
      price: "0",
      imageUrl: "",
    },
  });

  const onSubmit = form.handleSubmit((data) => {
    setSubmitError("");
    setConfirmState({ isOpen: true, action: editingId ? "edit" : "create", targetId: editingId });
  });

  const executeAction = async () => {
    if (!confirmState.action) return;
    setIsSubmitting(true);
    setSubmitError("");

    try {
      if (confirmState.action === "delete") {
        const res = await fetch(`/api/parts?id=${confirmState.targetId}`, { method: "DELETE" });
        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.message || "ลบรายการอะไหล่ไม่สำเร็จ");
        }
        await mutate();
        setConfirmState({ isOpen: false, action: null, targetId: null });
      } else {
        const url = "/api/parts";
        const method = confirmState.action === "edit" ? "PUT" : "POST";
        const formData = form.getValues();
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

        await mutate();
        setIsModalOpen(false);
        setEditingId(null);
        form.reset();
        setConfirmState({ isOpen: false, action: null, targetId: null });
      }
    } catch (err: unknown) {
      if (confirmState.action === "delete") {
        if (err instanceof Error) alert(err.message);
        setConfirmState({ isOpen: false, action: null, targetId: null });
      } else {
        if (err instanceof Error) setSubmitError(err.message);
        setConfirmState({ isOpen: false, action: null, targetId: null });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<PartItem>[] = [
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
    { header: "หมวดหมู่", key: "category", filterable: true },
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
    {
      header: "ราคา",
      key: "price",
      align: "right",
      sortable: true,
      cell: (item) => currencyFormatter.format(Number(item.price))
    },
    {
      header: "จัดการ",
      key: "actions",
      align: "center",
      cell: (item) => (
        <ActionButtons
          onEdit={() => handleEdit(item)}
          onDelete={() => setConfirmState({ isOpen: true, action: "delete", targetId: item.id })}
        />
      ),
    },
  ];

  const totalParts = meta.stats?.totalParts || 0;
  const lowStockParts = meta.stats?.lowStockParts || 0;
  const totalValue = meta.stats?.totalValue || 0;

  const handleAdd = () => {
    setEditingId(null);
    form.reset({
      partCode: "",
      name: "",
      description: "",
      unit: "",
      quantity: 0,
      minQuantity: 0,
      price: "0",
      imageUrl: "",
    });
    setSubmitError("");
    setIsModalOpen(true);
  };

  const handleEdit = (part: PartItem) => {
    setEditingId(part.id);
    form.reset({
      partCode: part.partCode,
      name: part.name || "",
      description: part.description || "",
      unit: part.unit || "",
      quantity: part.quantity || 0,
      minQuantity: part.minQuantity || 0,
      price: part.price ? part.price.toString() : "0",
      imageUrl: part.imageUrl || "",
    });
    setSubmitError("");
    setIsModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">คลังอะไหล่</h1>
        <Button onClick={handleAdd}>+ เพิ่มอะไหล่</Button>
      </div>

      {fetchError && (
        <div className="bg-danger/10 text-danger p-4 rounded-lg border border-danger/20">
          ไม่สามารถโหลดข้อมูลได้: {fetchError.message}
        </div>
      )}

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
              <h3 className="text-2xl font-bold text-text mt-1">{currencyFormatter.format(totalValue)}</h3>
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
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          {submitError && <div className="text-danger font-medium text-sm">{submitError}</div>}

          <Controller
            control={form.control}
            name="imageUrl"
            render={({ field }) => (
              <FileUpload
                label="รูปภาพอะไหล่ (ไม่บังคับ)"
                onUploadComplete={(url) => field.onChange(url)}
                initialImage={field.value || ""}
              />
            )}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              control={form.control}
              name="partCode"
              render={({ field, fieldState }) => (
                <Input
                  label="รหัสอะไหล่ *"
                  required
                  error={fieldState.error?.message}
                  {...field}
                />
              )}
            />
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Input
                  label="ชื่ออะไหล่ *"
                  required
                  error={fieldState.error?.message}
                  {...field}
                />
              )}
            />
          </div>

          <Controller
            control={form.control}
            name="description"
            render={({ field, fieldState }) => (
              <Input
                label="รายละเอียด"
                error={fieldState.error?.message}
                {...field}
                value={field.value || ""}
              />
            )}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              control={form.control}
              name="unit"
              render={({ field, fieldState }) => (
                <Input
                  label="หน่วย (เช่น ชิ้น, กล่อง) *"
                  required
                  error={fieldState.error?.message}
                  {...field}
                />
              )}
            />
            <Controller
              control={form.control}
              name="price"
              render={({ field, fieldState }) => (
                <NumericInput
                  label="ราคา (฿) *"
                  allowDecimals={true}
                  error={fieldState.error?.message}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              control={form.control}
              name="quantity"
              render={({ field, fieldState }) => (
                <NumericInput
                  label="จำนวน"
                  allowDecimals={false}
                  error={fieldState.error?.message}
                  value={field.value.toString()}
                  onChange={(val) => field.onChange(Number(val))}
                />
              )}
            />
            <Controller
              control={form.control}
              name="minQuantity"
              render={({ field, fieldState }) => (
                <NumericInput
                  label="จำนวนขั้นต่ำ"
                  allowDecimals={false}
                  error={fieldState.error?.message}
                  value={field.value.toString()}
                  onChange={(val) => field.onChange(Number(val))}
                />
              )}
            />
          </div>

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={() => { setIsModalOpen(false); form.reset(); }}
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
