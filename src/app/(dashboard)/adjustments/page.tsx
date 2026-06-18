"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { format } from "date-fns";

export default function AdjustmentsPage() {
  const [data, setData] = useState<any[]>([]);
  const [parts, setParts] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    documentNo: `ADJ-${Date.now()}`,
    partItemId: "",
    adjusterId: "",
    newQuantity: 0,
    reason: "",
  });

  const fetchData = async () => {
    try {
      const [adjRes, partRes, empRes] = await Promise.all([
        fetch("/api/adjustments"),
        fetch("/api/parts"),
        fetch("/api/employees"),
      ]);

      if (adjRes.ok) setData(await adjRes.json());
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
      const res = await fetch("/api/adjustments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        await fetchData();
        setIsModalOpen(false);
        setFormData({ documentNo: `ADJ-${Date.now()}`, partItemId: "", adjusterId: "", newQuantity: 0, reason: "" });
      } else {
        setError("Error creating adjustment");
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    { header: "Doc No", key: "documentNo" },
    { 
      header: "Date", 
      key: "adjustmentDate",
      cell: (item) => format(new Date(item.adjustmentDate), "dd/MM/yyyy HH:mm")
    },
    { 
      header: "Part", 
      key: "part",
      cell: (item) => item.partItem ? `${item.partItem.partCode} - ${item.partItem.name}` : "-"
    },
    { header: "Old Qty", key: "oldQuantity" },
    { header: "New Qty", key: "newQuantity" },
    { 
      header: "Adjuster", 
      key: "adjuster",
      cell: (item) => `${item.adjuster?.firstName || ""} ${item.adjuster?.lastName || ""}`
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">Adjustments Management</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ Add Adjustment</Button>
      </div>

      <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
        {isLoading ? <p>Loading...</p> : <Table data={data} columns={columns} keyExtractor={(item) => item.id} />}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Add Adjustment">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          <div className="flex flex-col md:grid md:grid-cols-2 gap-4">
            <Input label="Document No *" required value={formData.documentNo} onChange={(e) => setFormData({ ...formData, documentNo: e.target.value })} />
            <Select
              label="Adjuster *"
              required
              value={formData.adjusterId}
              onChange={(e) => setFormData({ ...formData, adjusterId: e.target.value })}
              options={employees.map((e) => ({ value: e.id, label: `${e.firstName} ${e.lastName}` }))}
            />
          </div>

          <Select
            label="Part Item *"
            required
            value={formData.partItemId}
            onChange={(e) => setFormData({ ...formData, partItemId: e.target.value })}
            options={parts.map((p) => ({ value: p.id, label: `${p.partCode} - ${p.name} (Current Qty: ${p.quantity})` }))}
          />

          <Input
            label="New Quantity *"
            required
            type="number"
            min="0"
            value={formData.newQuantity}
            onChange={(e) => setFormData({ ...formData, newQuantity: Number(e.target.value) })}
          />

          <Input label="Reason" required value={formData.reason} onChange={(e) => setFormData({ ...formData, reason: e.target.value })} />

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={isSubmitting}>Save</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
