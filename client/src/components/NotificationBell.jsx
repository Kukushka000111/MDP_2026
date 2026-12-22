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
        className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors duration-150 hover:bg-surface-muted hover:text-ink dark:text-[#A8A59E] dark:hover:bg-[#262623] dark:hover:text-[#F4F3EF]"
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
          <span className="absolute right-0.5 top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-terracotta px-1 text-[10px] font-semibold tabular-nums text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-[1100] mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-line bg-surface shadow-lg shadow-ink/5 dark:border-[#2F2F2B] dark:bg-[#1A1A18]">
          <div className="flex items-center justify-between border-b border-line px-4 py-3 dark:border-[#2F2F2B]">
            <p className="font-display text-sm font-semibold text-ink dark:text-[#F4F3EF]">Уведомления</p>
            {unreadCount > 0 && (
              <button
                type="button"
                className="text-xs font-medium text-terracotta hover:underline"
                onClick={handleMarkAll}
              >
                Прочитать все
              </button>
            )}
          </div>
          <ul className="custom-scrollbar max-h-80 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-4 py-6 text-center text-sm text-muted">Новых уведомлений нет</li>
            )}
            {items.map((item) => (
              <li
                key={item.id}
                className={`border-b border-line/70 px-4 py-3 text-sm last:border-0 dark:border-[#2F2F2B] ${
                  item.read_at ? "bg-surface dark:bg-[#1A1A18]" : "bg-terracotta-soft/70 dark:bg-terracotta/15"
                }`}
              >
                <p className="font-medium text-ink dark:text-[#F4F3EF]">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-muted dark:text-[#A8A59E]">{item.body}</p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <span className="text-[11px] tabular-nums text-ink-muted/80">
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
                      className="text-xs font-medium text-terracotta hover:underline"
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
