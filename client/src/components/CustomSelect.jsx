import { useEffect, useRef, useState } from "react";
import { IconCheck, IconChevronDown } from "./Icons";

export default function CustomSelect({
  id,
  value,
  onChange,
  options,
  placeholder = "Выберите значение",
  hasError = false,
  disabled = false,
  className = "",
  buttonClassName = "",
  ariaLabel
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function onOutside(event) {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const selected = options.find((opt) => String(opt.value) === String(value));

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-[10px] border bg-surface px-3.5 py-2 text-left text-sm transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#141413] ${
          hasError
            ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
            : open
              ? "border-ink ring-2 ring-ink/10 dark:border-[#F4F3EF]"
              : "border-line hover:border-line-strong focus:border-ink focus:ring-ink/10 dark:border-[#2F2F2B] dark:hover:border-[#4A4A44]"
        } ${buttonClassName}`}
      >
        <span
          className={`truncate ${
            selected && selected.value !== ""
              ? "text-ink dark:text-[#F4F3EF]"
              : "text-ink-muted dark:text-[#A8A59E]"
          }`}
        >
          {selected ? selected.label : placeholder}
        </span>
        <IconChevronDown
          className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-150 ${
            open ? "rotate-180 text-terracotta" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="custom-scrollbar absolute left-0 right-0 z-[1300] mt-1.5 max-h-64 min-w-[180px] overflow-y-auto rounded-[12px] border border-line bg-surface p-1 shadow-lg shadow-ink/10 dark:border-[#2F2F2B] dark:bg-[#1A1A18] dark:shadow-black/40"
        >
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <li key={`${opt.value}-${opt.label}`} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-[8px] px-3 py-2 text-left text-sm transition-colors duration-150 ${
                    isSelected
                      ? "bg-terracotta-soft font-medium text-terracotta dark:bg-terracotta/20 dark:text-orange-300"
                      : "text-ink hover:bg-surface-muted dark:text-[#E7E5E0] dark:hover:bg-[#262623]"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <IconCheck className="h-3.5 w-3.5 shrink-0 text-terracotta" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
