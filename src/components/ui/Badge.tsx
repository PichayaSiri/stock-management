import React from "react";


interface BadgeProps {
  children: React.ReactNode;
  variant?: "success" | "warning" | "danger" | "default" | "primary";
}

export default function Badge({ children, variant = "default" }: BadgeProps) {
  const baseClasses = "inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider";
  const variantClasses = {
    success: "bg-green-100 text-green-700",
    warning: "bg-yellow-100 text-yellow-700",
    danger: "bg-red-100 text-red-700",
    primary: "bg-purple-100 text-purple-700",
    default: "bg-gray-100 text-gray-700",
  };

  return (
    <span className={`${baseClasses} ${variantClasses[variant]}`}>
      {children}
    </span>
  );
}
