"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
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

  const columns: ColumnDef<any>[] = [
    { header: "ชื่อสิทธิ์", key: "name" },
    { header: "รายละเอียด", key: "description" },
    { 
      header: "จัดการ", 
      key: "actions",
      cell: (item) => (
        <div className="flex items-center gap-2">
          <button 
            onClick={() => openEditModal(item)}
            className="text-sm px-3 py-1.5 text-primary hover:bg-primary/10 rounded transition-colors border-none bg-transparent cursor-pointer font-medium"
          >
            แก้ไข
          </button>
          {item.name !== "admin" && (
            <button 
              onClick={() => handleDelete(item.id)}
              className="text-sm px-3 py-1.5 text-danger hover:bg-red-50 rounded transition-colors border-none bg-transparent cursor-pointer font-medium"
            >
              ลบ
            </button>
          )}
        </div>
      )
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">จัดการสิทธิ์ผู้ใช้งาน</h1>
        <Button onClick={openAddModal}>+ เพิ่มสิทธิ์</Button>
      </div>

      <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
        {isLoading ? <p>กำลังโหลด...</p> : <Table data={data} columns={columns} keyExtractor={(item) => item.id} />}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "แก้ไขสิทธิ์" : "เพิ่มสิทธิ์"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="ชื่อสิทธิ์ *" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} disabled={editingId !== null && formData.name === "admin"} />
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
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>ยกเลิก</Button>
            <Button type="submit" isLoading={isSubmitting}>บันทึก</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
