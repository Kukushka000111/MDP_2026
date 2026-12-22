import { useEffect, useState } from "react";
import ModalOverlay from "./ModalOverlay";

export default function AttendApplyModal({ open, eventTitle, onClose, onSubmit }) {
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) setMessage("");
  }, [open]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(message.trim());
      setMessage("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalOverlay open={open} onClose={onClose} labelledBy="attend-dialog-title">
      <h2 id="attend-dialog-title" className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
        Запись на мероприятие
      </h2>
      {eventTitle && <p className="mt-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">{eventTitle}</p>}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label htmlFor="attend-message" className="form-label mb-1 block">
            Комментарий для организатора (необязательно)
          </label>
          <textarea
            id="attend-message"
            name="message"
            className="input-field"
            rows={3}
            maxLength={500}
            placeholder="Например: приду вдвоём или уточню наличие инвентаря"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            autoFocus
          />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-secondary text-xs" onClick={onClose}>
            Отмена
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn-primary text-xs"
          >
            {submitting ? "Отправка…" : "Отправить заявку"}
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
}
