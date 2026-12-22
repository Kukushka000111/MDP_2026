import UserLink from "./UserLink";
import { IconCheck, IconHeart, IconImage, IconStar } from "./Icons";
import {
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
  registrationStatus,
  isFavorite,
  canDelete,
  user,
  onToggleFavorite,
  onOpenEvent,
  onDeleteEvent,
  onOpenUser,
  isPreview = false
}) {
  const spots = eventSpotsInfo(event);
  const badge = spotsBadgeText(event);
  const verified = event.organizer_verified === true || event.organizer_verified === "t";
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
  const hasRating = Number(event.reviews_count) > 0 && event.rating_avg != null;

  function openCard() {
    if (!isPreview && onOpenEvent) onOpenEvent(event.id);
  }

  return (
    <article
      className={`group card-surface flex flex-col overflow-hidden transition-colors duration-200 ${
        isPreview ? "" : "hover:border-line-strong dark:hover:border-[#4A4A44]"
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
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-muted dark:bg-[#232320]">
          {event.image_url ? (
            <img
              src={event.image_url}
              alt={event.title || "Обложка события"}
              className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-ink-muted/70">
              <IconImage className="h-7 w-7" />
              <span className="text-xs font-medium">{event.category_name || "Обложка события"}</span>
            </div>
          )}

          {isArchived && (
            <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
              Завершено
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 truncate text-xs tabular-nums">
              {event.starts_at && (
                <span className="font-medium text-terracotta dark:text-orange-400">
                  {formatShortDate(event.starts_at)}
                </span>
              )}
              {event.starts_at && event.category_name && (
                <span className="text-ink-muted/60" aria-hidden="true">·</span>
              )}
              <span className="truncate text-ink-muted dark:text-[#A8A59E]">
                {event.category_name || "Категория"}
              </span>
            </div>

            {!isPreview && (
              <button
                type="button"
                onClick={(clickEvent) => {
                  clickEvent.stopPropagation();
                  onToggleFavorite(event.id);
                }}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-150 ${
                  isFavorite
                    ? "bg-terracotta-soft text-terracotta dark:bg-terracotta/25 dark:text-orange-400"
                    : "text-ink-muted hover:bg-surface-muted hover:text-terracotta dark:text-[#A8A59E] dark:hover:bg-[#262623] dark:hover:text-orange-400"
                }`}
                aria-label={isFavorite ? "Убрать из избранного" : "Сохранить в избранное"}
                title={isFavorite ? "Убрать из избранного" : "Сохранить в избранное"}
              >
                <IconHeart className="h-4 w-4" filled={isFavorite} />
              </button>
            )}
          </div>

          <h2 className="font-display mt-1.5 line-clamp-2 text-[17px] font-bold leading-[1.3] tracking-[-0.02em] text-ink dark:text-[#F4F3EF]">
            {event.title || "Название мероприятия"}
          </h2>

          <p className="mt-1.5 truncate text-[13px] text-ink-muted dark:text-[#A8A59E]">
            {showAddress
              ? [event.address, event.district_name ? `${event.district_name} р-н` : ""]
                  .filter(Boolean)
                  .join(" · ") || "Адрес не указан"
              : "Адрес после подтверждения записи"}
          </p>

          <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted dark:text-[#A8A59E]">
            {isPreview ? (
              <span className="truncate">{event.organizer_name || "Организатор"}</span>
            ) : (
              <UserLink
                userId={event.created_by}
                name={event.organizer_name}
                onOpenUser={onOpenUser}
                className="truncate text-xs text-ink-muted hover:text-ink dark:text-[#A8A59E]"
              />
            )}
            {verified && (
              <IconCheck className="h-3 w-3 shrink-0 text-terracotta dark:text-orange-400" />
            )}
            {isOfficial && (
              <span className="ml-0.5 shrink-0 rounded-full border border-line bg-paper px-2 py-0.5 text-[10px] font-medium text-ink dark:border-[#3A3A35] dark:bg-[#232320] dark:text-[#E7E5E0]">
                Официально
              </span>
            )}
          </div>

          <div className="mt-auto flex items-center justify-between gap-2 pt-4">
            <div className="flex min-w-0 items-center gap-2">
              {hasRating ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-soft px-2.5 py-1 text-xs font-medium tabular-nums text-terracotta dark:bg-terracotta/20 dark:text-orange-300">
                  <IconStar className="h-3 w-3" filled />
                  {Number(event.rating_avg).toFixed(1)}
                </span>
              ) : !isArchived && badge ? (
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${
                    spots.isFull
                      ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                      : "bg-surface-muted text-ink-muted dark:bg-[#262623] dark:text-[#C5C2BB]"
                  }`}
                >
                  {badge}
                </span>
              ) : (
                <span className="text-xs text-ink-muted dark:text-[#A8A59E]">
                  {isArchived ? "В архиве" : "Вход свободный"}
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {!isPreview && canDelete && (
                <button
                  type="button"
                  className="rounded-[10px] px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteEvent(event.id);
                  }}
                >
                  Удалить
                </button>
              )}
              {!isPreview && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openCard();
                  }}
                  className="btn-primary px-3.5 py-1.5 text-xs"
                >
                  Подробнее
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
