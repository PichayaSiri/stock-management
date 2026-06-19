"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import NumericInput from "@/components/ui/NumericInput";
import Badge from "@/components/ui/Badge";

interface PartItem {
  id: number;
  partCode: string;
  name: string;
  description: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  price: string;
}

export default function PartsPage() {
  const [parts, setParts] = useState<PartItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    partCode: "",
    name: "",
    description: "",
    unit: "",
    quantity: 0,
    minQuantity: 0,
    price: "0",
  });

  const fetchParts = async () => {
    try {
      const res = await fetch("/api/parts");
      if (res.ok) {
        const data = await res.json();
        setParts(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchParts();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "number" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/parts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "สร้างรายการอะไหล่ไม่สำเร็จ");
      }

      await fetchParts();
      setIsModalOpen(false);
      setFormData({
        partCode: "",
        name: "",
        description: "",
        unit: "",
        quantity: 0,
        minQuantity: 0,
        price: "0",
      });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<PartItem>[] = [
    { header: "รหัสอะไหล่", key: "partCode" },
    { header: "ชื่ออะไหล่", key: "name" },
    { header: "รายละเอียด", key: "description" },
    {
      header: "จำนวน",
      key: "quantity",
      cell: (item) => {
        const isLowStock = item.quantity <= item.minQuantity;
        return (
          <div className="flex items-center gap-2">
            <span>{item.quantity} {item.unit}</span>
            {isLowStock && <Badge variant="warning">สินค้าใกล้หมด</Badge>}
          </div>
        );
      },
    },
    { header: "ราคา", key: "price", cell: (item) => `฿${item.price}` },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">คลังอะไหล่</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ เพิ่มอะไหล่</Button>
      </div>

      <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
        {isLoading ? (
          <p>กำลังโหลด...</p>
        ) : (
          <Table
            data={parts}
            columns={columns}
            keyExtractor={(item) => item.id}
            emptyMessage="ไม่พบข้อมูลอะไหล่ คลิก 'เพิ่มอะไหล่' เพื่อสร้างรายการ"
          />
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="เพิ่มอะไหล่"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="รหัสอะไหล่ *"
              name="partCode"
              required
              value={formData.partCode}
              onChange={handleInputChange}
            />
            <Input
              label="ชื่ออะไหล่ *"
              name="name"
              required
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
              onClick={() => setIsModalOpen(false)}
            >
              ยกเลิก
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              บันทึกอะไหล่
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
