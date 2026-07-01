"use client";

import { useState } from "react";
import useSWR from "swr";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Combobox from "@/components/ui/Combobox";
import Badge from "@/components/ui/Badge";
import FileUpload from "@/components/ui/FileUpload";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ActionButtons from "@/components/ui/ActionButtons";

import { EmployeeData, EmployeeFormData, createEmployeeSchema, updateEmployeeSchema } from "@/lib/validations/employee";

const fetcher = (url: string) => fetch(url).then(res => {
  if (!res.ok) throw new Error("An error occurred while fetching the data.");
  return res.json();
});

export default function EmployeesPage() {
  const { data, error: fetchError, mutate, isLoading } = useSWR<EmployeeData[]>("/api/employees", fetcher);
  const { data: roles = [] } = useSWR<{ id: number; name: string }[]>("/api/roles", fetcher);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [confirmState, setConfirmState] = useState<{ isOpen: boolean; action: "create" | "edit" | "delete" | null; targetId: number | null; payload?: EmployeeFormData }>({ isOpen: false, action: null, targetId: null });

  const form = useForm<EmployeeFormData>({
    resolver: zodResolver(editingId ? updateEmployeeSchema : createEmployeeSchema),
    defaultValues: {
      username: "",
      password: "",
      firstName: "",
      lastName: "",
      roleId: 0,
      imageUrl: "",
    },
  });

  const handleSubmit = form.handleSubmit((data) => {
    setSubmitError("");
    setConfirmState({ isOpen: true, action: editingId ? "edit" : "create", targetId: editingId, payload: data });
  });

  const executeAction = async () => {
    if (!confirmState.action) return;
    setIsSubmitting(true);
    setSubmitError("");

    try {
      if (confirmState.action === "delete") {
        const res = await fetch(`/api/employees?id=${confirmState.targetId}`, { method: "DELETE" });
        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.message || "ลบข้อมูลไม่สำเร็จ");
        }
        await mutate();
        setConfirmState({ isOpen: false, action: null, targetId: null });
      } else {
        const url = "/api/employees";
        const method = confirmState.action === "edit" ? "PUT" : "POST";
        const payload = confirmState.action === "edit" ? { ...confirmState.payload, id: confirmState.targetId } : confirmState.payload;

        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!res.ok) {
          const d = await res.json();
          throw new Error(d.message || (confirmState.action === "edit" ? "แก้ไขข้อมูลไม่สำเร็จ" : "บันทึกข้อมูลไม่สำเร็จ"));
        }

        await mutate();
        setIsModalOpen(false);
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

  const handleAdd = () => {
    setEditingId(null);
    form.reset({ username: "", password: "", firstName: "", lastName: "", roleId: 0, imageUrl: "" });
    setIsModalOpen(true);
  };

  const handleEdit = (employee: EmployeeData) => {
    setEditingId(employee.id);
    form.reset({
      username: employee.username,
      password: "", // Leave blank, only update if typed
      firstName: employee.firstName,
      lastName: employee.lastName,
      roleId: employee.roleId || 0,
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {data?.map((employee) => (
            <div key={employee.id} className="group relative bg-white dark:bg-surface border border-border rounded-2xl p-6 hover:shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:hover:shadow-[0_8px_30px_rgb(255,255,255,0.02)] transition-all duration-300 flex flex-col items-center text-center overflow-hidden">
              {employee.imageUrl ? (
                <img src={employee.imageUrl} alt={`${employee.firstName} ${employee.lastName}`} className="w-50 h-50 rounded-full object-cover mb-4 shadow-inner" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 text-primary flex items-center justify-center text-xl font-bold mb-4 shadow-inner">
                  {employee.firstName?.[0] || ""}{employee.lastName?.[0] || ""}
                </div>
              )}
              <h3 className="font-semibold text-text text-lg">{employee.firstName} {employee.lastName}</h3>
              <p className="text-sm text-text-muted mb-5">@{employee.username}</p>
              <Badge variant={employee.role?.name === "admin" ? "primary" : "default"}>{employee.role?.name || "ไม่มีสิทธิ์"}</Badge>
              <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-all bg-gray-50/80 dark:bg-black/50 rounded-lg shadow-sm">
                <ActionButtons
                  onEdit={() => handleEdit(employee)}
                  onDelete={() => setConfirmState({ isOpen: true, action: "delete", targetId: employee.id })}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "แก้ไขพนักงาน" : "เพิ่มพนักงาน"}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {submitError && <div className="text-danger font-medium text-sm">{submitError}</div>}

          <Controller
            control={form.control}
            name="imageUrl"
            render={({ field }) => (
              <FileUpload
                label="รูปโปรไฟล์พนักงาน (ไม่บังคับ)"
                onUploadComplete={(url) => field.onChange(url)}
                initialImage={field.value || ""}
              />
            )}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Controller
              control={form.control}
              name="username"
              render={({ field, fieldState }) => (
                <Input label="ชื่อผู้ใช้งาน *" required error={fieldState.error?.message} {...field} />
              )}
            />
            <Controller
              control={form.control}
              name="password"
              render={({ field, fieldState }) => (
                <Input label={editingId ? "รหัสผ่าน" : "รหัสผ่าน *"} required={!editingId} error={fieldState.error?.message} type="password" placeholder={editingId ? "********" : ""} {...field} />
              )}
            />
            <Controller
              control={form.control}
              name="firstName"
              render={({ field, fieldState }) => (
                <Input label="ชื่อจริง *" required error={fieldState.error?.message} {...field} />
              )}
            />
            <Controller
              control={form.control}
              name="lastName"
              render={({ field, fieldState }) => (
                <Input label="นามสกุล *" required error={fieldState.error?.message} {...field} />
              )}
            />
          </div>

          <Controller
            control={form.control}
            name="roleId"
            render={({ field, fieldState }) => (
              <Combobox
                label="สิทธิ์การใช้งาน *"
                error={fieldState.error?.message}
                value={field.value ? field.value.toString() : ""}
                onChange={(val) => field.onChange(Number(val))}
                options={roles.map((r) => ({ value: r.id.toString(), label: r.name }))}
                placeholder="เลือกสิทธิ์การใช้งาน..."
              />
            )}
          />

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => { setIsModalOpen(false); form.reset(); }}>ยกเลิก</Button>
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
