import React, { forwardRef } from "react";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = "", id, ...props }, ref) => {
    // Generate a default ID if none is provided but a label exists
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className={`flex flex-col gap-1.5 ${className}`}>
        {label && <label htmlFor={inputId} className="text-[0.875rem] font-medium text-text">{label}</label>}
        <input
          id={inputId}
          ref={ref}
          className={`w-full px-3 py-2 rounded-md border bg-surface text-text text-sm outline-none transition-colors duration-200 placeholder:text-gray-400 
            ${error ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20' : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/20 hover:border-primary/80'}`}
          {...props}
        />
        {error && <span role="alert" className="text-xs text-danger font-medium mt-1">{error}</span>}
      </div>
    );
  }
);

Input.displayName = "Input";
export default Input;
