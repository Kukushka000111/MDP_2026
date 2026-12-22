import { useState } from "react";
import { login } from "../api";
import { PAGES } from "../constants";
import { fieldErrorClass } from "../utils";
import { validateLoginForm } from "../validation/userValidation";
import PasswordInput from "./PasswordInput";

export default function LoginPage({ onSuccess, onNavigate, showToast }) {
  const [form, setForm] = useState({ login: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = validateLoginForm(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast(Object.values(nextErrors)[0], "error");
      return;
    }

    setSubmitting(true);
    try {
      const result = await login({
        login: form.login.trim(),
        password: form.password
      });
      onSuccess(result);
    } catch (error) {
      const message = error.message || "Не удалось войти";
      setErrors({ password: message });
      showToast(message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card-surface mx-auto my-6 w-full max-w-md p-6 sm:p-7">
      <h1 className="section-heading mb-5 text-xl">Вход в аккаунт</h1>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="login-identifier" className="form-label mb-1 block">
            Email, телефон или логин
          </label>
          <input
            id="login-identifier"
            name="login"
            type="text"
            required
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="next"
            aria-invalid={errors.login ? "true" : undefined}
            className={`input-field ${fieldErrorClass(Boolean(errors.login))}`}
            placeholder="name@mail.ru или +7 910 954-12-30"
            value={form.login}
            onChange={(e) => {
              const val = e.target.value;
              setForm((p) => ({ ...p, login: val }));
              if (errors.login) setErrors((p) => ({ ...p, login: "" }));
            }}
          />
          {errors.login && <p className="mt-1 text-xs text-rose-600">{errors.login}</p>}
        </div>

        <div>
          <label htmlFor="login-password" className="form-label mb-1 block">
            Пароль
          </label>
          <PasswordInput
            id="login-password"
            name="password"
            required
            hasError={Boolean(errors.password)}
            value={form.password}
            onChange={(e) => {
              const val = e.target.value;
              setForm((p) => ({ ...p, password: val }));
              if (errors.password) setErrors((p) => ({ ...p, password: "" }));
            }}
            autoComplete="current-password"
          />
          {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-2.5"
        >
          {submitting ? "Вход…" : "Войти"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-muted">
        Ещё нет аккаунта?{" "}
        <button
          type="button"
          className="font-medium text-terracotta hover:underline dark:text-orange-400"
          onClick={() => onNavigate(PAGES.REGISTER)}
        >
          Зарегистрироваться
        </button>
      </p>
    </section>
  );
}
