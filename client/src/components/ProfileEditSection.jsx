import { useEffect, useRef, useState } from "react";
import { updateMyProfile } from "../api";
import { fieldErrorClass, readImageFileAsDataUrl } from "../utils";
import { validatePersonName } from "../validation/userValidation";
import { IconTrash, IconUpload } from "./Icons";

export default function ProfileEditSection({ profile, token, onUpdated, onCancel, showToast }) {
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    avatarUrl: "",
    vkUrl: "",
    telegram: "",
    bio: ""
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({
      firstName: profile.first_name || "",
      lastName: profile.last_name || "",
      phone: profile.phone || "",
      avatarUrl: profile.avatar_url || "",
      vkUrl: profile.vk_url || "",
      telegram: profile.telegram || "",
      bio: profile.bio || ""
    });
    setErrors({});
  }, [profile]);

  async function handleAvatarFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      setForm((prev) => ({ ...prev, avatarUrl: dataUrl }));
      showToast("Фотография загружена", "success");
    } catch (error) {
      showToast(error.message, "error");
      event.target.value = "";
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    const firstErr = validatePersonName(form.firstName, "Имя");
    if (firstErr) nextErrors.firstName = firstErr;
    if (form.lastName.trim()) {
      const lastErr = validatePersonName(form.lastName, "Фамилия");
      if (lastErr) nextErrors.lastName = lastErr;
    } else {
      nextErrors.lastName = "Укажите фамилию";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const updated = await updateMyProfile(token, {
        firstName: form.firstName.trim().replace(/\s+/g, " "),
        lastName: form.lastName.trim().replace(/\s+/g, " "),
        phone: form.phone.trim(),
        avatarUrl: form.avatarUrl.trim(),
        vkUrl: form.vkUrl.trim(),
        telegram: form.telegram.trim(),
        bio: form.bio.trim()
      });
      onUpdated(updated);
      showToast("Изменения профиля сохранены", "success");
    } catch (error) {
      showToast(error.message, "error");
    } finally {
      setSaving(false);
    }
  }

  const inputCls = (field) => `input-field ${fieldErrorClass(Boolean(errors[field]))}`;
  const initials = `${form.firstName.charAt(0)}${form.lastName.charAt(0)}`.trim().toUpperCase() || "?";

  return (
    <section className="card-surface mx-auto max-w-2xl p-6 sm:p-7">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-4 dark:border-zinc-800">
        <h1 className="section-heading text-xl">Настройки профиля</h1>
        {onCancel && (
          <button type="button" className="btn-secondary text-xs" onClick={onCancel}>
            Отмена
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 text-sm" noValidate>
        <div className="flex flex-wrap items-center gap-4">
          {form.avatarUrl ? (
            <img
              src={form.avatarUrl}
              alt="Аватар"
              className="h-16 w-16 shrink-0 rounded-full border border-zinc-200 object-cover dark:border-zinc-700"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-lg font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
              {initials}
            </div>
          )}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn-secondary px-3 py-1.5 text-xs"
                onClick={() => fileRef.current?.click()}
              >
                <IconUpload className="h-3.5 w-3.5" />
                <span>Загрузить фото</span>
              </button>
              {form.avatarUrl && (
                <button
                  type="button"
                  className="btn-danger px-2.5 py-1.5 text-xs"
                  onClick={() => setForm((p) => ({ ...p, avatarUrl: "" }))}
                >
                  <IconTrash className="h-3.5 w-3.5" />
                  <span>Удалить</span>
                </button>
              )}
            </div>
            <p className="text-xs text-muted">JPG, PNG или WebP до 5 МБ</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={handleAvatarFile}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="prof-first-name" className="form-label mb-1 block">
              Имя
            </label>
            <input
              id="prof-first-name"
              name="firstName"
              autoComplete="given-name"
              className={inputCls("firstName")}
              value={form.firstName}
              onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))}
            />
            {errors.firstName && <p className="mt-1 text-xs text-rose-600">{errors.firstName}</p>}
          </div>

          <div>
            <label htmlFor="prof-last-name" className="form-label mb-1 block">
              Фамилия
            </label>
            <input
              id="prof-last-name"
              name="lastName"
              autoComplete="family-name"
              className={inputCls("lastName")}
              value={form.lastName}
              onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))}
            />
            {errors.lastName && <p className="mt-1 text-xs text-rose-600">{errors.lastName}</p>}
          </div>

          <div>
            <label htmlFor="prof-phone" className="form-label mb-1 block">
              Мобильный телефон
            </label>
            <input
              id="prof-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              className="input-field tabular-nums"
              placeholder="+7 910 954-12-30"
              value={form.phone}
              onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            />
          </div>

          <div>
            <label htmlFor="prof-telegram" className="form-label mb-1 block">
              Telegram
            </label>
            <input
              id="prof-telegram"
              name="telegram"
              className="input-field"
              placeholder="@username"
              value={form.telegram}
              onChange={(e) => setForm((p) => ({ ...p, telegram: e.target.value }))}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="prof-vk" className="form-label mb-1 block">
              Страница или сообщество ВКонтакте
            </label>
            <input
              id="prof-vk"
              name="vkUrl"
              className="input-field"
              placeholder="vk.com/parks44"
              value={form.vkUrl}
              onChange={(e) => setForm((p) => ({ ...p, vkUrl: e.target.value }))}
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="prof-bio" className="form-label mb-1 block">
              О себе и проводимых событиях
            </label>
            <textarea
              id="prof-bio"
              name="bio"
              className="input-field"
              rows={3}
              placeholder="Коротко расскажите о своих встречах, клубе или площадке"
              value={form.bio}
              onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
            />
          </div>
        </div>

        <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <button type="submit" disabled={saving} className="btn-primary px-5">
            {saving ? "Сохранение…" : "Сохранить изменения"}
          </button>
        </div>
      </form>
    </section>
  );
}
