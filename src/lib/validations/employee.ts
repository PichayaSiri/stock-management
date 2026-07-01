import { z } from "zod";

export const employeeSchema = z.object({
  id: z.number().optional(),
  username: z.string().min(1, "กรุณากรอกชื่อผู้ใช้งาน"),
  password: z.string().min(6, "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร").optional().or(z.literal("")),
  firstName: z.string().min(1, "กรุณากรอกชื่อจริง"),
  lastName: z.string().min(1, "กรุณากรอกนามสกุล"),
  roleId: z.number().min(1, "กรุณาเลือกสิทธิ์การใช้งาน"),
  imageUrl: z.string().optional().nullable(),
});

export const createEmployeeSchema = employeeSchema.refine((data) => !!data.password && data.password.length > 0, {
  message: "กรุณากรอกรหัสผ่าน",
  path: ["password"],
});

export const updateEmployeeSchema = employeeSchema;

export type EmployeeFormData = z.infer<typeof employeeSchema>;

export interface EmployeeData {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  roleId: number | null;
  imageUrl: string | null;
  role: { name: string } | null;
}
