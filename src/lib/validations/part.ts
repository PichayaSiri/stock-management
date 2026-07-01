import { z } from "zod";

export const partSchema = z.object({
  partCode: z.string().min(1, "กรุณากรอกรหัสอะไหล่"),
  name: z.string().min(1, "กรุณากรอกชื่ออะไหล่"),
  description: z.string().optional().nullable(),
  unit: z.string().min(1, "กรุณากรอกหน่วย"),
  quantity: z.number().min(0, "จำนวนไม่สามารถติดลบได้"),
  minQuantity: z.number().min(0, "จำนวนขั้นต่ำไม่สามารถติดลบได้"),
  price: z.string().min(1, "กรุณากรอกราคา").refine((val) => !isNaN(Number(val)) && Number(val) >= 0, {
    message: "ราคาต้องเป็นตัวเลขที่มากกว่าหรือเท่ากับ 0",
  }),
  imageUrl: z.string().optional().nullable(),
});

export type PartFormData = z.infer<typeof partSchema>;
