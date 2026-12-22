import { useEffect, useState } from "react";
import { sendPhoneVerificationCode, verifyPhoneCode } from "../api";
import { fieldErrorClass } from "../utils";
import ModalOverlay from "./ModalOverlay";

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function PhoneVerifyModal({
  open,
  token,
  initialPhone = "",
  onClose,
  onVerified,
  showToast
}) {
  const [phone, setPhone] = useState(initialPhone);
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setPhone(initialPhone || "");
      setCodeSent(false);
      setCode("");
      setDemoCode("");
      setSecondsLeft(0);
      setError("");
    }
  }, [open, initialPhone]);

  useEffect(() => {
    if (!open || !codeSent || secondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [open, codeSent, secondsLeft]);

  async function handleSendCode(event) {
    event?.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await sendPhoneVerificationCode(token, phone.trim());
      setPhone(res.phone || phone.trim());
      setDemoCode(res.demoSmsCode || "");
      setSecondsLeft(res.expiresInSeconds || 180);
      setCodeSent(true);
      setCode("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(event) {
    event.preventDefault();
    if (!/^\d{4}$/.test(code.trim())) {
      setError("Введите 4-значный код из SMS");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await verifyPhoneCode(token, code.trim());
      showToast?.("Номер телефона подтверждён", "success");
      onVerified?.(res);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ModalOverlay open={open} onClose={onClose} labelledBy="phone-verify-dialog-title">
      <h2 id="phone-verify-dialog-title" className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
        Подтверждение номера телефона
      </h2>
      <p className="mt-1 text-xs text-muted">
        Верификация номера необходима для подачи заявок на публикацию событий.
      </p>

      {!codeSent ? (
        <form onSubmit={handleSendCode} className="mt-4 space-y-3">
          <div>
            <label htmlFor="verify-modal-phone" className="form-label mb-1 block">
              Мобильный телефон
            </label>
            <input
              id="verify-modal-phone"
              type="tel"
              autoComplete="tel"
              required
              autoFocus
              className={`input-field tabular-nums ${fieldErrorClass(Boolean(error))}`}
              placeholder="+7 910 954-12-30"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (error) setError("");
              }}
            />
            {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn-secondary text-xs" onClick={onClose}>
              Отмена
            </button>
            <button type="submit" disabled={loading} className="btn-primary text-xs">
              {loading ? "Отправка…" : "Получить SMS-код"}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="mt-4 space-y-3">
          {demoCode && (
            <div className="surface-muted flex items-center justify-between px-3 py-2 text-xs">
              <span className="text-muted">Тестовый SMS-шлюз:</span>
              <code className="font-semibold tabular-nums text-terracotta dark:text-orange-400">
                {demoCode}
              </code>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="verify-modal-code" className="form-label">
                4-значный код
              </label>
              <span className="text-xs tabular-nums text-muted">
                {secondsLeft > 0 ? formatTimer(secondsLeft) : "Код истёк"}
              </span>
            </div>
            <input
              id="verify-modal-code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              required
              autoFocus
              disabled={secondsLeft <= 0}
              className={`input-field text-center text-base font-semibold tracking-widest tabular-nums ${fieldErrorClass(Boolean(error))}`}
              placeholder="0000"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, "").slice(0, 4));
                if (error) setError("");
              }}
            />
            {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleSendCode}
              className="text-xs font-medium text-terracotta hover:underline dark:text-orange-400"
            >
              Отправить код повторно
            </button>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary text-xs" onClick={onClose}>
                Отмена
              </button>
              <button
                type="submit"
                disabled={loading || secondsLeft <= 0}
                className="btn-primary text-xs"
              >
                {loading ? "Проверка…" : "Подтвердить"}
              </button>
            </div>
          </div>
        </form>
      )}
    </ModalOverlay>
  );
}
