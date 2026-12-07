"use client";

import { forwardRef, useId } from "react";

interface PinFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Called once 4 digits are typed. */
  onComplete?: (value: string) => void;
  error?: boolean;
  describedBy?: string;
  autoFocus?: boolean;
}

/**
 * 4-digit PIN entry: one real numeric input (keyboard, paste, screen readers and the mobile
 * number pad all work) drawn as four cells.
 */
export const PinField = forwardRef<HTMLInputElement, PinFieldProps>(function PinField(
  { label, value, onChange, onComplete, error, describedBy, autoFocus },
  ref,
) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="font-hand text-[13px] font-bold uppercase tracking-[0.12em] text-pen">
        {label}
      </label>
      <div className="relative">
        <div className="grid grid-cols-4 gap-2" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => {
            const filled = i < value.length;
            const active = i === Math.min(value.length, 3);
            return (
              <div
                key={i}
                className={`flex h-12 items-center justify-center rounded-[8px] border-[1.5px] bg-surface shadow-surface-sm transition-colors ${
                  error ? "border-pen/60" : active ? "border-accent" : "border-border"
                }`}
              >
                {filled && <span className="h-3 w-3 rounded-full bg-accent" />}
              </div>
            );
          })}
        </div>
        <input
          ref={ref}
          id={id}
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          maxLength={4}
          value={value}
          autoFocus={autoFocus}
          data-autofocus={autoFocus ? true : undefined}
          aria-invalid={error || undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
            onChange(digits);
            if (digits.length === 4) onComplete?.(digits);
          }}
          className="absolute inset-0 h-full w-full cursor-text rounded-[8px] opacity-0 focus-visible:outline-none"
        />
      </div>
    </div>
  );
});
