import { useEffect, useState } from "react";
import ModalOverlay from "./ModalOverlay";

export default function ReportEventModal({ open, eventTitle, onClose, onSubmit }) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit(reason.trim());
      onClose();
    } catch {
      return;
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalOverlay open={open} onClose={onClose} labelledBy="report-dialog-title">
      <h2 id="report-dialog-title" className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
        Обращение модераторам
      </h2>
      {eventTitle && <p className="mt-1 text-sm font-medium text-zinc-700 dark:text-zinc-300">{eventTitle}</p>}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label htmlFor="report-reason" className="form-label mb-1 block">
            Что нарушено в карточке
          </label>
          <textarea
            id="report-reason"
            name="reason"
            className="input-field"
            rows={3}
            maxLength={1000}
            required
            placeholder="Укажите неточность в адресе, рекламу или нарушение правил"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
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
            {submitting ? "Отправка…" : "Отправить"}
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
}
