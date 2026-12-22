import { useEffect, useState } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { getEventAttendees } from "../api";
import {
  attendButtonLabel,
  canViewEventLocation,
  canViewOrganizerContacts,
  eventLocationLabel,
  eventSpotsInfo,
  isEventOrganizer,
  isStaffRole,
  moderationBadgePastel,
  moderationStatusLabel,
  organizerEventsLabel,
  platformTenureLabel,
  registrationStatusClass,
  registrationStatusLabel,
  reviewsCountLabel,
  spotsBadgeText
} from "../utils";
import {
  IconArrowLeft,
  IconCalendar,
  IconCheck,
  IconHeart,
  IconMapPin,
  IconStar,
  IconUsers
} from "./Icons";
import OrganizerContacts from "./OrganizerContacts";
import UserLink from "./UserLink";

const MAP_TILES_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const MAP_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

const OFFICIAL_PIN = L.divIcon({
  className: "map-pin-icon",
  html: '<span class="map-pin-dot map-pin-dot--official"><span class="map-pin-inner"></span></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14]
});

const COMMUNITY_PIN = L.divIcon({
  className: "map-pin-icon",
  html: '<span class="map-pin-dot map-pin-dot--community"><span class="map-pin-inner"></span></span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
  popupAnchor: [0, -14]
});

