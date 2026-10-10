"use client";

import { forwardRef, useId, type InputHTMLAttributes, type TextareaHTMLAttributes, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface FieldShellProps {
  label?: string;
  hint?: string;
  error?: string;
  id: string;
  children: React.ReactNode;
  required?: boolean;
}

function FieldShell({ label, hint, error, id, children, required }: FieldShellProps) {
  return (
    <div className="w-full">
      {label && (
        <label htmlFor={id} className="label-base">
          {label}
          {required && <span className="ml-0.5 text-gold-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-danger-500" role="alert">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-500">{hint}</p>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, hint, error, id, required, ...props }, ref) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
      <FieldShell label={label} hint={hint} error={error} id={inputId} required={required}>
        <input
          ref={ref}
          id={inputId}
          className={cn("input-base", error && "border-danger-600 focus:border-danger-600 focus:ring-danger-600", className)}
          required={required}
          {...props}
        />
      </FieldShell>
    );
  },
);
Input.displayName = "Input";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, hint, error, id, required, ...props }, ref) => {
    const autoId = useId();
    const textareaId = id ?? autoId;
    return (
      <FieldShell label={label} hint={hint} error={error} id={textareaId} required={required}>
        <textarea
          ref={ref}
          id={textareaId}
          className={cn("input-base h-auto min-h-24 resize-y py-2.5", error && "border-danger-600 focus:border-danger-600 focus:ring-danger-600", className)}
          required={required}
          {...props}
        />
      </FieldShell>
    );
  },
);
Textarea.displayName = "Textarea";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options?: { value: string; label: string }[];
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, hint, error, id, required, options = [], children, ...props }, ref) => {
    const autoId = useId();
    const selectId = id ?? autoId;
    return (
      <FieldShell label={label} hint={hint} error={error} id={selectId} required={required}>
        <select
          ref={ref}
          id={selectId}
          className={cn("input-base appearance-none bg-no-repeat pr-9 [background-position:right_0.75rem_center]", error && "border-danger-600", className)}
          required={required}
          {...props}
        >
          {options.length > 0
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>
      </FieldShell>
    );
  },
);
Select.displayName = "Select";
