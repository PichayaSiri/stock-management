"use client";

import { useState } from "react";
import useSWR from "swr";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import ActionButtons from "@/components/ui/ActionButtons";
import { Role } from "@/db/schema";
import { roleSchema, RoleFormData } from "@/lib/validations/role";

const availableMenus = [
  { id: "dashboard", label: "แดชบอร์ด" },
  { id: "parts", label: "รายการอะไหล่" },
  { id: "requisitions", label: "รายการเบิก" },
  { id: "receives", label: "รับเข้า" },
  { id: "returns", label: "คืนของ" },
  { id: "adjustments", label: "ปรับปรุงสต็อก" },
  { id: "vehicles", label: "จัดการรถ" },
  { id: "employees", label: "พนักงาน" },
  { id: "roles", label: "จัดการสิทธิ์" },
];

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) throw new Error("An error occurred while fetching the data.");
  return res.json();
});

export default function RolesPage() {
  const { data, error: fetchError, mutate, isLoading } = useSWR<Role[]>("/api/roles", fetcher);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<RoleFormData>({
    resolver: zodResolver(roleSchema),
    defaultValues: { name: "", description: "", permissions: {} },
  });

  const openAddModal = () => {
    setEditingId(null);
    const defaultPerms: Record<string, { read: boolean; write: boolean; delete: boolean }> = {};
    availableMenus.forEach(m => {
      defaultPerms[m.id] = { read: false, write: false, delete: false };
    });
    form.reset({ name: "", description: "", permissions: defaultPerms });
    setSubmitError("");
    setIsModalOpen(true);
  };

  const openEditModal = (role: Role) => {
    setEditingId(role.id);
    const loadedPerms: Record<string, { read: boolean; write: boolean; delete: boolean }> = {};
    availableMenus.forEach(m => {
      const p = (role.permissions as Record<string, { read: boolean; write: boolean; delete: boolean } | undefined>)?.[m.id];
      loadedPerms[m.id] = {
        read: p?.read || false,
        write: p?.write || false,
        delete: p?.delete || false,
      };
    });
    form.reset({ name: role.name, description: role.description || "", permissions: loadedPerms });
    setSubmitError("");
    setIsModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("คุณแน่ใจหรือไม่ว่าต้องการลบสิทธิ์ผู้ใช้งานนี้?")) return;
    
    try {
      const res = await fetch(`/api/roles/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "ลบสิทธิ์ผู้ใช้งานไม่สำเร็จ");
      }
      await mutate();
    } catch (err: unknown) {
      if (err instanceof Error) alert(err.message);
    }
  };

  const onSubmit = form.handleSubmit(async (formData) => {
    setIsSubmitting(true);
    setSubmitError("");

    const url = editingId ? `/api/roles/${editingId}` : "/api/roles";
    const method = editingId ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "บันทึกสิทธิ์ผู้ใช้งานไม่สำเร็จ");
      }

      await mutate();
      setIsModalOpen(false);
    } catch (err: unknown) {
      if (err instanceof Error) setSubmitError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  });

  const handlePermChange = (menuId: string, action: "read" | "write" | "delete", checked: boolean) => {
    const currentPerms = form.getValues("permissions") || {};
    form.setValue("permissions", {
      ...currentPerms,
      [menuId]: {
        ...(currentPerms[menuId] || { read: false, write: false, delete: false }),
        [action]: checked,
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">จัดการสิทธิ์ผู้ใช้งาน</h1>
        <Button onClick={openAddModal}>+ เพิ่มสิทธิ์</Button>
      </div>

      {fetchError && (
        <div className="bg-danger/10 text-danger p-4 rounded-lg border border-danger/20">
          ไม่สามารถโหลดข้อมูลได้: {fetchError.message}
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.map((role) => {
            const perms = role.permissions as Record<string, { read: boolean; write: boolean; delete: boolean } | undefined> | null;
            const accessibleMenus = availableMenus.filter(m => perms?.[m.id]?.read || perms?.[m.id]?.write || perms?.[m.id]?.delete);
            return (
              <div key={role.id} className="group relative bg-white dark:bg-surface border border-border rounded-2xl p-5 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(255,255,255,0.02)] transition-all duration-300 flex flex-col h-full overflow-hidden">
                {role.name === "admin" && <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-blue-500" />}
                
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl ${role.name === "admin" ? 'bg-primary/10 text-primary' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'}`}>
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <div>
                      <h3 className="font-semibold text-text text-lg capitalize">{role.name}</h3>
                      {role.name === "admin" && <span className="inline-block mt-0.5 text-[10px] uppercase tracking-wider font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">System Role</span>}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ActionButtons 
                      onEdit={() => openEditModal(role)} 
                      onDelete={role.name !== "admin" ? () => handleDelete(role.id) : undefined} 
                    />
                  </div>
                </div>
                
                <p className="text-sm text-text-muted mb-6 flex-grow">
                  {role.description || "ไม่มีรายละเอียด"}
                </p>
                
                <div>
                  <div className="text-xs font-semibold text-text-muted uppercase tracking-wider mb-3">
                    สิทธิ์การเข้าถึง ({accessibleMenus.length}/{availableMenus.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {accessibleMenus.slice(0, 5).map(menu => {
                      const p = (role.permissions as Record<string, { read: boolean; write: boolean; delete: boolean } | undefined> | null)?.[menu.id] || { read: false, write: false, delete: false };
                      const level = (p.read && p.write && p.delete) ? "bg-green-500" : "bg-blue-500";
                      return (
                        <span key={menu.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-50 border border-gray-100 text-gray-600 dark:bg-gray-800/50 dark:border-gray-700 dark:text-gray-300">
                          <span className={`w-1.5 h-1.5 rounded-full ${level}`}></span>
                          {menu.label}
                        </span>
                      );
                    })}
                    {accessibleMenus.length > 5 && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-gray-50 border border-gray-100 text-gray-500 dark:bg-gray-800/50 dark:border-gray-700 dark:text-gray-400">
                        +{accessibleMenus.length - 5} อื่นๆ
                      </span>
                    )}
                    {accessibleMenus.length === 0 && (
                      <span className="text-xs text-gray-400 italic">ไม่มีสิทธิ์การเข้าถึงเมนูใดๆ</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "แก้ไขสิทธิ์" : "เพิ่มสิทธิ์"}>
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          {submitError && <div className="text-danger font-medium text-sm">{submitError}</div>}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Input label="ชื่อสิทธิ์ *" required error={fieldState.error?.message} {...field} disabled={editingId !== null && form.getValues("name") === "admin"} />
              )}
            />
            <Controller
              control={form.control}
              name="description"
              render={({ field, fieldState }) => (
                <Input label="รายละเอียด" error={fieldState.error?.message} {...field} value={field.value || ""} />
              )}
            />
          </div>

          <div className="mt-2">
            <h3 className="text-sm font-semibold text-text mb-3">สิทธิ์การเข้าถึงเมนู</h3>
            <div className="border border-border rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-50 border-b border-border">
                  <tr>
                    <th className="px-4 py-2 text-xs font-semibold text-text-muted uppercase">เมนู</th>
                    <th className="px-4 py-2 text-xs font-semibold text-text-muted uppercase text-center">ดู</th>
                    <th className="px-4 py-2 text-xs font-semibold text-text-muted uppercase text-center">เพิ่ม-แก้ไข</th>
                    <th className="px-4 py-2 text-xs font-semibold text-text-muted uppercase text-center">ลบ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {availableMenus.map(menu => (
                    <Controller
                      key={menu.id}
                      control={form.control}
                      name={`permissions`}
                      render={({ field }) => (
                        <tr className="hover:bg-gray-50/50">
                          <td className="px-4 py-3 text-sm text-text font-medium">{menu.label}</td>
                          <td className="px-4 py-3 text-center">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 cursor-pointer accent-primary" 
                              checked={field.value?.[menu.id]?.read || false}
                              onChange={(e) => handlePermChange(menu.id, "read", e.target.checked)}
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 cursor-pointer accent-primary" 
                              checked={field.value?.[menu.id]?.write || false}
                              onChange={(e) => handlePermChange(menu.id, "write", e.target.checked)}
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <input 
                              type="checkbox" 
                              className="w-4 h-4 cursor-pointer accent-primary" 
                              checked={field.value?.[menu.id]?.delete || false}
                              onChange={(e) => handlePermChange(menu.id, "delete", e.target.checked)}
                            />
                          </td>
                        </tr>
                      )}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          
          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => { setIsModalOpen(false); form.reset(); }}>ยกเลิก</Button>
            <Button type="submit" isLoading={isSubmitting}>บันทึก</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