export default function EventDetailSection({
  eventDetails,
  token,
  favorites,
  registrationStatus,
  user,
  myEventIds,
  myEvents,
  reviewsData,
  reviewForm,
  setReviewForm,
  onBack,
  onAttendAction,
  onToggleFavorite,
  onEdit,
  onDelete,
  onSubmitReview,
  onReport,
  onOpenUser
}) {
  const [attendees, setAttendees] = useState([]);
  const spots = eventSpotsInfo(eventDetails);
  const badge = spotsBadgeText(eventDetails);
  const status = registrationStatus || eventDetails.my_registration_status || null;
  const isApproved = status === "APPROVED";
  const isPending = status === "PENDING";
  const hasRegistration = isApproved || isPending;
  const isOrganizer = isEventOrganizer(eventDetails, user?.id) || myEventIds.has(eventDetails.id);
  const isStaff = isStaffRole(user?.role);

  const showContacts = canViewOrganizerContacts({
    event: eventDetails,
    registrationStatus: status,
    isOrganizer,
    isAdmin: isStaff
  });
  const showLocation = canViewEventLocation({
    event: eventDetails,
    registrationStatus: status,
    isOrganizer,
    isAdmin: isStaff
  });

  const eventEnded =
    eventDetails.moderation_status === "ARCHIVED" || new Date(eventDetails.ends_at) <= new Date();
  const canReview = Boolean(token) && eventEnded && !isOrganizer;
  const attendLabel = attendButtonLabel(status, spots);
  const verified = eventDetails.organizer_verified === true || eventDetails.organizer_verified === "t";
  const canLoadAttendees = Boolean(token) && (isApproved || isOrganizer || isStaff);
  const isFavorite = favorites.includes(eventDetails.id);
  const isOfficial = eventDetails.event_type === "OFFICIAL";

  const reviews = reviewsData?.items || [];
  const averageRating =
    reviewsData?.averageRating ?? (eventDetails.rating_avg != null ? Number(eventDetails.rating_avg) : null);
  const totalReviews = reviewsData?.totalCount ?? (Number(eventDetails.reviews_count) || reviews.length);

  const startStr = new Date(eventDetails.starts_at).toLocaleString("ru-RU", {
    weekday: "short",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit"
  });
  const endStr = new Date(eventDetails.ends_at).toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit"
  });

  useEffect(() => {
    if (!canLoadAttendees || !token) {
      setAttendees([]);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      try {
        const items = await getEventAttendees(token, eventDetails.id);
        if (!cancelled) setAttendees(items);
      } catch (_error) {
        if (!cancelled) setAttendees([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [canLoadAttendees, token, eventDetails.id, status]);

  return (
    <section className="mb-10">
      <div className="mb-4">
        <button type="button" className="btn-ghost -ml-2 text-sm" onClick={onBack}>
          <IconArrowLeft className="h-4 w-4" />
          <span>Назад к афише</span>
        </button>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card-surface overflow-hidden p-5 sm:p-6">
            {eventDetails.image_url && (
              <div className="mb-5 overflow-hidden rounded-lg bg-zinc-100 dark:bg-zinc-800">
                <img
                  src={eventDetails.image_url}
                  alt={eventDetails.title}
                  className="max-h-[24rem] w-full object-cover"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {isOfficial ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-0.5 font-medium text-ink dark:border-[#3A3A35] dark:bg-[#232320] dark:text-[#E7E5E0]">
                  <IconCheck className="h-3 w-3" />
                  Официальная афиша
                </span>
              ) : (
                <span className="inline-flex items-center rounded-md border border-amber-200 bg-amber-50/80 px-2.5 py-0.5 font-medium text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
                  Событие от жителей
                </span>
              )}

              <span className="rounded-md bg-zinc-100 px-2.5 py-0.5 font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                {eventDetails.category_name}
              </span>

              {eventDetails.district_name && (
                <span className="rounded-md bg-zinc-100 px-2.5 py-0.5 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                  {eventDetails.district_name} район
                </span>
              )}

              {eventDetails.moderation_status !== "APPROVED" && (
                <span className={`px-2.5 py-0.5 font-medium ${moderationBadgePastel(eventDetails.moderation_status)}`}>
                  {moderationStatusLabel(eventDetails.moderation_status)}
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-semibold leading-snug tracking-tight text-zinc-900 sm:text-3xl dark:text-zinc-100">
              {eventDetails.title}
            </h1>

            <div className="mt-4 grid grid-cols-1 gap-3 border-y border-zinc-100 py-4 text-sm sm:grid-cols-2 dark:border-zinc-800">
              <div className="flex items-start gap-2.5">
                <IconCalendar className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                <div className="tabular-nums">
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">{startStr}</p>
                  <p className="text-xs text-muted">Окончание: {endStr}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <IconMapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                <div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">
                    {eventLocationLabel(eventDetails, showLocation)}
                  </p>
                  {eventDetails.district_name && (
                    <p className="text-xs text-muted">Кострома, {eventDetails.district_name} район</p>
                  )}
                </div>
              </div>
            </div>

            {eventDetails.description && (
              <div className="mt-5">
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 sm:text-base dark:text-zinc-300">
                  {eventDetails.description}
                </p>
              </div>
            )}

            {showContacts ? (
              <div className="mt-6 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <h2 className="mb-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Связь с организатором
                </h2>
                <OrganizerContacts event={eventDetails} />
              </div>
            ) : (
              token && !isOrganizer && (
                <p className="mt-5 border-t border-zinc-100 pt-4 text-sm text-muted dark:border-zinc-800">
                  Контакты организатора станут доступны после подтверждения записи.
                </p>
              )
            )}

            {canLoadAttendees && attendees.length > 0 && (
              <div className="mt-6 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <h2 className="mb-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Участники ({attendees.length})
                </h2>
                <ul className="flex flex-wrap gap-2">
                  {attendees.map((person) => (
                    <li key={person.id}>
                      <UserLink
                        userId={person.id}
                        name={person.display_name || person.login}
                        avatarUrl={person.avatar_url}
                        onOpenUser={onOpenUser}
                        className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium dark:border-zinc-700 dark:bg-zinc-800"
                      />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {showLocation
            && eventDetails.latitude != null
            && eventDetails.longitude != null
            && Number.isFinite(Number(eventDetails.latitude))
            && Number.isFinite(Number(eventDetails.longitude)) && (
            <div className="card-surface overflow-hidden">
              <MapContainer
                center={[Number(eventDetails.latitude), Number(eventDetails.longitude)]}
                zoom={15}
                style={{ height: "260px", width: "100%" }}
              >
                <TileLayer attribution={MAP_ATTRIBUTION} url={MAP_TILES_URL} />
                <Marker
                  position={[Number(eventDetails.latitude), Number(eventDetails.longitude)]}
                  icon={isOfficial ? OFFICIAL_PIN : COMMUNITY_PIN}
                >
                  <Popup>{eventDetails.title}</Popup>
                </Marker>
              </MapContainer>
            </div>
          )}

          <div className="card-surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4 dark:border-zinc-800">
              <h2 className="section-heading text-lg">Отзывы и оценки</h2>
              {averageRating != null && totalReviews > 0 && (
                <div className="flex items-center gap-2 tabular-nums">
                  <div className="flex items-center gap-0.5 text-amber-500" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <IconStar
                        key={star}
                        className="h-4 w-4"
                        filled={star <= Math.round(averageRating)}
                      />
                    ))}
                  </div>
                  <span className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                    {Number(averageRating).toFixed(1)}
                  </span>
                  <span className="text-xs text-muted">({reviewsCountLabel(totalReviews)})</span>
                </div>
              )}
            </div>

            <div className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800">
              {reviews.map((review) => (
                <div key={review.id} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {review.display_name}
                    </span>
                    <div className="flex items-center gap-2 text-xs tabular-nums text-muted">
                      <span className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-300">
                        <IconStar className="h-3.5 w-3.5 text-amber-500" filled />
                        {review.rating} / 5
                      </span>
                      <span>
                        {new Date(review.created_at).toLocaleDateString("ru-RU", {
                          day: "numeric",
                          month: "short",
                          year: "numeric"
                        })}
                      </span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {review.body}
                  </p>
                </div>
              ))}
              {reviews.length === 0 && (
                <p className="py-2 text-sm text-muted">
                  Отзывов пока нет. После завершения события участники смогут поделиться впечатлениями.
                </p>
              )}
            </div>

            {token ? (
              <form
                className="mt-5 space-y-3 border-t border-zinc-100 pt-5 dark:border-zinc-800"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (canReview) onSubmitReview(eventDetails.id, eventDetails.ends_at);
                }}
              >
                {!eventEnded && (
                  <p className="text-xs text-muted">
                    Публикация отзывов и оценок откроется после завершения мероприятия.
                  </p>
                )}
                {eventEnded && isOrganizer && (
                  <p className="text-xs text-muted">
                    Вы являетесь организатором этого события.
                  </p>
                )}

                {canReview && (
                  <>
                    <div>
                      <span className="form-label mb-1.5 block">Ваша оценка</span>
                      <div className="flex items-center gap-1" role="radiogroup" aria-label="Оценка от 1 до 5">
                        {[1, 2, 3, 4, 5].map((value) => {
                          const active = Number(reviewForm.rating) >= value;
                          return (
                            <button
                              key={value}
                              type="button"
                              aria-label={`${value} из 5`}
                              onClick={() => setReviewForm((prev) => ({ ...prev, rating: value }))}
                              className={`rounded-md p-1 transition-colors ${
                                active ? "text-amber-500" : "text-zinc-300 hover:text-amber-400 dark:text-zinc-600"
                              }`}
                            >
                              <IconStar className="h-6 w-6" filled={active} />
                            </button>
                          );
                        })}
                        <span className="ml-2 text-xs tabular-nums text-muted">
                          {reviewForm.rating} из 5
                        </span>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="review-body" className="form-label mb-1 block">
                        Текст отзыва
                      </label>
                      <textarea
                        id="review-body"
                        name="body"
                        className="input-field"
                        rows={3}
                        required
                        minLength={2}
                        placeholder="Расскажите, как прошло мероприятие"
                        value={reviewForm.body}
                        onChange={(event) =>
                          setReviewForm((prev) => ({ ...prev, body: event.target.value }))
                        }
                      />
                    </div>

                    <button type="submit" className="btn-primary text-sm">
                      Опубликовать отзыв
                    </button>
                  </>
                )}
              </form>
            ) : (
              eventEnded && (
                <p className="mt-4 border-t border-zinc-100 pt-4 text-xs text-muted dark:border-zinc-800">
                  Войдите в аккаунт, чтобы оценить прошедшее событие и оставить отзыв.
                </p>
              )
            )}
          </div>
        </div>

        <aside className="lg:col-span-1">
          <div className="card-surface sticky top-6 space-y-5 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                <IconUsers className="h-4 w-4 text-zinc-400" />
                <span>{spots.label}</span>
              </div>
              {!eventEnded && badge && (spots.isFull || spots.remaining <= 5) && (
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-medium tabular-nums ${
                    spots.isFull
                      ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                      : "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                  }`}
                >
                  {badge}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
              {eventDetails.organizer_avatar_url ? (
                <img
                  src={eventDetails.organizer_avatar_url}
                  alt=""
                  className="h-11 w-11 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                  {(eventDetails.organizer_name || "?").charAt(0)}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <UserLink
                    userId={eventDetails.created_by}
                    name={eventDetails.organizer_name}
                    onOpenUser={onOpenUser}
                    className="truncate text-sm font-semibold"
                  />
                  {verified && (
                    <span
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      title="Подтверждённый организатор"
                    >
                      <IconCheck className="h-2.5 w-2.5" />
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted">
                  {organizerEventsLabel(eventDetails.organizer_events_count)} · {platformTenureLabel(eventDetails.organizer_member_since)}
                </p>
              </div>
            </div>

            {status && (
              <div className="surface-muted px-3.5 py-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted">Статус записи</span>
                  <span className={`px-2 py-0.5 font-medium ${registrationStatusClass(status)}`}>
                    {registrationStatusLabel(status)}
                  </span>
                </div>
                {isPending && eventDetails.my_registration_message && (
                  <p className="mt-1.5 text-zinc-600 dark:text-zinc-400">
                    {eventDetails.my_registration_message}
                  </p>
                )}
              </div>
            )}

            {token && !isOrganizer && !eventEnded && (
              <button
                type="button"
                className={hasRegistration ? "btn-secondary w-full" : "btn-primary w-full"}
                disabled={spots.isFull && !hasRegistration}
                onClick={() => onAttendAction(eventDetails.id, status)}
              >
                {attendLabel}
              </button>
            )}

            {token && (isOrganizer || isStaff) && (
              <div className="space-y-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <button
                  type="button"
                  className="btn-secondary w-full text-sm"
                  onClick={() => onEdit(myEvents.find((item) => item.id === eventDetails.id) || eventDetails)}
                >
                  Редактировать карточку
                </button>
                <button
                  type="button"
                  className="btn-danger w-full text-sm"
                  onClick={() => onDelete(eventDetails.id)}
                >
                  Удалить событие
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-zinc-100 pt-4 text-xs dark:border-zinc-800">
              <button
                type="button"
                className={`inline-flex items-center gap-1.5 font-medium transition-colors ${
                  isFavorite
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                }`}
                onClick={() => onToggleFavorite(eventDetails.id)}
              >
                <IconHeart className="h-4 w-4" filled={isFavorite} />
                <span>{isFavorite ? "В избранном" : "В избранное"}</span>
              </button>

              {token && !isOrganizer && onReport && (
                <button
                  type="button"
                  className="font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  onClick={() => onReport(eventDetails.id, eventDetails.title)}
                >
                  Пожаловаться
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
