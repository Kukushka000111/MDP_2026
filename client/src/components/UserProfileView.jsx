import { organizerEventsLabel, platformTenureLabel, roleDisplayLabel } from "../utils";
import { IconArrowLeft, IconCheck } from "./Icons";
import OrganizerContacts from "./OrganizerContacts";
import ThemeToggle from "./ThemeToggle";

function ProfileField({ label, children }) {
  return (
    <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{children}</dd>
    </div>
  );
}

export default function UserProfileView({
  profile,
  isOwn,
  onEdit,
  onLogout,
  onBack,
  onOpenPhoneVerify,
  theme,
  onThemeChange
}) {
  if (!profile) {
    return <p className="text-sm text-muted">Загрузка профиля…</p>;
  }

  const name =
    `${profile.first_name || ""} ${profile.last_name || ""}`.trim() || profile.display_name;

  const isPhoneVerified = Boolean(profile.is_phone_verified);
  const verified =
    profile.organizer_verified === true
    || isPhoneVerified
    || ["ADMIN", "MODERATOR"].includes(profile.role);

  const contactEvent = {
    organizer_phone: profile.phone,
    organizer_telegram: profile.telegram,
    organizer_vk: profile.vk_url
  };

  return (
    <section className="mx-auto max-w-2xl space-y-4">
      {onBack && (
        <div>
          <button type="button" className="btn-ghost -ml-2 text-sm" onClick={onBack}>
            <IconArrowLeft className="h-4 w-4" />
            <span>Назад</span>
          </button>
        </div>
      )}

      <div className="card-surface p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-4 border-b border-zinc-100 pb-5 dark:border-zinc-800">
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt=""
              className="h-16 w-16 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xl font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
              {(name || "?").charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">{name}</h1>
              {verified && (
                <span
                  className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-800/80 dark:bg-emerald-950/50 dark:text-emerald-300"
                  title="Подтверждённый аккаунт"
                >
                  <IconCheck className="h-3 w-3" />
                  Подтверждён
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted">
              @{profile.login} · {organizerEventsLabel(profile.events_organized_count)} · {platformTenureLabel(profile.created_at)}
            </p>
          </div>
        </div>

        <dl className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {profile.email && <ProfileField label="Электронная почта">{profile.email}</ProfileField>}

          {isOwn && (
            <ProfileField label="Номер телефона">
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <span className="tabular-nums">{profile.phone || "Не указан"}</span>
                {isPhoneVerified ? (
                  <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    Подтверждён
                  </span>
                ) : (
                  onOpenPhoneVerify && (
                    <button
                      type="button"
                      className="font-medium text-terracotta hover:underline dark:text-orange-400"
                      onClick={onOpenPhoneVerify}
                    >
                      Подтвердить по SMS
                    </button>
                  )
                )}
              </div>
            </ProfileField>
          )}

          {profile.role && (
            <ProfileField label="Роль в системе">{roleDisplayLabel(profile.role)}</ProfileField>
          )}

          {isOwn && onThemeChange && (
            <ProfileField label="Тема интерфейса">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted">
                  {theme === "dark" ? "Тёмная" : "Светлая"}
                </span>
                <ThemeToggle theme={theme} onChange={onThemeChange} />
              </div>
            </ProfileField>
          )}
        </dl>

        {profile.bio && (
          <div className="border-t border-zinc-100 py-4 dark:border-zinc-800">
            <h2 className="text-xs font-medium text-muted">О себе</h2>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              {profile.bio}
            </p>
          </div>
        )}

        <div className="border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <h2 className="mb-2.5 text-xs font-medium text-muted">Контакты для связи</h2>
          <OrganizerContacts event={contactEvent} />
        </div>

        {isOwn && (
          <div className="mt-6 flex flex-wrap gap-2.5 border-t border-zinc-100 pt-5 dark:border-zinc-800">
            {onEdit && (
              <button type="button" className="btn-primary text-sm" onClick={onEdit}>
                Редактировать профиль
              </button>
            )}
            {onLogout && (
              <button type="button" className="btn-danger text-sm" onClick={onLogout}>
                Выйти из аккаунта
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
