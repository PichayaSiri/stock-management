import React, { forwardRef } from "react";

interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: SelectOption[];
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className = "", id, ...props }, ref) => {
    const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className={`flex flex-col gap-1.5 ${className}`}>
        {label && <label htmlFor={selectId} className="text-[0.875rem] font-medium text-text">{label}</label>}
        <select
          id={selectId}
          ref={ref}
          className={`w-full px-3 py-2 rounded-md border bg-surface text-text text-sm outline-none transition-colors duration-200 cursor-pointer 
            ${error ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20' : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/20 hover:border-primary/80'}`}
          {...props}
        >
          <option value="" disabled hidden>
            Select an option
          </option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {error && <span className="text-xs text-danger font-medium mt-1">{error}</span>}
      </div>
    );
  }
);

Select.displayName = "Select";
export default Select;
