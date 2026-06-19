"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";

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

export default function RolesPage() {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [permissions, setPermissions] = useState<Record<string, { read: boolean; write: boolean; delete: boolean }>>({});

  const fetchData = async () => {
    try {
      const res = await fetch("/api/roles");
      if (res.ok) setData(await res.json());
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setFormData({ name: "", description: "" });
    
    // Default permissions (empty/false)
    const defaultPerms: any = {};
    availableMenus.forEach(m => {
      defaultPerms[m.id] = { read: false, write: false, delete: false };
    });
    setPermissions(defaultPerms);
    
    setError("");
    setFormErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (role: any) => {
    setEditingId(role.id);
    setFormData({ name: role.name, description: role.description || "" });
    
    // Load existing permissions
    const loadedPerms: any = {};
    availableMenus.forEach(m => {
      loadedPerms[m.id] = {
        read: role.permissions?.[m.id]?.read || false,
        write: role.permissions?.[m.id]?.write || false,
        delete: role.permissions?.[m.id]?.delete || false,
      };
    });
    setPermissions(loadedPerms);
    
    setError("");
    setFormErrors({});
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
      await fetchData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: Record<string, string> = {};
    if (!formData.name) errors.name = "กรุณากรอกข้อมูล";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);
    setError("");

    const url = editingId ? `/api/roles/${editingId}` : "/api/roles";
    const method = editingId ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, permissions }),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "บันทึกสิทธิ์ผู้ใช้งานไม่สำเร็จ");
      }

      await fetchData();
      setIsModalOpen(false);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePermChange = (menuId: string, action: "read" | "write" | "delete", checked: boolean) => {
    setPermissions(prev => ({
      ...prev,
      [menuId]: {
        ...prev[menuId],
        [action]: checked,
      }
    }));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">จัดการสิทธิ์ผู้ใช้งาน</h1>
        <Button onClick={openAddModal}>+ เพิ่มสิทธิ์</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data.map((role) => {
            const accessibleMenus = availableMenus.filter(m => role.permissions?.[m.id]?.read || role.permissions?.[m.id]?.write || role.permissions?.[m.id]?.delete);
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
                    <button onClick={() => openEditModal(role)} className="p-1.5 text-gray-500 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer" title="แก้ไข">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                      </svg>
                    </button>
                    {role.name !== "admin" && (
                      <button onClick={() => handleDelete(role.id)} className="p-1.5 text-gray-500 hover:text-danger hover:bg-danger/10 rounded-lg transition-colors cursor-pointer" title="ลบ">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    )}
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
                      const p = role.permissions?.[menu.id] || {};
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
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="ชื่อสิทธิ์ *" required error={formErrors.name} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} disabled={editingId !== null && formData.name === "admin"} />
            <Input label="รายละเอียด" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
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
                    <tr key={menu.id} className="hover:bg-gray-50/50">
                      <td className="px-4 py-3 text-sm text-text font-medium">{menu.label}</td>
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="checkbox" 
                          className="w-4 h-4 cursor-pointer accent-primary" 
                          checked={permissions[menu.id]?.read || false}
                          onChange={(e) => handlePermChange(menu.id, "read", e.target.checked)}
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="checkbox" 
                          className="w-4 h-4 cursor-pointer accent-primary" 
                          checked={permissions[menu.id]?.write || false}
                          onChange={(e) => handlePermChange(menu.id, "write", e.target.checked)}
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <input 
                          type="checkbox" 
                          className="w-4 h-4 cursor-pointer accent-primary" 
                          checked={permissions[menu.id]?.delete || false}
                          onChange={(e) => handlePermChange(menu.id, "delete", e.target.checked)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          
          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => { setIsModalOpen(false); setFormErrors({}); }}>ยกเลิก</Button>
            <Button type="submit" isLoading={isSubmitting}>บันทึก</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
