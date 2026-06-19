import React, { forwardRef, useState, useEffect } from "react";

interface DateInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label?: string;
  error?: string;
  value?: string;
  onChange?: (value: string) => void;
}

const DateInput = forwardRef<HTMLInputElement, DateInputProps>(
  ({ label, error, value, onChange, className = "", id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    
    const [displayValue, setDisplayValue] = useState(value || "");

    useEffect(() => {
      if (value !== undefined) {
        setDisplayValue(value);
      }
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let val = e.target.value.replace(/\D/g, ""); // Remove non-digits
      if (val.length > 8) {
        val = val.substring(0, 8);
      }

      let formatted = val;
      if (val.length > 4) {
        formatted = `${val.substring(0, 2)}/${val.substring(2, 4)}/${val.substring(4)}`;
      } else if (val.length > 2) {
        formatted = `${val.substring(0, 2)}/${val.substring(2)}`;
      }

      setDisplayValue(formatted);
      if (onChange) {
        onChange(formatted);
      }
    };

    return (
      <div className={`flex flex-col gap-1.5 ${className}`}>
        {label && <label htmlFor={inputId} className="text-[0.875rem] font-medium text-text">{label}</label>}
        <input
          id={inputId}
          ref={ref}
          type="text"
          placeholder="DD/MM/YYYY"
          value={displayValue}
          onChange={handleChange}
          className={`w-full px-3 py-2 rounded-md border bg-surface text-text text-sm outline-none transition-colors duration-200 placeholder:text-gray-400 
            ${error ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20' : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/20 hover:border-primary/80'}`}
          {...props}
        />
        {error && <span className="text-xs text-danger font-medium mt-1">{error}</span>}
      </div>
    );
  }
);

DateInput.displayName = "DateInput";
export default DateInput;
