import { z } from "zod";

export const receiveItemSchema = z.object({
  isNew: z.boolean(),
  partItemId: z.string().optional().nullable(),
  partCode: z.string().optional().nullable(),
  name: z.string().optional().nullable(),
  unit: z.string().optional().nullable(),
  quantity: z.number().min(1, "จำนวนต้องมากกว่า 0"),
  unitPrice: z.number().min(0, "ราคาต้องไม่ติดลบ"),
}).refine(data => {
  if (data.isNew) {
    return !!data.partCode && !!data.name && !!data.unit;
  } else {
    return !!data.partItemId;
  }
}, {
  message: "กรุณากรอกข้อมูลอะไหล่ให้ครบถ้วน",
  path: ["partItemId"], // attach error to partItemId
});

export const receiveSchema = z.object({
  documentNo: z.string().min(1, "กรุณากรอกเลขที่เอกสาร"),
  supplierName: z.string().optional().nullable(),
  poNumber: z.string().optional().nullable(),
  receiverId: z.string().min(1, "กรุณาเลือกผู้รับเข้า"),
  remarks: z.string().optional().nullable(),
  items: z.array(receiveItemSchema).min(1, "กรุณาเพิ่มอย่างน้อย 1 รายการ"),
});

export type ReceiveFormData = z.infer<typeof receiveSchema>;
export type ReceiveItemFormData = z.infer<typeof receiveItemSchema>;
