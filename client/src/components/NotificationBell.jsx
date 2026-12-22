import { useEffect, useRef, useState } from "react";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../api";

export default function NotificationBell({ token, showToast }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const panelRef = useRef(null);

  async function load() {
    if (!token) return;
    try {
      const data = await getNotifications(token);
      setItems(data.items || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (_error) {
      return;
    }
  }

  useEffect(() => {
    load();
    const interval = setInterval(load, 60000);
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    function onClickOutside(event) {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  if (!token) return null;

  async function handleMarkAll() {
    await markAllNotificationsRead(token);
    await load();
    showToast("Все уведомления отмечены прочитанными", "success");
  }

  async function handleRead(id) {
    await markNotificationRead(token, id);
    await load();
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Уведомления"
        title="Уведомления"
      >
        <svg
          className="h-[18px] w-[18px]"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-blue-700 px-1 text-[10px] font-medium tabular-nums text-white dark:bg-blue-500">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-[1100] mt-2 w-80 max-w-[90vw] overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center justify-between border-b border-zinc-200 px-3.5 py-2.5 dark:border-zinc-800">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Уведомления</p>
            {unreadCount > 0 && (
              <button
                type="button"
                className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
                onClick={handleMarkAll}
              >
                Прочитать все
              </button>
            )}
          </div>
          <ul className="custom-scrollbar max-h-80 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-3.5 py-6 text-center text-sm text-muted">Новых уведомлений нет</li>
            )}
            {items.map((item) => (
              <li
                key={item.id}
                className={`border-b border-zinc-100 px-3.5 py-2.5 text-sm last:border-0 dark:border-zinc-800 ${
                  item.read_at ? "bg-white dark:bg-zinc-900" : "bg-blue-50/50 dark:bg-blue-950/30"
                }`}
              >
                <p className="font-medium text-zinc-900 dark:text-zinc-100">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{item.body}</p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] tabular-nums text-zinc-400">
                    {new Date(item.created_at).toLocaleString("ru-RU", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </span>
                  {!item.read_at && (
                    <button
                      type="button"
                      className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
                      onClick={() => handleRead(item.id)}
                    >
                      Прочитано
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
