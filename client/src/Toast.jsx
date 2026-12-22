export default function Toast({ toasts }) {
  if (!toasts.length) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[9999] flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto rounded-[10px] border px-4 py-2.5 text-sm font-medium shadow-md shadow-ink/10 ${
            toast.type === "error"
              ? "border-rose-700 bg-rose-600 text-white"
              : toast.type === "success"
                ? "border-ink bg-ink text-white dark:border-[#3A3A36] dark:bg-[#262623]"
                : "border-line bg-surface text-ink dark:border-[#2F2F2B] dark:bg-[#1A1A18] dark:text-[#F4F3EF]"
          }`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
