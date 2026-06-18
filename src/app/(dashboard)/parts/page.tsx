"use client";

import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import Table, { ColumnDef } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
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
        throw new Error(data.message || "Failed to create part");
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
    { header: "Part Code", key: "partCode" },
    { header: "Name", key: "name" },
    { header: "Description", key: "description" },
    {
      header: "Quantity",
      key: "quantity",
      cell: (item) => {
        const isLowStock = item.quantity <= item.minQuantity;
        return (
          <div className="flex items-center gap-2">
            <span>{item.quantity} {item.unit}</span>
            {isLowStock && <Badge variant="warning">Low Stock</Badge>}
          </div>
        );
      },
    },
    { header: "Price", key: "price", cell: (item) => `฿${item.price}` },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row gap-4 md:justify-between md:items-center">
        <h1 className="text-2xl font-semibold text-text">Parts Inventory</h1>
        <Button onClick={() => setIsModalOpen(true)}>+ Add Part</Button>
      </div>

      <div className="bg-surface rounded-xl shadow-sm p-6 border border-border">
        {isLoading ? (
          <p>Loading parts...</p>
        ) : (
          <Table
            data={parts}
            columns={columns}
            keyExtractor={(item) => item.id}
            emptyMessage="No part items found. Click 'Add Part' to create one."
          />
        )}
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Part"
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <div className="text-danger font-medium text-sm">{error}</div>}
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Part Code *"
              name="partCode"
              required
              value={formData.partCode}
              onChange={handleInputChange}
            />
            <Input
              label="Part Name *"
              name="name"
              required
              value={formData.name}
              onChange={handleInputChange}
            />
          </div>
          
          <Input
            label="Description"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Unit (e.g. pcs, box) *"
              name="unit"
              required
              value={formData.unit}
              onChange={handleInputChange}
            />
            <Input
              label="Price (฿)"
              name="price"
              type="number"
              step="0.01"
              value={formData.price}
              onChange={handleInputChange}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Initial Quantity"
              name="quantity"
              type="number"
              value={formData.quantity}
              onChange={handleInputChange}
            />
            <Input
              label="Min Quantity (Alert)"
              name="minQuantity"
              type="number"
              value={formData.minQuantity}
              onChange={handleInputChange}
            />
          </div>

          <div className="mt-4 flex flex-col md:flex-row gap-3 md:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Save Part
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
