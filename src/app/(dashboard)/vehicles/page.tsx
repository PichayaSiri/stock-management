"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Combobox from "@/components/ui/Combobox";
import Badge from "@/components/ui/Badge";
import FileUpload from "@/components/ui/FileUpload";
import ConfirmModal from "@/components/ui/ConfirmModal";

export default function VehiclesPage() {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmState, setConfirmState] = useState<{ isOpen: boolean; action: "create" | "edit" | "delete" | null; targetId: number | null }>({ isOpen: false, action: null, targetId: null });

  const [formData, setFormData] = useState({
    licensePlate: "",
    brand: "",
    model: "",
    status: "active",
    imageUrl: "",
  });

  const fetchData = async () => {
    try {
      const res = await fetch("/api/vehicles");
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: Record<string, string> = {};
    if (!formData.licensePlate) errors.licensePlate = "กรุณากรอกทะเบียนรถ";
    if (!formData.status) errors.status = "กรุณาเลือกสถานะ";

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
        const res = await fetch(`/api/vehicles?id=${confirmState.targetId}`, { method: "DELETE" });
        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.message || "ลบรถไม่สำเร็จ");
        }
        await fetchData();
        setConfirmState({ isOpen: false, action: null, targetId: null });
      } else {
        const url = "/api/vehicles";
        const method = confirmState.action === "edit" ? "PUT" : "POST";
        const payload = confirmState.action === "edit" ? { ...formData, id: confirmState.targetId } : formData;

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.message || (confirmState.action === "edit" ? "แก้ไขรถไม่สำเร็จ" : "เพิ่มรถไม่สำเร็จ"));
        }

        await fetchData();
        setIsModalOpen(false);
        setEditingId(null);
        setFormData({ licensePlate: "", brand: "", model: "", status: "active", imageUrl: "" });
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

  const handleAdd = () => {
    setEditingId(null);
    setFormErrors({});
    setFormData({ licensePlate: "", brand: "", model: "", status: "active", imageUrl: "" });
    setIsModalOpen(true);
  };

  const handleEdit = (vehicle: any) => {
    setEditingId(vehicle.id);
    setFormErrors({});
    setFormData({
      licensePlate: vehicle.licensePlate,
      brand: vehicle.brand || "",
      model: vehicle.model || "",
      status: vehicle.status || "active",
      imageUrl: vehicle.imageUrl || "",
    });
    setIsModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">จัดการรถ</h1>
        <Button onClick={handleAdd}>+ เพิ่มรถ</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {data.length === 0 ? (
            <div className="col-span-full py-12 text-center text-text-muted bg-white dark:bg-surface border border-border rounded-2xl shadow-sm">ไม่พบข้อมูลรถ</div>
          ) : data.map((vehicle) => (
            <div key={vehicle.id} className="group relative bg-white dark:bg-surface border border-border rounded-2xl p-6 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(255,255,255,0.02)] transition-all duration-300 flex flex-col overflow-hidden">
              {vehicle.imageUrl && (
                <div className="w-full h-32 mb-4 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-800">
                  <img src={vehicle.imageUrl} alt={vehicle.licensePlate} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="flex justify-between items-start mb-5">
                {!vehicle.imageUrl && (
                  <div className="p-3 rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                    </svg>
                  </div>
                )}
                <Badge variant={vehicle.status === "active" ? "success" : vehicle.status === "maintenance" ? "warning" : "default"}>
                  {vehicle.status === "active" ? "ใช้งาน" : vehicle.status === "maintenance" ? "ซ่อมบำรุง" : "ปลดระวาง"}
                </Badge>
              </div>
              
              <div className="mb-2">
                <div className="inline-block px-3 py-1.5 bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md font-mono text-lg font-bold text-gray-800 dark:text-gray-200 shadow-sm tracking-widest">
                  {vehicle.licensePlate}
                </div>
              </div>
              <h3 className="font-semibold text-text text-base mt-2">{vehicle.brand} {vehicle.model}</h3>
              <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-all backdrop-blur-sm">
                <button 
                  onClick={() => handleEdit(vehicle)}
                  className="p-2 bg-gray-50/80 text-gray-600 hover:text-primary hover:bg-white rounded-lg shadow-sm"
                  title="แก้ไข"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                </button>
                <button 
                  onClick={() => setConfirmState({ isOpen: true, action: "delete", targetId: vehicle.id })}
                  className="p-2 bg-gray-50/80 text-gray-600 hover:text-danger hover:bg-white rounded-lg shadow-sm"
                  title="ลบ"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "แก้ไขรถ" : "เพิ่มรถ"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          
          <FileUpload 
            label="รูปภาพรถ (ไม่บังคับ)" 
            onUploadComplete={(url) => setFormData({ ...formData, imageUrl: url })} 
            initialImage={formData.imageUrl}
          />

          <Input
            label="ทะเบียนรถ *"
            required
            error={formErrors.licensePlate}
            value={formData.licensePlate}
            onChange={(e) => setFormData({ ...formData, licensePlate: e.target.value })}
          />
          <Input
            label="ยี่ห้อ"
            value={formData.brand}
            onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
          />
          <Input
            label="รุ่น"
            value={formData.model}
            onChange={(e) => setFormData({ ...formData, model: e.target.value })}
          />
          <Combobox
            label="สถานะ"
            error={formErrors.status}
            value={formData.status?.toString() || ""}
            onChange={(val) => setFormData({ ...formData, status: val.toString() })}
            options={[
              { value: "active", label: "ใช้งานปกติ" },
              { value: "maintenance", label: "ซ่อมบำรุง" },
              { value: "retired", label: "ปลดระวาง" },
            ]}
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
        message={confirmState.action === "delete" ? "คุณแน่ใจหรือไม่ว่าต้องการลบรถคันนี้? การกระทำนี้ไม่สามารถย้อนกลับได้" : "คุณตรวจสอบข้อมูลครบถ้วนแล้วและต้องการบันทึกข้อมูลใช่หรือไม่?"}
        isDestructive={confirmState.action === "delete"}
        isLoading={isSubmitting}
      />
    </div>
  );
}
