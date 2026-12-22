import EventFeedCard from "./EventFeedCard";
import { isStaffRole } from "../utils";

export default function FavoritesSection({
  events,
  favorites,
  registrationStatusMap,
  token,
  user,
  myEventIds,
  onOpen,
  onToggleFavorite,
  onAttendAction,
  onDeleteEvent,
  onReport,
  onOpenUser
}) {
  return (
    <section className="mb-8 space-y-5">
      <div className="flex items-baseline justify-between gap-3">
        <h1 className="section-heading text-2xl">Избранное</h1>
        {events.length > 0 && (
          <span className="text-xs tabular-nums text-muted">Сохранено: {events.length}</span>
        )}
      </div>

      {events.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {events.map((item) => (
            <EventFeedCard
              key={item.id}
              event={item}
              registrationStatus={registrationStatusMap.get(item.id)}
              isFavorite={favorites.includes(item.id)}
              canDelete={isStaffRole(user?.role) || myEventIds.has(item.id)}
              token={token}
              user={user}
              onToggleFavorite={onToggleFavorite}
              onAttendAction={onAttendAction}
              onOpenEvent={onOpen}
              onDeleteEvent={onDeleteEvent}
              onReport={onReport}
              onOpenUser={onOpenUser}
            />
          ))}
        </div>
      ) : (
        <p className="empty-state">
          Список избранного пуст. Отмечайте интересные карточки значком сердца в афише.
        </p>
      )}
    </section>
  );
}
