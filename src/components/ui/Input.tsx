import React, { forwardRef } from "react";


interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", ...props }, ref) => {
    return (
      <div className={`flex flex-col gap-1.5 ${className}`}>
        {label && <label className="text-[0.875rem] font-medium text-text">{label}</label>}
        <input
          ref={ref}
          className={`w-full px-3 py-2 rounded-md border bg-surface text-text text-sm outline-none transition-all duration-200 placeholder:text-gray-400 
            ${error ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20' : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/20 hover:border-primary'}`}
          {...props}
        />
        {error && <span className="text-xs text-danger font-medium mt-1">{error}</span>}
      </div>
    );
  }
);

Input.displayName = "Input";
export default Input;
