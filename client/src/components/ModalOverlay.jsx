import { useEffect, useRef } from "react";

export default function ModalOverlay({ open, onClose, labelledBy, children }) {
  const dialogRef = useRef(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;

    if (open) {
      document.body.classList.add("modal-open");
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
      document.body.classList.remove("modal-open");
    }

    return () => {
      document.body.classList.remove("modal-open");
    };
  }, [open]);

  function isOutside(event) {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left
      || event.clientX > rect.right
      || event.clientY < rect.top
      || event.clientY > rect.bottom
    );
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      className="m-auto w-full max-w-md rounded-2xl border border-line bg-surface p-0 text-ink shadow-xl shadow-ink/10 backdrop:bg-ink/40 dark:border-[#2F2F2B] dark:bg-[#1A1A18] dark:text-[#F4F3EF]"
      onClose={() => {
        document.body.classList.remove("modal-open");
        if (open) onClose?.();
      }}
      onPointerDown={(event) => {
        pressedOutsideRef.current = isOutside(event);
      }}
      onPointerUp={(event) => {
        if (pressedOutsideRef.current && isOutside(event)) {
          dialogRef.current?.close();
        }
        pressedOutsideRef.current = false;
      }}
    >
      {open ? <div className="p-6">{children}</div> : null}
    </dialog>
  );
}
