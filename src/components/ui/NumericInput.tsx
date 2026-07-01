import React, { forwardRef, useState, useEffect } from "react";

interface NumericInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label?: string;
  error?: string;
  allowDecimals?: boolean;
  value?: string | number;
  onChange?: (value: string) => void;
}

const NumericInput = forwardRef<HTMLInputElement, NumericInputProps>(
  ({ label, error, allowDecimals = false, value, onChange, className = "", id, onBlur, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);
    
    const formatWithCommas = (val: string) => {
      if (!val) return "";
      const parts = val.split(".");
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      return parts.join(".");
    };

    // Internal state to manage display value while typing
    const [displayValue, setDisplayValue] = useState(value !== undefined ? formatWithCommas(String(value)) : "");

    // Sync external value changes
    useEffect(() => {
      if (value !== undefined) {
        setDisplayValue(formatWithCommas(String(value)));
      }
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let inputValue = e.target.value.replace(/,/g, ""); // Remove commas for processing
      
      // Filter out invalid characters based on allowDecimals
      if (allowDecimals) {
        // Allow digits and a single decimal point
        inputValue = inputValue.replace(/[^0-9.]/g, "");
        const parts = inputValue.split(".");
        if (parts.length > 2) {
          inputValue = parts[0] + "." + parts.slice(1).join("");
        }
        // Limit to 2 decimal places while typing
        if (parts[1] && parts[1].length > 2) {
           inputValue = parts[0] + "." + parts[1].substring(0, 2);
        }
      } else {
        // Only allow digits
        inputValue = inputValue.replace(/[^0-9]/g, "");
      }

      setDisplayValue(formatWithCommas(inputValue));
      if (onChange) {
        onChange(inputValue);
      }
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      let rawValue = displayValue.replace(/,/g, "");
      if (allowDecimals && rawValue) {
        const parsed = parseFloat(rawValue);
        if (!isNaN(parsed)) {
          rawValue = parsed.toFixed(2);
          setDisplayValue(formatWithCommas(rawValue));
          if (onChange && rawValue !== displayValue.replace(/,/g, "")) {
            onChange(rawValue);
          }
        }
      }
      if (onBlur) {
        onBlur(e);
      }
    };

    return (
      <div className={`flex flex-col gap-1.5 ${className}`}>
        {label && <label htmlFor={inputId} className="text-[0.875rem] font-medium text-text">{label}</label>}
        <input
          id={inputId}
          ref={ref}
          type="text"
          inputMode={allowDecimals ? "decimal" : "numeric"}
          value={displayValue}
          onChange={handleChange}
          onBlur={handleBlur}
          className={`w-full px-3 py-2 rounded-md border bg-surface text-text text-right text-sm outline-none transition-colors duration-200 placeholder:text-gray-400 
            ${error ? 'border-danger focus:border-danger focus:ring-2 focus:ring-danger/20' : 'border-border focus:border-primary focus:ring-2 focus:ring-primary/20 hover:border-primary/80'}`}
          {...props}
        />
        {error && <span className="text-xs text-danger font-medium mt-1">{error}</span>}
      </div>
    );
  }
);

NumericInput.displayName = "NumericInput";
export default NumericInput;
