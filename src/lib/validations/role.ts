import { z } from "zod";

export const roleSchema = z.object({
  name: z.string().min(1, "กรุณากรอกข้อมูล"),
  description: z.string().optional().nullable(),
  permissions: z.record(
    z.string(),
    z.object({
      read: z.boolean(),
      write: z.boolean(),
      delete: z.boolean(),
    })
  ).optional(),
});

export type RoleFormData = z.infer<typeof roleSchema>;
