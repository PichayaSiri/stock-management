"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { format } from "date-fns";

export default function ReturnsPage() {
  const [data, setData] = useState<any[]>([]);
  const [parts, setParts] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    documentNo: `RET-${Date.now()}`,
    returnerId: "",
    receiverId: "",
    requisitionId: "",
    remarks: "",
  });

  const [retItems, setRetItems] = useState([{ partItemId: "", quantity: 1 }]);

  const fetchData = async () => {
    try {
      const [retRes, partRes, empRes] = await Promise.all([
        fetch("/api/returns"),
        fetch("/api/parts"),
        fetch("/api/employees"),
      ]);

      if (retRes.ok) setData(await retRes.json());
      if (partRes.ok) setParts(await partRes.json());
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
      const res = await fetch("/api/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          items: retItems.filter((i) => i.partItemId && i.quantity > 0),
        }),
      });

      if (res.ok) {
        await fetchData();
        setIsModalOpen(false);
        setFormData({ documentNo: `RET-${Date.now()}`, returnerId: "", receiverId: "", requisitionId: "", remarks: "" });
        setRetItems([{ partItemId: "", quantity: 1 }]);
      } else {
        setError("Error creating return document");
      }
    } catch (err) {
      setError("An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    { header: "Doc No", key: "documentNo" },
    { 
      header: "Date", 
      key: "returnDate",
      cell: (item) => format(new Date(item.returnDate), "dd/MM/yyyy HH:mm")
    },
    { 
      header: "Returner", 
      key: "returner",
      cell: (item) => `${item.returner?.firstName || ""} ${item.returner?.lastName || ""}`
    },
    { 
      header: "Items", 
      key: "items",
      cell: (item) => `${item.items?.length || 0} items`
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">Returns Management</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ Add Return</Button>
      </div>

      <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
        {isLoading ? <p>Loading...</p> : <Table data={data} columns={columns} keyExtractor={(item) => item.id} />}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Process Return">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          <div className="flex flex-col md:grid md:grid-cols-2 gap-4">
            <Input label="Document No *" required value={formData.documentNo} onChange={(e) => setFormData({ ...formData, documentNo: e.target.value })} />
            <Select
              label="Returner *"
              required
              value={formData.returnerId}
              onChange={(e) => setFormData({ ...formData, returnerId: e.target.value })}
              options={employees.map((e) => ({ value: e.id, label: `${e.firstName} ${e.lastName}` }))}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Select
              label="Receiver *"
              required
              value={formData.receiverId}
              onChange={(e) => setFormData({ ...formData, receiverId: e.target.value })}
              options={employees.map((e) => ({ value: e.id, label: `${e.firstName} ${e.lastName}` }))}
            />
            <Input label="Requisition ID (Optional)" value={formData.requisitionId} onChange={(e) => setFormData({ ...formData, requisitionId: e.target.value })} />
          </div>

          <div style={{ padding: "16px", backgroundColor: "var(--color-background)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)", display: "flex", flexDirection: "column", gap: "12px" }}>
            <h3>Items to Return</h3>
            {retItems.map((item, index) => (
              <div key={index} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ flex: 1 }}>
                  <Select
                    required
                    value={item.partItemId}
                    onChange={(e) => {
                      const newItems = [...retItems];
                      newItems[index].partItemId = e.target.value;
                      setRetItems(newItems);
                    }}
                    options={parts.map((p) => ({ value: p.id, label: `${p.partCode} - ${p.name}` }))}
                  />
                </div>
                <Input
                  type="number"
                  placeholder="Qty"
                  required
                  min="1"
                  value={item.quantity}
                  onChange={(e) => {
                    const newItems = [...retItems];
                    newItems[index].quantity = Number(e.target.value);
                    setRetItems(newItems);
                  }}
                  style={{ width: "100px" }}
                />
                <Button type="button" variant="danger" onClick={() => setRetItems(retItems.filter((_, i) => i !== index))}>X</Button>
              </div>
            ))}
            <Button type="button" variant="secondary" onClick={() => setRetItems([...retItems, { partItemId: "", quantity: 1 }])}>+ Add Item</Button>
          </div>

          <Input label="Remarks" value={formData.remarks} onChange={(e) => setFormData({ ...formData, remarks: e.target.value })} />

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={isSubmitting}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
