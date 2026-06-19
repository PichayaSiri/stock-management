"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import { format } from "date-fns";

export default function RequisitionsPage() {
  const [data, setData] = useState<any[]>([]);
  const [parts, setParts] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    documentNo: `REQ-${Date.now()}`,
    vehicleId: "",
    requesterId: "",
    remarks: "",
  });

  const [reqItems, setReqItems] = useState([{ partItemId: "", quantity: 1 }]);

  const fetchData = async () => {
    try {
      const [reqRes, partRes, vehRes, empRes] = await Promise.all([
        fetch("/api/requisitions"),
        fetch("/api/parts"),
        fetch("/api/vehicles"),
        fetch("/api/employees"),
      ]);

      if (reqRes.ok) setData(await reqRes.json());
      if (partRes.ok) setParts(await partRes.json());
      if (vehRes.ok) setVehicles(await vehRes.json());
      if (empRes.ok) setEmployees(await empRes.json());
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
    setError(null);

    try {
      const res = await fetch("/api/requisitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          items: reqItems.filter((i) => i.partItemId && i.quantity > 0),
        }),
      });

      if (res.ok) {
        await fetchData();
        setIsModalOpen(false);
        setFormData({
          documentNo: `REQ-${Date.now()}`,
          vehicleId: "",
          requesterId: "",
          remarks: "",
        });
        setReqItems([{ partItemId: "", quantity: 1 }]);
      } else {
        setError("สร้างรายการเบิกไม่สำเร็จ");
      }
    } catch (err) {
      console.error(err);
      setError("เกิดข้อผิดพลาดที่ไม่คาดคิด");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    { header: "เลขที่เอกสาร", key: "documentNo" },
    {
      header: "วันที่",
      key: "requisitionDate",
      cell: (item) => format(new Date(item.requisitionDate), "dd/MM/yyyy HH:mm")
    },
    {
      header: "ผู้เบิก",
      key: "requester",
      cell: (item) => `${item.requester?.firstName || ""} ${item.requester?.lastName || ""}`
    },
    {
      header: "รถที่นำไปใช้",
      key: "vehicle",
      cell: (item) => item.vehicle ? item.vehicle.licensePlate : "-"
    },
    {
      header: "รายการ",
      key: "items",
      cell: (item) => `${item.items?.length || 0} รายการ`
    },
    {
      header: "สถานะ",
      key: "status",
      cell: (item) => (
        <Badge variant={item.status === "approved" ? "success" : item.status === "rejected" ? "danger" : "warning"}>
          {item.status.toUpperCase()}
        </Badge>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">รายการเบิกอะไหล่</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ สร้างรายการเบิก</Button>
      </div>

      <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
        {isLoading ? (
          <p>กำลังโหลด...</p>
        ) : (
          <Table data={data} columns={columns} keyExtractor={(item) => item.id} />
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="สร้างรายการเบิก">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          <div className="flex flex-col md:grid md:grid-cols-2 gap-4">
            <Input
              label="เลขที่เอกสาร *"
              required
              value={formData.documentNo}
              onChange={(e) => setFormData({ ...formData, documentNo: e.target.value })}
            />
            <Select
              label="ผู้เบิก *"
              required
              value={formData.requesterId}
              onChange={(e) => setFormData({ ...formData, requesterId: e.target.value })}
              options={employees.map((e) => ({ value: e.id, label: `${e.firstName} ${e.lastName}` }))}
            />
          </div>

          <Select
            label="รถที่นำไปใช้"
            value={formData.vehicleId}
            onChange={(e) => setFormData({ ...formData, vehicleId: e.target.value })}
            options={vehicles.map((v) => ({ value: v.id, label: v.licensePlate }))}
          />

          <div className="flex flex-col gap-3 mt-2 border border-border rounded-lg p-4 bg-gray-50/30">
            <h3>รายการอะไหล่ที่เบิก</h3>
            {reqItems.map((item, index) => (
              <div key={index} className="flex flex-col md:flex-row gap-3 items-end">
                <Select
                  required
                  value={item.partItemId}
                  onChange={(e) => {
                    const newItems = [...reqItems];
                    newItems[index].partItemId = e.target.value;
                    setReqItems(newItems);
                  }}
                  options={parts.map((p) => ({ value: p.id, label: `${p.partCode} - ${p.name} (Stock: ${p.quantity})` }))}
                />
                <Input
                  type="number"
                  required
                  min="1"
                  value={item.quantity}
                  onChange={(e) => {
                    const newItems = [...reqItems];
                    newItems[index].quantity = Number(e.target.value);
                    setReqItems(newItems);
                  }}
                />
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => setReqItems(reqItems.filter((_, i) => i !== index))}
                >
                  X
                </Button>
              </div>
            ))}
            <Button type="button" variant="secondary" onClick={() => setReqItems([...reqItems, { partItemId: "", quantity: 1 }])}>
              + เพิ่มรายการ
            </Button>
          </div>

          <Input
            label="หมายเหตุ"
            value={formData.remarks}
            onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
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
