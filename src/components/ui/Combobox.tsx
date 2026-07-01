import React, { useState, useRef, useEffect } from "react";

export interface ComboboxOption {
  value: string | number;
  label: string;
}

interface ComboboxProps {
  label?: string;
  error?: string;
  options: ComboboxOption[];
  value?: string | number;
  onChange?: (value: string | number) => void;
  placeholder?: string;
  className?: string;
  id?: string;
  disabled?: boolean;
}

export default function Combobox({
  label,
  error,
  options,
  value,
  onChange,
  placeholder = "Select...",
  className = "",
  id,
  disabled = false,
}: ComboboxProps) {
  const comboboxId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = options.filter((opt) =>
    opt.label.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSelect = (optionValue: string | number) => {
    if (onChange) onChange(optionValue);
    setIsOpen(false);
    setSearchTerm("");
  };

  return (
    <div ref={wrapperRef} className={`relative flex flex-col gap-1.5 ${className}`}>
      {label && <label htmlFor={comboboxId} className="text-[0.875rem] font-medium text-text">{label}</label>}
      <div
        className="relative"
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <div
          id={comboboxId}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-md border bg-surface text-text text-sm transition-colors duration-200
            ${disabled ? 'opacity-50 cursor-not-allowed bg-gray-100 dark:bg-gray-800 border-border' : 'cursor-pointer'}
            ${error && !disabled ? 'border-danger focus-within:border-danger focus-within:ring-2 focus-within:ring-danger/20' : ''}
            ${!error && !disabled ? 'border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 hover:border-primary/80' : ''}
            ${!selectedOption && !isOpen ? 'text-gray-400' : ''}`}
          tabIndex={disabled ? -1 : 0}
          onKeyDown={(e) => {
            if (disabled) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setIsOpen(!isOpen);
            }
          }}
        >
          <span className="truncate flex-1">
            {isOpen ? (
              <input
                type="text"
                className="w-full bg-transparent outline-none text-text placeholder-gray-400"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
            ) : (
              selectedOption ? selectedOption.label : placeholder
            )}
          </span>
          <svg
            className={`w-4 h-4 ml-2 flex-shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 z-50 bg-surface border border-border rounded-md shadow-lg max-h-60 overflow-y-auto">
          {filteredOptions.length === 0 ? (
            <div className="px-3 py-2 text-sm text-gray-500">No results found</div>
          ) : (
            <ul className="py-1">
              {filteredOptions.map((option) => (
                <li
                  key={option.value}
                  className={`px-3 py-2 text-sm cursor-pointer transition-colors duration-150 hover:bg-primary/10 ${value === option.value ? 'bg-primary/20 text-primary font-medium' : 'text-text'}`}
                  onClick={() => handleSelect(option.value)}
                >
                  {option.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && <span className="text-xs text-danger font-medium mt-1">{error}</span>}
    </div>
  );
}
