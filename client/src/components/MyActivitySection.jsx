import MyEventsSection from "./MyEventsSection";
import { registrationStatusClass, registrationStatusLabel } from "../utils";

function AttendingRow({ item, onOpen }) {
  const dateStr = new Date(item.starts_at).toLocaleString("ru-RU", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit"
  });

  return (
    <article
      role="button"
      tabIndex={0}
      onClick={() => onOpen(item.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpen(item.id);
        }
      }}
      className="card-surface flex cursor-pointer items-center justify-between gap-4 p-4 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700"
    >
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-base font-semibold text-zinc-900 dark:text-zinc-100">
          {item.title}
        </h3>
        <p className="mt-0.5 text-xs tabular-nums text-muted">
          {dateStr}
          {item.district_name ? ` · ${item.district_name} р-н` : ""}
          {item.category_name ? ` · ${item.category_name}` : ""}
        </p>
        {item.registration_message && (
          <p className="mt-1 truncate text-xs text-zinc-600 dark:text-zinc-400">
            Комментарий: {item.registration_message}
          </p>
        )}
      </div>
      <span className={`shrink-0 px-2.5 py-0.5 text-xs font-medium ${registrationStatusClass(item.registration_status)}`}>
        {registrationStatusLabel(item.registration_status)}
      </span>
    </article>
  );
}

export default function MyActivitySection({
  activeTab,
  onTabChange,
  myEvents,
  myAttending,
  participantsByEvent,
  onShowParticipants,
  onReviewRegistration,
  onKickParticipant,
  onEdit,
  onOpen,
  onDelete,
  onOpenUser,
  onCreateEvent
}) {
  return (
    <section className="mb-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="section-heading text-2xl">Мои заявки и записи</h1>
        <div className="tab-bar" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "organizing"}
            className={`tab-btn ${activeTab === "organizing" ? "tab-btn-active" : "tab-btn-inactive"}`}
            onClick={() => onTabChange("organizing")}
          >
            Мои события ({myEvents.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "attending"}
            className={`tab-btn ${activeTab === "attending" ? "tab-btn-active" : "tab-btn-inactive"}`}
            onClick={() => onTabChange("attending")}
          >
            Мои записи ({myAttending.length})
          </button>
        </div>
      </div>

      {activeTab === "attending" ? (
        <div className="space-y-3">
          {myAttending.map((item) => (
            <AttendingRow key={item.id} item={item} onOpen={onOpen} />
          ))}
          {myAttending.length === 0 && (
            <p className="empty-state">
              У вас пока нет записей на участие. Выберите подходящее событие в городской афише.
            </p>
          )}
        </div>
      ) : (
        <MyEventsSection
          myEvents={myEvents}
          participantsByEvent={participantsByEvent}
          onShowParticipants={onShowParticipants}
          onReviewRegistration={onReviewRegistration}
          onKickParticipant={onKickParticipant}
          onEdit={onEdit}
          onOpen={onOpen}
          onDelete={onDelete}
          onOpenUser={onOpenUser}
          onCreateEvent={onCreateEvent}
        />
      )}
    </section>
  );
}
