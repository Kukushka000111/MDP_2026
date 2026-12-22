import UserLink from "./UserLink";
import { IconCheck, IconHeart, IconImage, IconMapPin, IconStar } from "./Icons";
import {
  attendButtonLabel,
  canViewEventLocation,
  eventSpotsInfo,
  isEventOrganizer,
  isStaffRole,
  spotsBadgeText
} from "../utils";

function formatShortDate(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export default function EventFeedCard({
  event,
  compact = false,
  registrationStatus,
  isFavorite,
  canDelete,
  token,
  user,
  onToggleFavorite,
  onAttendAction,
  onOpenEvent,
  onDeleteEvent,
  onReport,
  onOpenUser,
  isPreview = false
}) {
  const spots = eventSpotsInfo(event);
  const badge = spotsBadgeText(event);
  const verified = event.organizer_verified === true || event.organizer_verified === "t";
  const hasRegistration = registrationStatus === "APPROVED" || registrationStatus === "PENDING";
  const isOrganizer = isEventOrganizer(event, user?.id);
  const isStaff = isStaffRole(user?.role);
  const isArchived =
    !isPreview && (event.moderation_status === "ARCHIVED" || (event.ends_at && new Date(event.ends_at) < new Date()));
  const isOfficial = event.event_type === "OFFICIAL";
  const showAddress =
    isPreview
    || canViewEventLocation({
      event,
      registrationStatus,
      isOrganizer,
      isAdmin: isStaff
    });
  const attendLabel = attendButtonLabel(registrationStatus, spots);
  const hasRating = Number(event.reviews_count) > 0 && event.rating_avg != null;

  function openCard() {
    if (!isPreview && onOpenEvent) onOpenEvent(event.id);
  }

  return (
    <article
      className={`group card-surface flex flex-col overflow-hidden transition-all duration-200 ${
        isPreview
          ? "shadow-sm"
          : "hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md dark:hover:border-zinc-700"
      }`}
    >
      <div
        role={isPreview ? undefined : "button"}
        tabIndex={isPreview ? undefined : 0}
        className={`flex flex-1 flex-col ${isPreview ? "" : "cursor-pointer"}`}
        onClick={openCard}
        onKeyDown={(keyboardEvent) => {
          if (!isPreview && (keyboardEvent.key === "Enter" || keyboardEvent.key === " ")) {
            keyboardEvent.preventDefault();
            openCard();
          }
        }}
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-800">
          {event.image_url ? (
            <img
              src={event.image_url}
              alt={event.title || "Обложка события"}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-zinc-100 text-zinc-400 dark:bg-zinc-800 dark:text-zinc-500">
              <IconImage className="h-7 w-7" />
              <span className="text-xs font-medium">{event.category_name || "Обложка события"}</span>
            </div>
          )}

          {event.image_url && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent" />
          )}

          {event.starts_at && (
            <span className="absolute bottom-2.5 left-2.5 rounded-md bg-white/95 px-2.5 py-1 text-xs font-semibold tabular-nums text-zinc-900 shadow-sm backdrop-blur-sm">
              {formatShortDate(event.starts_at)}
            </span>
          )}

          {!isPreview && (
            <button
              type="button"
              onClick={(clickEvent) => {
                clickEvent.stopPropagation();
                onToggleFavorite(event.id);
              }}
              className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition-colors ${
                isFavorite
                  ? "bg-rose-500 text-white hover:bg-rose-600"
                  : "bg-white/90 text-zinc-700 hover:bg-white hover:text-rose-600"
              }`}
              aria-label={isFavorite ? "Убрать из избранного" : "Сохранить в избранное"}
              title={isFavorite ? "Убрать из избранного" : "Сохранить в избранное"}
            >
              <IconHeart className="h-4 w-4" filled={isFavorite} />
            </button>
          )}

          {isArchived && (
            <span className="absolute left-2.5 top-2.5 rounded-md bg-zinc-900/80 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
              Завершено
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {isOfficial ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                <IconCheck className="h-3 w-3" />
                Официально
              </span>
            ) : (
              <span className="rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
                От жителей
              </span>
            )}

            <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
              {event.category_name || "Категория"}
            </span>

            {hasRating && (
              <span className="ml-auto inline-flex items-center gap-1 font-semibold tabular-nums text-zinc-800 dark:text-zinc-200">
                <IconStar className="h-3.5 w-3.5 text-amber-500" filled />
                {Number(event.rating_avg).toFixed(1)}
              </span>
            )}
          </div>

          <h2 className={`mt-2 font-semibold leading-snug text-zinc-900 dark:text-zinc-100 ${compact ? "line-clamp-2 text-[15px]" : "line-clamp-2 text-base"}`}>
            {event.title || "Название мероприятия"}
          </h2>

          {event.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {event.description}
            </p>
          )}

          <div className="mt-auto pt-3">
            <div className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
              <IconMapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <span className="truncate">
                {event.district_name ? `${event.district_name} р-н` : ""}
                {event.district_name && showAddress && event.address ? " · " : ""}
                {showAddress ? event.address || "Адрес не указан" : "Адрес после подтверждения"}
              </span>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 text-xs dark:border-zinc-800">
              <div className="flex min-w-0 items-center gap-1.5">
                {event.organizer_avatar_url ? (
                  <img
                    src={event.organizer_avatar_url}
                    alt=""
                    className="h-5 w-5 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-[10px] font-semibold text-zinc-700 dark:bg-zinc-700 dark:text-zinc-200">
                    {(event.organizer_name || "?").charAt(0).toUpperCase()}
                  </div>
                )}
                {isPreview ? (
                  <span className="truncate font-medium text-zinc-700 dark:text-zinc-300">
                    {event.organizer_name || "Организатор"}
                  </span>
                ) : (
                  <UserLink
                    userId={event.created_by}
                    name={event.organizer_name}
                    onOpenUser={onOpenUser}
                    className="truncate font-medium"
                  />
                )}
                {verified && (
                  <span
                    className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    title="Подтверждённый организатор"
                  >
                    <IconCheck className="h-2.5 w-2.5" />
                  </span>
                )}
              </div>

              {!isArchived && badge && (
                <span
                  className={`shrink-0 text-[11px] font-medium tabular-nums ${
                    spots.isFull ? "text-rose-600 dark:text-rose-400" : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {badge}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {!isPreview && ((token && !isOrganizer && !isArchived) || (!compact && token && !isOrganizer) || canDelete) && (
        <div
          className="flex flex-wrap items-center gap-2 border-t border-zinc-100 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-950/40"
          onClick={(e) => e.stopPropagation()}
        >
          {token && !isOrganizer && !isArchived && (
            <button
              type="button"
              className="btn-primary px-3 py-1.5 text-xs"
              disabled={spots.isFull && !hasRegistration}
              onClick={() => onAttendAction(event.id, registrationStatus)}
            >
              {attendLabel}
            </button>
          )}
          {!compact && token && !isOrganizer && onReport && (
            <button
              type="button"
              className="btn-secondary px-3 py-1.5 text-xs"
              onClick={() => onReport(event.id, event.title)}
            >
              Пожаловаться
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              className="btn-danger ml-auto px-3 py-1.5 text-xs"
              onClick={() => onDeleteEvent(event.id)}
            >
              Удалить
            </button>
          )}
        </div>
      )}
    </article>
  );
}
