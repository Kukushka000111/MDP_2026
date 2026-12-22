import { useEffect, useState } from "react";
import {
  checkAuthAvailability,
  register,
  sendPhoneVerificationCode,
  verifyPhoneCode
} from "../api";
import { PAGES } from "../constants";
import { fieldErrorClass } from "../utils";
import { validateRegisterForm } from "../validation/userValidation";
import PasswordInput from "./PasswordInput";
import PasswordStrengthHints from "./PasswordStrengthHints";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function RegisterPage({ onSuccess, onNavigate, showToast }) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: ""
  });
  const [errors, setErrors] = useState({});
  const [availability, setAvailability] = useState({ email: null, phone: null });
  const [submitting, setSubmitting] = useState(false);

  const [pendingSession, setPendingSession] = useState(null);
  const [smsCode, setSmsCode] = useState("");
  const [demoCode, setDemoCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [codeError, setCodeError] = useState("");
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    const email = form.email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(email)) {
      setAvailability((prev) => ({ ...prev, email: null }));
      return undefined;
    }
    const timer = setTimeout(async () => {
      const result = await checkAuthAvailability("email", email);
      setAvailability((prev) => ({ ...prev, email: result.available }));
    }, 350);
    return () => clearTimeout(timer);
  }, [form.email]);

  useEffect(() => {
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setAvailability((prev) => ({ ...prev, phone: null }));
      return undefined;
    }
    const timer = setTimeout(async () => {
      const result = await checkAuthAvailability("phone", form.phone);
      setAvailability((prev) => ({ ...prev, phone: result.available }));
    }, 350);
    return () => clearTimeout(timer);
  }, [form.phone]);

  useEffect(() => {
    if (!pendingSession || secondsLeft <= 0) return undefined;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [pendingSession, secondsLeft]);

  async function handleRegisterSubmit(event) {
    event.preventDefault();
    const nextErrors = validateRegisterForm(form, availability);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast(Object.values(nextErrors)[0], "error");
      return;
    }

    setSubmitting(true);
    try {
      const result = await register({
        fullName: form.fullName.trim().replace(/\s+/g, " "),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password
      });
      setPendingSession({ token: result.token, user: result.user });
      setDemoCode(result.demoSmsCode || "");
      setSecondsLeft(result.expiresInSeconds || 180);
      setSmsCode("");
      setCodeError("");
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifySubmit(event) {
    event.preventDefault();
    if (!pendingSession) return;
    if (!/^\d{4}$/.test(smsCode.trim())) {
      setCodeError("Введите 4-значный код из SMS");
      return;
    }

    setVerifying(true);
    setCodeError("");
    try {
      const verified = await verifyPhoneCode(pendingSession.token, smsCode.trim());
      onSuccess({
        token: pendingSession.token,
        user: verified.user
      });
    } catch (error) {
      setCodeError(error.message);
    } finally {
      setVerifying(false);
    }
  }

  async function handleResendCode() {
    if (!pendingSession) return;
    try {
      const res = await sendPhoneVerificationCode(pendingSession.token, pendingSession.user.phone);
      setDemoCode(res.demoSmsCode || "");
      setSecondsLeft(res.expiresInSeconds || 180);
      setSmsCode("");
      setCodeError("");
      showToast("Новый SMS-код отправлен", "success");
    } catch (error) {
      showToast(error.message, "error");
    }
  }

  if (pendingSession) {
    return (
      <section className="card-surface mx-auto my-6 w-full max-w-md p-6 sm:p-7">
        <h1 className="section-heading text-xl">Подтверждение номера</h1>
        <p className="mt-1.5 text-sm text-muted">
          Мы отправили одноразовый 4-значный код на номер{" "}
          <strong className="font-medium text-zinc-900 dark:text-zinc-100">
            {pendingSession.user.phone}
          </strong>
        </p>

        {demoCode && (
          <div className="surface-muted mt-4 flex items-center justify-between px-3.5 py-2.5 text-xs">
            <span className="text-muted">Тестовый SMS-шлюз:</span>
            <code className="font-semibold tabular-nums text-terracotta dark:text-orange-400">
              {demoCode}
            </code>
          </div>
        )}

        <form onSubmit={handleVerifySubmit} className="mt-4 space-y-4" noValidate>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="sms-code-input" className="form-label">
                Код из SMS
              </label>
              <span className="text-xs tabular-nums text-muted">
                {secondsLeft > 0 ? `Действует ${formatTimer(secondsLeft)}` : "Срок кода истёк"}
              </span>
            </div>
            <input
              id="sms-code-input"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={4}
              pattern="\d{4}"
              required
              autoFocus
              disabled={secondsLeft <= 0}
              className={`input-field text-center text-lg font-semibold tracking-widest tabular-nums ${fieldErrorClass(Boolean(codeError))}`}
              placeholder="0000"
              value={smsCode}
              onChange={(e) => {
                setSmsCode(e.target.value.replace(/\D/g, "").slice(0, 4));
                if (codeError) setCodeError("");
              }}
            />
            {codeError && <p className="mt-1 text-xs text-rose-600">{codeError}</p>}
          </div>

          {secondsLeft > 0 ? (
            <button
              type="submit"
              disabled={verifying}
              className="btn-primary w-full py-2.5"
            >
              {verifying ? "Проверка…" : "Подтвердить номер и войти"}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleResendCode}
              className="btn-primary w-full py-2.5"
            >
              Отправить код повторно
            </button>
          )}
        </form>

        <div className="mt-4 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={handleResendCode}
            className="font-medium text-terracotta hover:underline dark:text-orange-400"
          >
            Отправить новый код
          </button>
          <button
            type="button"
            onClick={() => onSuccess(pendingSession)}
            className="text-muted hover:text-zinc-900 dark:hover:text-zinc-200"
          >
            Подтвердить позже
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="card-surface mx-auto my-6 w-full max-w-md p-6 sm:p-7">
      <h1 className="section-heading mb-5 text-xl">Регистрация</h1>

      <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="reg-fullname" className="form-label mb-1 block">
            Имя и фамилия
          </label>
          <input
            id="reg-fullname"
            name="fullName"
            type="text"
            required
            autoComplete="name"
            enterKeyHint="next"
            aria-invalid={errors.fullName ? "true" : undefined}
            className={`input-field ${fieldErrorClass(Boolean(errors.fullName))}`}
            placeholder="Алексей Смирнов"
            value={form.fullName}
            onChange={(e) => {
              const val = e.target.value;
              setForm((p) => ({ ...p, fullName: val }));
              if (errors.fullName) setErrors((p) => ({ ...p, fullName: "" }));
            }}
          />
          {errors.fullName && <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="reg-email" className="form-label mb-1 block">
            Электронная почта
          </label>
          <input
            id="reg-email"
            name="email"
            type="email"
            required
            autoComplete="username"
            spellCheck={false}
            enterKeyHint="next"
            aria-invalid={errors.email || availability.email === false ? "true" : undefined}
            className={`input-field ${fieldErrorClass(Boolean(errors.email || availability.email === false))}`}
            placeholder="smirnov@yandex.ru"
            value={form.email}
            onChange={(e) => {
              const val = e.target.value;
              setForm((p) => ({ ...p, email: val }));
              if (errors.email) setErrors((p) => ({ ...p, email: "" }));
            }}
          />
          {(errors.email || availability.email === false) && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.email || "Пользователь с таким email уже зарегистрирован"}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="reg-phone" className="form-label mb-1 block">
            Номер телефона
          </label>
          <input
            id="reg-phone"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            enterKeyHint="next"
            aria-invalid={errors.phone || availability.phone === false ? "true" : undefined}
            className={`input-field tabular-nums ${fieldErrorClass(Boolean(errors.phone || availability.phone === false))}`}
            placeholder="+7 910 954-12-30"
            value={form.phone}
            onChange={(e) => {
              const val = e.target.value;
              setForm((p) => ({ ...p, phone: val }));
              if (errors.phone) setErrors((p) => ({ ...p, phone: "" }));
            }}
          />
          {(errors.phone || availability.phone === false) && (
            <p className="mt-1 text-xs text-rose-600">
              {errors.phone || "Этот номер уже подтверждён в другом аккаунте"}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="reg-password" className="form-label mb-1 block">
            Пароль
          </label>
          <PasswordInput
            id="reg-password"
            name="password"
            required
            hasError={Boolean(errors.password)}
            value={form.password}
            onChange={(e) => {
              const val = e.target.value;
              setForm((p) => ({ ...p, password: val }));
              if (errors.password) setErrors((p) => ({ ...p, password: "" }));
            }}
            autoComplete="new-password"
          />
          <PasswordStrengthHints password={form.password} />
          {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-2.5"
        >
          {submitting ? "Отправка кода…" : "Продолжить и получить SMS-код"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        Уже зарегистрированы?{" "}
        <button
          type="button"
          className="font-medium text-terracotta hover:underline dark:text-orange-400"
          onClick={() => onNavigate(PAGES.LOGIN)}
        >
          Войти
        </button>
      </p>
    </section>
  );
}
