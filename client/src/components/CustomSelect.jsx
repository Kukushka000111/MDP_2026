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
        className={`flex w-full items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-left text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-950 ${
          hasError
            ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
            : open
              ? "border-blue-600 ring-2 ring-blue-600/15 dark:border-blue-500"
              : "border-zinc-300 hover:border-zinc-400 focus:border-blue-600 focus:ring-blue-600/15 dark:border-zinc-700 dark:hover:border-zinc-600"
        } ${buttonClassName}`}
      >
        <span
          className={`truncate ${
            selected && selected.value !== ""
              ? "text-zinc-900 dark:text-zinc-100"
              : "text-zinc-500 dark:text-zinc-400"
          }`}
        >
          {selected ? selected.label : placeholder}
        </span>
        <IconChevronDown
          className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-150 ${
            open ? "rotate-180 text-blue-600 dark:text-blue-400" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className="custom-scrollbar absolute left-0 right-0 z-[1300] mt-1.5 max-h-64 min-w-[180px] overflow-y-auto rounded-xl border border-zinc-200 bg-white p-1 shadow-xl shadow-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-900 dark:shadow-black/40"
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
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
                    isSelected
                      ? "bg-blue-50 font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                      : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <IconCheck className="h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
