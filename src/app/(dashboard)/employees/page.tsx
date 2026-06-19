"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Combobox from "@/components/ui/Combobox";
import Badge from "@/components/ui/Badge";
import FileUpload from "@/components/ui/FileUpload";
import ConfirmModal from "@/components/ui/ConfirmModal";

export default function EmployeesPage() {
  const [data, setData] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmState, setConfirmState] = useState<{ isOpen: boolean; action: "create" | "edit" | "delete" | null; targetId: number | null }>({ isOpen: false, action: null, targetId: null });

  const [formData, setFormData] = useState({
    username: "",
    password: "",
    firstName: "",
    lastName: "",
    roleId: "",
    imageUrl: "",
  });

  const fetchData = async () => {
    try {
      const [empRes, rolesRes] = await Promise.all([
        fetch("/api/employees"),
        fetch("/api/roles")
      ]);
      if (empRes.ok) setData(await empRes.json());
      if (rolesRes.ok) setRoles(await rolesRes.json());
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: Record<string, string> = {};
    if (!formData.username) errors.username = "กรุณากรอกชื่อผู้ใช้งาน";
    if (!editingId && !formData.password) errors.password = "กรุณากรอกรหัสผ่าน";
    if (!formData.firstName) errors.firstName = "กรุณากรอกชื่อจริง";
    if (!formData.lastName) errors.lastName = "กรุณากรอกนามสกุล";
    if (!formData.roleId) errors.roleId = "กรุณาเลือกสิทธิ์การใช้งาน";

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setFormErrors({});
    setIsSubmitting(true);
    setError("");
    setConfirmState({ isOpen: true, action: editingId ? "edit" : "create", targetId: editingId });
  };

  const executeAction = async () => {
    if (!confirmState.action) return;
    setIsSubmitting(true);
    setError("");

    try {
      if (confirmState.action === "delete") {
        const res = await fetch(`/api/employees?id=${confirmState.targetId}`, { method: "DELETE" });
        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.message || "ลบข้อมูลไม่สำเร็จ");
        }
        await fetchData();
        setConfirmState({ isOpen: false, action: null, targetId: null });
      } else {
        const url = "/api/employees";
        const method = confirmState.action === "edit" ? "PUT" : "POST";
        const payload = confirmState.action === "edit" ? { ...formData, id: confirmState.targetId } : formData;

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.message || (confirmState.action === "edit" ? "แก้ไขข้อมูลไม่สำเร็จ" : "บันทึกข้อมูลไม่สำเร็จ"));
        }

        if (res.ok) {
          await fetchData();
          setIsModalOpen(false);
          setFormErrors({});
          setFormData({ username: "", password: "", firstName: "", lastName: "", roleId: "", imageUrl: "" });
          setConfirmState({ isOpen: false, action: null, targetId: null });
        }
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

  const handleAdd = () => {
    setEditingId(null);
    setFormData({ username: "", password: "", firstName: "", lastName: "", roleId: "", imageUrl: "" });
    setIsModalOpen(true);
  };

  const handleEdit = (employee: any) => {
    setEditingId(employee.id);
    setFormData({
      username: employee.username,
      password: "", // Leave blank, only update if typed
      firstName: employee.firstName,
      lastName: employee.lastName,
      roleId: employee.roleId,
      imageUrl: employee.imageUrl || "",
    });
    setIsModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">จัดการพนักงาน</h1>
        <Button onClick={handleAdd}>+ เพิ่มพนักงาน</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {data.map((employee) => (
            <div key={employee.id} className="group relative bg-white dark:bg-surface border border-border rounded-2xl p-6 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(255,255,255,0.02)] transition-all duration-300 flex flex-col items-center text-center overflow-hidden">
              {employee.imageUrl ? (
                <img src={employee.imageUrl} alt={`${employee.firstName} ${employee.lastName}`} className="w-16 h-16 rounded-full object-cover mb-4 shadow-inner" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 text-primary flex items-center justify-center text-xl font-bold mb-4 shadow-inner">
                  {employee.firstName?.[0] || ""}{employee.lastName?.[0] || ""}
                </div>
              )}
              <h3 className="font-semibold text-text text-lg">{employee.firstName} {employee.lastName}</h3>
              <p className="text-sm text-text-muted mb-5">@{employee.username}</p>
              <Badge variant={employee.role?.name === "admin" ? "primary" : "default"}>{employee.role?.name || "ไม่มีสิทธิ์"}</Badge>
              <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                <button 
                  onClick={() => handleEdit(employee)}
                  className="p-2 bg-gray-50 text-gray-500 hover:text-primary hover:bg-primary/10 rounded-lg shadow-sm"
                  title="แก้ไข"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                </button>
                <button 
                  onClick={() => setConfirmState({ isOpen: true, action: "delete", targetId: employee.id })}
                  className="p-2 bg-gray-50 text-gray-500 hover:text-danger hover:bg-danger/10 rounded-lg shadow-sm"
                  title="ลบ"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "แก้ไขพนักงาน" : "เพิ่มพนักงาน"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}

          <FileUpload
            label="รูปโปรไฟล์พนักงาน (ไม่บังคับ)"
            onUploadComplete={(url) => setFormData({ ...formData, imageUrl: url })}
            initialImage={formData.imageUrl}
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input label="ชื่อผู้ใช้งาน *" required error={formErrors.username} value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} />
            <Input label={editingId ? "รหัสผ่าน" : "รหัสผ่าน *"} required={!editingId} error={formErrors.password} type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} placeholder={editingId ? "********" : ""} />
            <Input label="ชื่อจริง *" required error={formErrors.firstName} value={formData.firstName} onChange={(e) => setFormData({ ...formData, firstName: e.target.value })} />
            <Input label="นามสกุล *" required error={formErrors.lastName} value={formData.lastName} onChange={(e) => setFormData({ ...formData, lastName: e.target.value })} />
          </div>

          <Combobox
            label="สิทธิ์การใช้งาน *"
            error={formErrors.roleId}
            value={formData.roleId?.toString() || ""}
            onChange={(val) => setFormData({ ...formData, roleId: val.toString() })}
            options={roles.map((r) => ({ value: r.id.toString(), label: r.name }))}
            placeholder="เลือกสิทธิ์การใช้งาน..."
          />

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => { setIsModalOpen(false); setFormErrors({}); }}>ยกเลิก</Button>
            <Button type="submit" isLoading={isSubmitting}>บันทึก</Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={() => setConfirmState({ isOpen: false, action: null, targetId: null })}
        onConfirm={executeAction}
        title={confirmState.action === "delete" ? "ยืนยันการลบ" : "ยืนยันการบันทึก"}
        message={confirmState.action === "delete" ? "คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลพนักงานนี้? การกระทำนี้ไม่สามารถย้อนกลับได้" : "คุณตรวจสอบข้อมูลครบถ้วนแล้วและต้องการบันทึกข้อมูลใช่หรือไม่?"}
        isDestructive={confirmState.action === "delete"}
        isLoading={isSubmitting}
      />
    </div>
  );
}
