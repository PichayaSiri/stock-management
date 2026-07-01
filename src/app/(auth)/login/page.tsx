"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { loginSchema, LoginFormData } from "@/lib/validations/auth";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const handleLogin = form.handleSubmit(async (data) => {
    setError("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const resData = await res.json();

      if (!res.ok) {
        throw new Error(resData.message || "เกิดข้อผิดพลาดบางอย่าง");
      }

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  });

  return (
    <div className="flex items-center justify-center min-h-screen bg-background p-6">
      <div className="w-full max-w-[400px] bg-surface rounded-2xl shadow-md p-10 border border-border transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
        <div className="text-center mb-8">
          <div className="text-3xl font-extrabold text-primary mb-4 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-package mr-2">
              <path d="M16.5 9.4 7.5 4.21" />
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.29 7 12 12 20.71 7" />
              <line x1="12" y1="22" x2="12" y2="12" />
            </svg>
            TruckStock
          </div>
          <h1 className="text-2xl font-semibold text-text mb-2">ยินดีต้อนรับ</h1>
          <p className="text-[0.95rem] text-text-muted">เข้าสู่ระบบด้วยข้อมูลของคุณ</p>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-5">
          {error && <div className="bg-red-500/10 text-danger p-3 rounded text-sm font-medium text-center">{error}</div>}

          <Controller
            control={form.control}
            name="username"
            render={({ field, fieldState }) => (
              <Input
                label="ชื่อผู้ใช้งาน"
                type="text"
                placeholder="กรอกชื่อผู้ใช้งานของคุณ"
                error={fieldState.error?.message}
                {...field}
              />
            )}
          />

          <Controller
            control={form.control}
            name="password"
            render={({ field, fieldState }) => (
              <Input
                label="รหัสผ่าน"
                type="password"
                placeholder="กรอกรหัสผ่านของคุณ"
                error={fieldState.error?.message}
                {...field}
              />
            )}
          />

          <Button type="submit" isLoading={isLoading} className="mt-2 p-3 text-base">
            เข้าสู่ระบบ
          </Button>
        </form>
      </div>
    </div>
  );
}
