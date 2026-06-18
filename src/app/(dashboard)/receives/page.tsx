"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { format } from "date-fns";

export default function ReceivesPage() {
  const [data, setData] = useState<any[]>([]);
  const [parts, setParts] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    documentNo: `REC-${Date.now()}`,
    supplierName: "",
    poNumber: "",
    receiverId: "",
    remarks: "",
  });

  const [reqItems, setReqItems] = useState([{ partItemId: "", quantity: 1, unitPrice: 0 }]);

  const fetchData = async () => {
    try {
      const [recRes, partRes, empRes] = await Promise.all([
        fetch("/api/receives"),
        fetch("/api/parts"),
        fetch("/api/employees"),
      ]);

      if (recRes.ok) setData(await recRes.json());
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

    try {
      const res = await fetch("/api/receives", {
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
        setFormData({ documentNo: `REC-${Date.now()}`, supplierName: "", poNumber: "", receiverId: "", remarks: "" });
        setReqItems([{ partItemId: "", quantity: 1, unitPrice: 0 }]);
      } else {
        alert("Error creating receive document");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    { header: "Doc No", key: "documentNo" },
    { 
      header: "Date", 
      key: "receiveDate",
      cell: (item) => format(new Date(item.receiveDate), "dd/MM/yyyy HH:mm")
    },
    { header: "Supplier", key: "supplierName" },
    { header: "PO Number", key: "poNumber" },
    { 
      header: "Receiver", 
      key: "receiver",
      cell: (item) => `${item.receiver?.firstName || ""} ${item.receiver?.lastName || ""}`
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
        <h1 className="text-2xl font-semibold text-text">Receives (รับอะไหล่เข้า)</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ New Receive</Button>
      </div>

      <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
        {isLoading ? <p>Loading...</p> : <Table data={data} columns={columns} keyExtractor={(item) => item.id} />}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Receive Parts">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col md:grid md:grid-cols-2 gap-4">
            <Input label="Document No *" required value={formData.documentNo} onChange={(e) => setFormData({ ...formData, documentNo: e.target.value })} />
            <Select
              label="Receiver *"
              required
              value={formData.receiverId}
              onChange={(e) => setFormData({ ...formData, receiverId: e.target.value })}
              options={employees.map((e) => ({ value: e.id, label: `${e.firstName} ${e.lastName}` }))}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Input label="Supplier Name" value={formData.supplierName} onChange={(e) => setFormData({ ...formData, supplierName: e.target.value })} />
            <Input label="PO Number" value={formData.poNumber} onChange={(e) => setFormData({ ...formData, poNumber: e.target.value })} />
          </div>

          <div style={{ padding: "16px", backgroundColor: "var(--color-background)", borderRadius: "var(--radius-md)", border: "1px solid var(--color-border)", display: "flex", flexDirection: "column", gap: "12px" }}>
            <h3>Items to Receive</h3>
            {reqItems.map((item, index) => (
              <div key={index} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <div style={{ flex: 1 }}>
                  <Select
                    required
                    value={item.partItemId}
                    onChange={(e) => {
                      const newItems = [...reqItems];
                      newItems[index].partItemId = e.target.value;
                      setReqItems(newItems);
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
                    const newItems = [...reqItems];
                    newItems[index].quantity = Number(e.target.value);
                    setReqItems(newItems);
                  }}
                  style={{ width: "80px" }}
                />
                <Input
                  type="number"
                  placeholder="Price/Unit"
                  min="0"
                  step="0.01"
                  value={item.unitPrice}
                  onChange={(e) => {
                    const newItems = [...reqItems];
                    newItems[index].unitPrice = Number(e.target.value);
                    setReqItems(newItems);
                  }}
                  style={{ width: "100px" }}
                />
                <Button type="button" variant="danger" onClick={() => setReqItems(reqItems.filter((_, i) => i !== index))}>X</Button>
              </div>
            ))}
            <Button type="button" variant="secondary" onClick={() => setReqItems([...reqItems, { partItemId: "", quantity: 1, unitPrice: 0 }])}>+ Add Item</Button>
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
