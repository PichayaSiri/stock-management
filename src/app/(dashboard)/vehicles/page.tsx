"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";

export default function VehiclesPage() {
  const [data, setData] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    licensePlate: "",
    brand: "",
    model: "",
    status: "active",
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
    setIsSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message || "เพิ่มรถไม่สำเร็จ");
      }

      await fetchData();
      setIsModalOpen(false);
      setFormData({ licensePlate: "", brand: "", model: "", status: "active" });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    { header: "ทะเบียนรถ", key: "licensePlate" },
    { header: "ยี่ห้อ", key: "brand" },
    { header: "รุ่น", key: "model" },
    {
      header: "สถานะ",
      key: "status",
      cell: (item) => (
        <Badge variant={item.status === "active" ? "success" : item.status === "maintenance" ? "warning" : "default"}>
          {item.status.toUpperCase()}
        </Badge>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">จัดการรถ</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ เพิ่มรถ</Button>
      </div>

      <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
        {isLoading ? (
          <p>กำลังโหลด...</p>
        ) : (
          <Table data={data} columns={columns} keyExtractor={(item) => item.id} emptyMessage="ไม่พบข้อมูลรถ" />
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="เพิ่มรถ">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          
          <Input
            label="ทะเบียนรถ *"
            required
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
          <Select
            label="สถานะ"
            value={formData.status}
            onChange={(e) => setFormData({ ...formData, status: e.target.value })}
            options={[
              { value: "active", label: "ใช้งานปกติ" },
              { value: "maintenance", label: "ซ่อมบำรุง" },
              { value: "retired", label: "ปลดระวาง" },
            ]}
          />

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>ยกเลิก</Button>
            <Button type="submit" isLoading={isSubmitting}>บันทึก</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
