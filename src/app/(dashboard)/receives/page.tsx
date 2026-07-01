"use client";

import { useState } from "react";
import useSWR from "swr";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import NumericInput from "@/components/ui/NumericInput";
import Combobox from "@/components/ui/Combobox";
import ActionButtons from "@/components/ui/ActionButtons";
import { receiveSchema, ReceiveFormData } from "@/lib/validations/receive";

interface ReceiveData {
  id: number;
  documentNo: string;
  receiveDate: string | Date;
  supplierName: string | null;
  poNumber: string | null;
  remarks: string | null;
  receiver: { firstName: string; lastName: string } | null;
  items: {
    id: number;
    quantity: number;
    unitPrice: string | null;
    partItem: {
      partCode: string;
      name: string;
      unit: string;
    };
  }[];
}

interface PaginationMeta {
  totalPages: number;
  stats?: {
    totalReceives: number;
    totalItemsReceived: number;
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

export default function ReceivesPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedReceive, setSelectedReceive] = useState<ReceiveData | null>(null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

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

  const { data: responseData, error: fetchError, mutate, isLoading } = useSWR<{ data: ReceiveData[], meta: PaginationMeta }>(`/api/receives?${params.toString()}`, fetcher, { keepPreviousData: true });
  const { data: partsData } = useSWR<{ data: { id: number; partCode: string; name: string; price: string }[] }>("/api/parts?all=true", fetcher);
  const { data: employeesData } = useSWR<{ id: number; firstName: string; lastName: string }[]>("/api/employees", fetcher);

  const data = responseData?.data || [];
  const meta = responseData?.meta || {} as Partial<PaginationMeta>;
  const parts = partsData?.data || [];
  const employees = employeesData || [];

  const form = useForm<ReceiveFormData>({
    resolver: zodResolver(receiveSchema),
    defaultValues: {
      documentNo: `REC-${Date.now()}`,
      supplierName: "",
      poNumber: "",
      receiverId: "",
      remarks: "",
      items: [{ isNew: false, partItemId: "", partCode: "", name: "", unit: "ชิ้น", quantity: 1, unitPrice: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const onSubmit = form.handleSubmit(async (formData) => {
    setIsSubmitting(true);
    setSubmitError("");

    try {
      const res = await fetch("/api/receives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "สร้างรายการรับเข้าไม่สำเร็จ");
      }

      await mutate();
      setIsModalOpen(false);
      form.reset({
        documentNo: `REC-${Date.now()}`,
        supplierName: "",
        poNumber: "",
        receiverId: "",
        remarks: "",
        items: [{ isNew: false, partItemId: "", partCode: "", name: "", unit: "ชิ้น", quantity: 1, unitPrice: 0 }],
      });
    } catch (err: unknown) {
      if (err instanceof Error) setSubmitError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  });

  const openViewModal = (receive: ReceiveData) => {
    setSelectedReceive(receive);
    setIsViewModalOpen(true);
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
    },
    {
      header: "จัดการ",
      key: "actions",
      align: "center",
      cell: (item) => (
        <ActionButtons 
          onView={() => openViewModal(item)}
        />
      ),
    },
  ];

  const totalReceives = meta.stats?.totalReceives || 0;
  const totalItemsReceived = meta.stats?.totalItemsReceived || 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">รายการรับเข้า</h1>
        <Button onClick={() => {
          form.reset({
            documentNo: `REC-${Date.now()}`,
            supplierName: "",
            poNumber: "",
            receiverId: "",
            remarks: "",
            items: [{ isNew: false, partItemId: "", partCode: "", name: "", unit: "ชิ้น", quantity: 1, unitPrice: 0 }],
          });
          setSubmitError("");
          setIsModalOpen(true);
        }}>+ เพิ่มรายการรับเข้า</Button>
      </div>

      {fetchError && (
        <div className="bg-danger/10 text-danger p-4 rounded-lg border border-danger/20">
          ไม่สามารถโหลดข้อมูลได้: {fetchError.message}
        </div>
      )}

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
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          {submitError && <div className="text-danger font-medium text-sm">{submitError}</div>}
          
          <div className="flex flex-col md:grid md:grid-cols-2 gap-4">
            <Controller
              control={form.control}
              name="documentNo"
              render={({ field, fieldState }) => (
                <Input label="เลขที่เอกสาร *" required error={fieldState.error?.message} {...field} />
              )}
            />
            <Controller
              control={form.control}
              name="poNumber"
              render={({ field, fieldState }) => (
                <Input label="เลขที่ใบสั่งซื้อ (PO)" error={fieldState.error?.message} {...field} value={field.value || ""} />
              )}
            />
            <Controller
              control={form.control}
              name="supplierName"
              render={({ field, fieldState }) => (
                <Input label="ผู้ผลิต/ซัพพลายเออร์" error={fieldState.error?.message} {...field} value={field.value || ""} />
              )}
            />
            <Controller
              control={form.control}
              name="receiverId"
              render={({ field, fieldState }) => (
                <Combobox
                  label="ผู้รับเข้า *"
                  error={fieldState.error?.message}
                  value={field.value}
                  onChange={field.onChange}
                  options={employees.map((e) => ({ value: e.id.toString(), label: `${e.firstName} ${e.lastName}` }))}
                  placeholder="เลือกผู้รับเข้า..."
                />
              )}
            />
          </div>

          <div className="flex flex-col gap-3 mt-2 border border-border rounded-lg p-4 bg-gray-50/30 dark:bg-surface-light">
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold text-text">รายการอะไหล่ที่รับเข้า</h3>
              {form.formState.errors.items?.root && (
                <span className="text-xs text-danger font-medium">{form.formState.errors.items.root.message}</span>
              )}
            </div>
            
            {fields.map((field, index) => {
              const isNew = form.watch(`items.${index}.isNew`);
              return (
                <div key={field.id} className="flex flex-col gap-3 pb-4 border-b border-border last:border-0 last:pb-0">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-text-muted">รายการที่ {index + 1}</span>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          form.setValue(`items.${index}.isNew`, !isNew);
                          // Clear related fields to avoid validation errors
                          form.setValue(`items.${index}.partItemId`, "");
                          form.setValue(`items.${index}.partCode`, "");
                          form.setValue(`items.${index}.name`, "");
                          form.clearErrors(`items.${index}`);
                        }}
                        className="text-sm text-primary hover:underline font-medium"
                      >
                        {isNew ? "กลับไปเลือกอะไหล่ที่มีอยู่" : "+ สร้างอะไหล่ใหม่"}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(index)}
                        className="text-danger hover:text-danger/80"
                        title="ลบรายการ"
                      >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-6 gap-3 items-start">
                    {isNew ? (
                      <>
                        <div className={`col-span-2 md:col-span-2 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                          <Controller
                            control={form.control}
                            name={`items.${index}.partCode`}
                            render={({ field: inputField, fieldState }) => (
                              <Input
                                label={index === 0 ? "รหัสสินค้า *" : undefined}
                                placeholder={index !== 0 ? "รหัสสินค้า" : undefined}
                                error={fieldState.error?.message}
                                {...inputField}
                                value={inputField.value || ""}
                              />
                            )}
                          />
                        </div>
                        <div className={`col-span-2 md:col-span-2 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                          <Controller
                            control={form.control}
                            name={`items.${index}.name`}
                            render={({ field: inputField, fieldState }) => (
                              <Input
                                label={index === 0 ? "ชื่อสินค้า *" : undefined}
                                placeholder={index !== 0 ? "ชื่อสินค้า" : undefined}
                                error={fieldState.error?.message}
                                {...inputField}
                                value={inputField.value || ""}
                              />
                            )}
                          />
                        </div>
                        <div className={`col-span-2 md:col-span-2 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                          <Controller
                            control={form.control}
                            name={`items.${index}.unit`}
                            render={({ field: inputField, fieldState }) => (
                              <Input
                                label={index === 0 ? "หน่วย (เช่น ชิ้น) *" : undefined}
                                placeholder={index !== 0 ? "หน่วย" : undefined}
                                error={fieldState.error?.message}
                                {...inputField}
                                value={inputField.value || ""}
                              />
                            )}
                          />
                        </div>
                      </>
                    ) : (
                      <div className={`col-span-2 md:col-span-4 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                        <Controller
                          control={form.control}
                          name={`items.${index}.partItemId`}
                          render={({ field: inputField, fieldState }) => (
                            <Combobox
                              label={index === 0 ? "ชื่อสินค้า/อะไหล่ *" : undefined}
                              error={fieldState.error?.message}
                              value={inputField.value || ""}
                              onChange={(val) => {
                                inputField.onChange(val.toString());
                                const selectedPart = parts.find((p) => p.id.toString() === val.toString());
                                if (selectedPart) {
                                  form.setValue(`items.${index}.unitPrice`, Number(selectedPart.price) || 0);
                                }
                              }}
                              options={parts.map((p) => ({ value: p.id.toString(), label: `${p.partCode} - ${p.name}` }))}
                              placeholder="ค้นหาหรือเลือกอะไหล่..."
                            />
                          )}
                        />
                      </div>
                    )}

                    <div className={`col-span-1 md:col-span-1 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                      <Controller
                        control={form.control}
                        name={`items.${index}.quantity`}
                        render={({ field: inputField, fieldState }) => (
                          <NumericInput
                            label={index === 0 ? "จำนวน *" : undefined}
                            placeholder={index !== 0 ? "จำนวน" : undefined}
                            error={fieldState.error?.message}
                            min="1"
                            allowDecimals={false}
                            value={inputField.value.toString()}
                            onChange={(val) => inputField.onChange(Number(val))}
                          />
                        )}
                      />
                    </div>
                    <div className={`col-span-1 md:col-span-1 ${index > 0 ? "md:[&_label]:hidden" : ""}`}>
                      <Controller
                        control={form.control}
                        name={`items.${index}.unitPrice`}
                        render={({ field: inputField, fieldState }) => (
                          <NumericInput
                            label={index === 0 ? "ราคา/หน่วย *" : undefined}
                            placeholder={index !== 0 ? "ราคา/หน่วย" : undefined}
                            error={fieldState.error?.message}
                            min="0"
                            allowDecimals={true}
                            value={inputField.value?.toString() || "0"}
                            onChange={(val) => inputField.onChange(Number(val))}
                          />
                        )}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
            
            <Button 
              type="button" 
              variant="secondary" 
              onClick={() => append({ isNew: false, partItemId: "", partCode: "", name: "", unit: "ชิ้น", quantity: 1, unitPrice: 0 })} 
              className="self-start mt-2"
            >
              + เพิ่มรายการ
            </Button>
          </div>

          <Controller
            control={form.control}
            name="remarks"
            render={({ field, fieldState }) => (
              <Input label="หมายเหตุ" error={fieldState.error?.message} {...field} value={field.value || ""} />
            )}
          />

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => { setIsModalOpen(false); form.reset(); }}>ยกเลิก</Button>
            <Button type="submit" isLoading={isSubmitting}>บันทึก</Button>
          </div>
        </form>
      </Modal>

      {/* View Modal */}
      <Modal isOpen={isViewModalOpen} onClose={() => setIsViewModalOpen(false)} title="รายละเอียดการรับเข้า" size="lg">
        {selectedReceive && (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6 p-4 bg-gray-50 dark:bg-surface-light border border-border rounded-lg">
              <div>
                <p className="text-xs text-text-muted font-medium mb-1 uppercase tracking-wider">เลขที่เอกสาร</p>
                <p className="font-semibold text-text">{selectedReceive.documentNo}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted font-medium mb-1 uppercase tracking-wider">วันที่รับเข้า</p>
                <p className="font-semibold text-text">{format(new Date(selectedReceive.receiveDate), "dd/MM/yyyy HH:mm")}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted font-medium mb-1 uppercase tracking-wider">ผู้รับเข้า</p>
                <p className="font-semibold text-text">{selectedReceive.receiver ? `${selectedReceive.receiver.firstName} ${selectedReceive.receiver.lastName}` : "-"}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted font-medium mb-1 uppercase tracking-wider">อ้างอิงใบสั่งซื้อ (PO)</p>
                <p className="font-semibold text-text">{selectedReceive.poNumber || "-"}</p>
              </div>
              <div>
                <p className="text-xs text-text-muted font-medium mb-1 uppercase tracking-wider">ผู้ผลิต/ซัพพลายเออร์</p>
                <p className="font-semibold text-text">{selectedReceive.supplierName || "-"}</p>
              </div>
              <div className="col-span-1 md:col-span-2">
                <p className="text-xs text-text-muted font-medium mb-1 uppercase tracking-wider">หมายเหตุ</p>
                <p className="font-semibold text-text whitespace-pre-wrap">{selectedReceive.remarks || "-"}</p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-text mb-3 uppercase tracking-wider border-b border-border pb-2">รายการอะไหล่ ({selectedReceive.items.length})</h3>
              <div className="border border-border rounded-lg overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-gray-50 dark:bg-surface-light border-b border-border">
                    <tr>
                      <th className="px-4 py-3 font-semibold text-text-muted whitespace-nowrap">รหัสอะไหล่</th>
                      <th className="px-4 py-3 font-semibold text-text-muted">ชื่ออะไหล่</th>
                      <th className="px-4 py-3 font-semibold text-text-muted text-right whitespace-nowrap">จำนวน</th>
                      <th className="px-4 py-3 font-semibold text-text-muted text-right whitespace-nowrap">ราคา/หน่วย</th>
                      <th className="px-4 py-3 font-semibold text-text-muted text-right whitespace-nowrap">รวมเงิน</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {selectedReceive.items.map((item, idx) => {
                      const itemTotal = item.quantity * (Number(item.unitPrice) || 0);
                      return (
                        <tr key={idx} className="hover:bg-gray-50/50 dark:hover:bg-surface-light/50 transition-colors">
                          <td className="px-4 py-3 text-text font-medium">{item.partItem.partCode}</td>
                          <td className="px-4 py-3 text-text">{item.partItem.name}</td>
                          <td className="px-4 py-3 text-text text-right">{item.quantity} {item.partItem.unit}</td>
                          <td className="px-4 py-3 text-text text-right">{currencyFormatter.format(Number(item.unitPrice || 0))}</td>
                          <td className="px-4 py-3 text-text text-right font-medium">{currencyFormatter.format(itemTotal)}</td>
                        </tr>
                      );
                    })}
                    <tr className="bg-gray-50/80 dark:bg-surface-light/80 border-t-2 border-border font-semibold">
                      <td colSpan={4} className="px-4 py-3 text-right text-text">มูลค่ารวมทั้งหมด</td>
                      <td className="px-4 py-3 text-right text-primary">
                        {currencyFormatter.format(
                          selectedReceive.items.reduce((sum, item) => sum + (item.quantity * (Number(item.unitPrice) || 0)), 0)
                        )}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

    </div>
  );
}
