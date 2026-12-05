"use client";

import { useRef } from "react";

interface OtpInputProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  id?: string;
}

export function OtpInput({ value, onChange, disabled = false, id = "verification-code" }: OtpInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, index) => value[index] ?? "");

  function focusIndex(index: number) {
    const clamped = Math.max(0, Math.min(5, index));
    inputsRef.current[clamped]?.focus();
    inputsRef.current[clamped]?.select();
  }

  function handleChange(index: number, raw: string) {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const nextDigits = [...digits];
      nextDigits[index] = "";
      onChange(nextDigits.join(""));
      return;
    }

    // Handle multi-digit input (e.g. mobile SMS/email autofill or paste into a single box)
    if (cleaned.length > 1) {
      const merged = (value.slice(0, index) + cleaned).replace(/\D/g, "").slice(0, 6);
      onChange(merged);
      focusIndex(Math.min(5, merged.length));
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = cleaned;
    onChange(nextDigits.join(""));
    if (index < 5) {
      focusIndex(index + 1);
    }
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace") {
      if (digits[index]) {
        const nextDigits = [...digits];
        nextDigits[index] = "";
        onChange(nextDigits.join(""));
      } else if (index > 0) {
        const nextDigits = [...digits];
        nextDigits[index - 1] = "";
        onChange(nextDigits.join(""));
        focusIndex(index - 1);
      }
      event.preventDefault();
      return;
    }
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      focusIndex(index - 1);
    } else if (event.key === "ArrowRight" && index < 5) {
      event.preventDefault();
      focusIndex(index + 1);
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    onChange(pasted);
    focusIndex(Math.min(5, pasted.length - 1));
  }

  return (
    <div className="grid grid-cols-6 gap-2" role="group" aria-label="6-digit verification code">
      {digits.map((digit, index) => {
        const isFilled = digit !== "";
        return (
          <input
            key={index}
            ref={(el) => {
              inputsRef.current[index] = el;
            }}
            id={index === 0 ? id : undefined}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            maxLength={6}
            disabled={disabled}
            value={digit}
            aria-label={`Digit ${index + 1} of 6`}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={(e) => e.target.select()}
            className={`h-12 w-full rounded-xl border text-center font-mono text-lg font-bold transition-all focus:outline-none focus:ring-2 focus:ring-[#0052FF]/20 disabled:opacity-60 ${
              isFilled
                ? "border-[#0052FF]/50 bg-white text-[#0B152B] shadow-2xs"
                : "border-[#D4E3FA] bg-[#F8FBFF] text-[#0B152B] focus:border-[#0052FF] focus:bg-white"
            }`}
          />
        );
      })}
    </div>
  );
}
