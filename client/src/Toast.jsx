export default function Toast({ toasts }) {
  if (!toasts.length) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 right-4 z-[9999] flex max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto rounded-lg border px-4 py-2.5 text-sm font-medium shadow-md ${
            toast.type === "error"
              ? "border-rose-700 bg-rose-600 text-white"
              : toast.type === "success"
                ? "border-zinc-800 bg-zinc-900 text-white dark:border-zinc-700 dark:bg-zinc-800"
                : "border-zinc-200 bg-white text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          }`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
